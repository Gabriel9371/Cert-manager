package br.com.mage.certmanager.service;

import br.com.mage.certmanager.dto.CertificateCreateRequestDTO;
import br.com.mage.certmanager.dto.CertificateImportResultDTO;
import br.com.mage.certmanager.dto.CertificateImportRowErrorDTO;
import br.com.mage.certmanager.entity.User;
import br.com.mage.certmanager.exception.UserNotFoundException;
import br.com.mage.certmanager.repository.CertificateRepository;
import br.com.mage.certmanager.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.apache.poi.EncryptedDocumentException;
import org.apache.poi.openxml4j.exceptions.NotOfficeXmlFileException;
import org.apache.poi.ss.usermodel.*;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.text.Normalizer;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.time.format.DateTimeParseException;
import java.time.format.ResolverStyle;
import java.util.*;

@Service
@RequiredArgsConstructor
public class CertificateImportService {

    private static final String UNKNOWN_ISSUER = "Desconhecido";
    private static final DateTimeFormatter DATE_FORMAT =
            DateTimeFormatter.ofPattern("dd/MM/uuuu").withResolverStyle(ResolverStyle.STRICT);
    private static final String[] TEMPLATE_HEADERS = {
            "CNPJ", "RAZÃO SOCIAL", "NOME FANTASIA", "TELEFONE", "VENCIMENTO", "CONTATO"
    };
    private static final Set<String> REQUIRED_HEADERS =
            Set.of("CNPJ", "RAZAOSOCIAL", "NOMEFANTASIA", "TELEFONE", "VENCIMENTO", "CONTATO");

    private final CertificateRepository certificateRepository;
    private final UserRepository userRepository;
    private final CertificateService certificateService;
    private final AuditLogService auditLogService;

    public byte[] createTemplate() throws IOException {
        try (Workbook workbook = new XSSFWorkbook();
             ByteArrayOutputStream output = new ByteArrayOutputStream()) {
            Sheet sheet = workbook.createSheet("Certificados");
            Row header = sheet.createRow(0);
            CellStyle headerStyle = workbook.createCellStyle();
            Font headerFont = workbook.createFont();
            headerFont.setBold(true);
            headerStyle.setFont(headerFont);

            for (int i = 0; i < TEMPLATE_HEADERS.length; i++) {
                Cell cell = header.createCell(i);
                cell.setCellValue(TEMPLATE_HEADERS[i]);
                cell.setCellStyle(headerStyle);
                sheet.setColumnWidth(i, i == 1 || i == 2 ? 32 * 256 : 22 * 256);
            }

            CellStyle textStyle = workbook.createCellStyle();
            textStyle.setDataFormat(workbook.createDataFormat().getFormat("@"));
            for (int row = 1; row <= 100; row++) {
                Row blankRow = sheet.createRow(row);
                blankRow.createCell(0).setCellStyle(textStyle);
                blankRow.createCell(3).setCellStyle(textStyle);
            }

            CellStyle dateStyle = workbook.createCellStyle();
            dateStyle.setDataFormat(workbook.createDataFormat().getFormat("dd/mm/yyyy"));
            for (int row = 1; row <= 100; row++) {
                sheet.getRow(row).createCell(4).setCellStyle(dateStyle);
            }
            sheet.createFreezePane(0, 1);
            sheet.setAutoFilter(new org.apache.poi.ss.util.CellRangeAddress(0, 0, 0, TEMPLATE_HEADERS.length - 1));
            workbook.write(output);
            return output.toByteArray();
        }
    }

