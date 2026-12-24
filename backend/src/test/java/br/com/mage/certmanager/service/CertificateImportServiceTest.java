package br.com.mage.certmanager.service;

import br.com.mage.certmanager.dto.CertificateCreateRequestDTO;
import br.com.mage.certmanager.dto.CertificateImportResultDTO;
import br.com.mage.certmanager.entity.User;
import br.com.mage.certmanager.repository.CertificateRepository;
import br.com.mage.certmanager.repository.UserRepository;
import org.apache.poi.ss.usermodel.Row;
import org.apache.poi.ss.usermodel.Sheet;
import org.apache.poi.ss.usermodel.WorkbookFactory;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.mock.web.MockMultipartFile;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class CertificateImportServiceTest {

    @Mock
    private CertificateRepository certificateRepository;

    @Mock
    private UserRepository userRepository;

    @Mock
    private CertificateService certificateService;

    @Mock
    private AuditLogService auditLogService;

    @InjectMocks
    private CertificateImportService importService;

    @Test
    void createsEmptyTemplateWithExpectedHeadersAndDateFormat() throws IOException {
        byte[] template = importService.createTemplate();

        try (var workbook = WorkbookFactory.create(new ByteArrayInputStream(template))) {
            Row header = workbook.getSheetAt(0).getRow(0);
            assertEquals("CNPJ", header.getCell(0).getStringCellValue());
            assertEquals("RAZÃO SOCIAL", header.getCell(1).getStringCellValue());
            assertEquals("NOME FANTASIA", header.getCell(2).getStringCellValue());
            assertEquals("TELEFONE", header.getCell(3).getStringCellValue());
            assertEquals("VENCIMENTO", header.getCell(4).getStringCellValue());
            assertEquals("CONTATO", header.getCell(5).getStringCellValue());
            assertTrue(workbook.getSheetAt(0).getRow(1).getCell(4)
                    .getCellStyle().getDataFormatString().contains("yyyy"));
        }
    }

    @Test
    void importsRowsUsingPreviousYearAndDefaults() throws IOException {
        when(userRepository.findById(7L)).thenReturn(Optional.of(User.builder().id(7L).name("Ana").build()));

        CertificateImportResultDTO result = importService.importFile(
                spreadsheet(false, new String[][]{validRow("15/01/2027")}), 7L
        );

        assertEquals(1, result.importedCount());
        assertTrue(result.ignoredRows().isEmpty());
        assertTrue(result.errors().isEmpty());

        ArgumentCaptor<CertificateCreateRequestDTO> captor =
                ArgumentCaptor.forClass(CertificateCreateRequestDTO.class);
        verify(certificateService).createCertificate(captor.capture());
        CertificateCreateRequestDTO imported = captor.getValue();
        assertEquals("2026-01-15", imported.getValidFrom().toString());
        assertEquals("Desconhecido", imported.getIssuer());
        assertNull(imported.getIssuedByUs());
        assertEquals("Empresa Exemplo", imported.getCompanyName());
        assertEquals("Fantasia Exemplo", imported.getTradeName());
        assertEquals("12345678000195", imported.getCnpj());
        assertEquals("11999999999", imported.getContactPhone());
        verify(auditLogService).recordImport(any(User.class), eq(1), eq(0));
    }

    @Test
    void skipsOnlyRowsWithExplicitValidityLongerThanOneYear() throws IOException {
        when(userRepository.findById(7L)).thenReturn(Optional.of(User.builder().id(7L).name("Ana").build()));
        String[] twoYearRow = validRow("15/01/2027");
        String[] oneYearRow = validRow("15/01/2027");
        twoYearRow = append(twoYearRow, "15/01/2025");
        oneYearRow = append(oneYearRow, "15/01/2026");

        CertificateImportResultDTO result = importService.importFile(
                spreadsheet(true, new String[][]{twoYearRow, oneYearRow}), 7L
        );

        assertEquals(1, result.importedCount());
        assertEquals(java.util.List.of(2), result.ignoredRows());
        assertTrue(result.errors().isEmpty());
        verify(certificateService, times(1)).createCertificate(any());
        verify(auditLogService).recordImport(any(User.class), eq(1), eq(1));
    }

    @Test
    void rejectsDuplicateCnpjWithoutCreatingAnyCertificates() throws IOException {
        when(userRepository.findById(7L)).thenReturn(Optional.of(User.builder().id(7L).name("Ana").build()));
        String[] first = validRow("15/01/2027");
        String[] duplicate = validRow("20/02/2027");

        CertificateImportResultDTO result = importService.importFile(
                spreadsheet(false, new String[][]{first, duplicate}), 7L
        );

        assertEquals(0, result.importedCount());
        assertEquals(1, result.errors().size());
        assertEquals(3, result.errors().getFirst().row());
        verifyNoInteractions(certificateService);
        verifyNoInteractions(auditLogService);
    }

    private MockMultipartFile spreadsheet(boolean includeStartDate, String[][] rows) throws IOException {
        try (XSSFWorkbook workbook = new XSSFWorkbook();
             ByteArrayOutputStream output = new ByteArrayOutputStream()) {
            Sheet sheet = workbook.createSheet("Certificados");
            Row header = sheet.createRow(0);
            String[] headers = includeStartDate
                    ? new String[]{"CNPJ", "RAZÃO SOCIAL", "NOME FANTASIA", "TELEFONE", "VENCIMENTO", "CONTATO", "INÍCIO DA VALIDADE"}
                    : new String[]{"CNPJ", "RAZÃO SOCIAL", "NOME FANTASIA", "TELEFONE", "VENCIMENTO", "CONTATO"};
            for (int column = 0; column < headers.length; column++) {
                header.createCell(column).setCellValue(headers[column]);
            }
            for (int i = 0; i < rows.length; i++) {
                Row row = sheet.createRow(i + 1);
                for (int column = 0; column < rows[i].length; column++) {
                    row.createCell(column).setCellValue(rows[i][column]);
                }
            }
            workbook.write(output);
            return new MockMultipartFile(
                    "file",
                    "certificados.xlsx",
                    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
                    output.toByteArray()
            );
        }
    }

    private String[] validRow(String dueDate) {
        return new String[]{
                "12.345.678/0001-95",
                "Empresa Exemplo",
                "Fantasia Exemplo",
                "(11) 99999-9999",
                dueDate,
                "Ana"
        };
    }

    private String[] append(String[] values, String value) {
        String[] expanded = java.util.Arrays.copyOf(values, values.length + 1);
        expanded[values.length] = value;
        return expanded;
    }
}