    @Transactional
    public CertificateImportResultDTO importFile(MultipartFile file, Long createdByUserId) {
        if (file == null || file.isEmpty()) {
            return fileError("Selecione uma planilha .xlsx.");
        }
        if (file.getOriginalFilename() == null
                || !file.getOriginalFilename().toLowerCase(Locale.ROOT).endsWith(".xlsx")) {
            return fileError("O arquivo deve estar no formato .xlsx.");
        }
        if (createdByUserId == null) {
            return fileError("Selecione o usuário responsável pela importação.");
        }

        User createdBy = userRepository.findById(createdByUserId)
                .orElseThrow(() -> new UserNotFoundException(createdByUserId));
        List<CertificateCreateRequestDTO> certificates = new ArrayList<>();
        List<Integer> ignoredRows = new ArrayList<>();
        List<CertificateImportRowErrorDTO> errors = new ArrayList<>();
        Set<String> seenCnpjs = new HashSet<>();

        try (Workbook workbook = WorkbookFactory.create(file.getInputStream())) {
            if (workbook.getNumberOfSheets() == 0) {
                return fileError("A planilha não contém uma aba para importar.");
            }

            Sheet sheet = workbook.getSheetAt(0);
            Row headerRow = sheet.getRow(0);
            Map<String, Integer> columns = readHeaders(headerRow);
            if (!columns.keySet().containsAll(REQUIRED_HEADERS)) {
                return fileError("Cabeçalhos inválidos. Baixe a planilha vazia para conferir o padrão.");
            }

            Integer validFromColumn = columns.get("INICIODAVALIDADE");
            DataFormatter formatter = new DataFormatter(Locale.forLanguageTag("pt-BR"));
            int rowsWithData = 0;

            for (int rowIndex = 1; rowIndex <= sheet.getLastRowNum(); rowIndex++) {
                Row row = sheet.getRow(rowIndex);
                if (isBlank(row, formatter)) continue;
                rowsWithData++;
                int rowNumber = rowIndex + 1;

                String cnpj = normalizeCnpj(cellText(row, columns.get("CNPJ"), formatter));
                String companyName = cellText(row, columns.get("RAZAOSOCIAL"), formatter);
                String tradeName = cellText(row, columns.get("NOMEFANTASIA"), formatter);
                String phone = normalizePhone(cellText(row, columns.get("TELEFONE"), formatter));
                String contactName = cellText(row, columns.get("CONTATO"), formatter);
                LocalDate validUntil = parseDate(row, columns.get("VENCIMENTO"), formatter);
                LocalDate validFrom = validFromColumn == null
                        ? null
                        : parseDate(row, validFromColumn, formatter);

                List<String> rowErrors = validateFields(
                        cnpj, companyName, tradeName, phone, contactName, validUntil,
                        validFromColumn == null ? null : cellText(row, validFromColumn, formatter),
                        validFrom
                );
                if (!rowErrors.isEmpty()) {
                    errors.add(new CertificateImportRowErrorDTO(rowNumber, String.join(" ", rowErrors)));
                    continue;
                }

                if (validFrom == null) validFrom = validUntil.minusYears(1);
                if (validUntil.isAfter(validFrom.plusYears(1))) {
                    ignoredRows.add(rowNumber);
                    continue;
                }

                if (!seenCnpjs.add(cnpj)) {
                    errors.add(new CertificateImportRowErrorDTO(rowNumber, "CNPJ repetido nesta planilha."));
                    continue;
                }
                if (certificateRepository.existsByCnpj(cnpj)) {
                    errors.add(new CertificateImportRowErrorDTO(rowNumber, "CNPJ já cadastrado no sistema."));
                    continue;
                }

                CertificateCreateRequestDTO dto = new CertificateCreateRequestDTO();
                dto.setCnpj(cnpj);
                dto.setCompanyName(companyName);
                dto.setTradeName(emptyToNull(tradeName));
                dto.setContactPhone(phone);
                dto.setContactName(contactName);
                dto.setValidUntil(validUntil);
                dto.setValidFrom(validFrom);
                dto.setIssuer(UNKNOWN_ISSUER);
                dto.setIssuedByUs(null);
                dto.setCreatedByUserId(createdBy.getId());
                certificates.add(dto);
            }

            if (rowsWithData == 0) {
                errors.add(new CertificateImportRowErrorDTO(0, "A planilha não contém registros para importar."));
            }
            if (!errors.isEmpty()) {
                return new CertificateImportResultDTO(0, List.copyOf(ignoredRows), List.copyOf(errors));
            }

            certificates.forEach(certificateService::createCertificate);
            auditLogService.recordImport(createdBy, certificates.size(), ignoredRows.size());
            return new CertificateImportResultDTO(certificates.size(), List.copyOf(ignoredRows), List.of());
        } catch (EncryptedDocumentException | NotOfficeXmlFileException | IOException e) {
            return fileError("Não foi possível ler a planilha. Confira se o arquivo .xlsx está íntegro.");
        }
    }

    private List<String> validateFields(
            String cnpj,
            String companyName,
            String tradeName,
            String phone,
            String contactName,
            LocalDate validUntil,
            String validFromText,
            LocalDate validFrom
    ) {
        List<String> errors = new ArrayList<>();
        if (!isValidCnpj(cnpj)) errors.add("CNPJ inválido.");
        if (companyName.isBlank()) errors.add("Razão Social é obrigatória.");
        if (companyName.length() > 100) errors.add("Razão Social excede 100 caracteres.");
        if (tradeName.length() > 100) errors.add("Nome Fantasia excede 100 caracteres.");
        if (phone.length() < 10 || phone.length() > 11) errors.add("Telefone deve conter DDD e 10 ou 11 dígitos.");
        if (contactName.isBlank()) errors.add("Contato é obrigatório.");
        if (contactName.length() > 90) errors.add("Contato excede 90 caracteres.");
        if (validUntil == null) errors.add("Vencimento inválido; use DD/MM/AAAA.");
        if (validFromText != null && !validFromText.isBlank() && validFrom == null) {
            errors.add("Início da Validade inválido; use DD/MM/AAAA.");
        }
        if (validFrom != null && validUntil != null && !validUntil.isAfter(validFrom)) {
            errors.add("Vencimento deve ser posterior ao início da validade.");
        }
        return errors;
    }

    private Map<String, Integer> readHeaders(Row headerRow) {
        if (headerRow == null) return Map.of();
        Map<String, Integer> columns = new HashMap<>();
        DataFormatter formatter = new DataFormatter(Locale.forLanguageTag("pt-BR"));
        for (Cell cell : headerRow) {
            columns.put(normalizeHeader(formatter.formatCellValue(cell)), cell.getColumnIndex());
        }
        return columns;
    }

    private String normalizeHeader(String value) {
        String normalized = Normalizer.normalize(value, Normalizer.Form.NFD)
                .replaceAll("\\p{M}", "")
                .toUpperCase(Locale.ROOT);
        return normalized.replaceAll("[^A-Z0-9]", "");
    }

    private boolean isBlank(Row row, DataFormatter formatter) {
        if (row == null) return true;
        for (Cell cell : row) {
            if (!formatter.formatCellValue(cell).isBlank()) return false;
        }
        return true;
    }

    private String cellText(Row row, Integer column, DataFormatter formatter) {
        if (row == null || column == null || row.getCell(column) == null) return "";
        return formatter.formatCellValue(row.getCell(column)).trim();
    }

    private LocalDate parseDate(Row row, Integer column, DataFormatter formatter) {
        if (row == null || column == null || row.getCell(column) == null) return null;
        Cell cell = row.getCell(column);
        if (cell.getCellType() == CellType.NUMERIC && DateUtil.isCellDateFormatted(cell)) {
            return DateUtil.getLocalDateTime(cell.getNumericCellValue()).toLocalDate();
        }
        String value = formatter.formatCellValue(cell).trim();
        if (value.isEmpty()) return null;
        try {
            return LocalDate.parse(value, DATE_FORMAT);
        } catch (DateTimeParseException e) {
            return null;
        }
    }

    private String normalizeCnpj(String value) {
        return value.replaceAll("[^A-Za-z0-9]", "").toUpperCase(Locale.ROOT);
    }

    private boolean isValidCnpj(String cnpj) {
        if (!cnpj.matches("[0-9A-Z]{12}[0-9]{2}") || cnpj.chars().distinct().count() == 1) {
            return false;
        }
        int first = cnpjCheckDigit(cnpj.substring(0, 12));
        int second = cnpjCheckDigit(cnpj.substring(0, 12) + first);
        return cnpj.endsWith("" + first + second);
    }

    private int cnpjCheckDigit(String value) {
        int sum = 0;
        int weight = 2;
        for (int i = value.length() - 1; i >= 0; i--) {
            sum += (value.charAt(i) - '0') * weight;
            weight = weight == 9 ? 2 : weight + 1;
        }
        int remainder = sum % 11;
        return remainder < 2 ? 0 : 11 - remainder;
    }

    private String normalizePhone(String value) {
        return value.replaceAll("\\D", "");
    }

    private String emptyToNull(String value) {
        return value.isBlank() ? null : value;
    }

    private CertificateImportResultDTO fileError(String message) {
        return new CertificateImportResultDTO(
                0,
                List.of(),
                List.of(new CertificateImportRowErrorDTO(0, message))
        );
    }
}
