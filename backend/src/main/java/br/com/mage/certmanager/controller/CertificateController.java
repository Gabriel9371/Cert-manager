package br.com.mage.certmanager.controller;

import br.com.mage.certmanager.dto.CertificateCreateRequestDTO;
import br.com.mage.certmanager.dto.CertificateImportResultDTO;
import br.com.mage.certmanager.dto.CertificateResponseDTO;
import br.com.mage.certmanager.dto.CertificateUpdateRequestDTO;
import br.com.mage.certmanager.dto.RenewCertificateRequestDTO;
import br.com.mage.certmanager.dto.StatusCertificateDTO;
import br.com.mage.certmanager.service.CertificateService;
import br.com.mage.certmanager.service.CertificateImportService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.List;

@RestController
@RequestMapping("/certificates")
@RequiredArgsConstructor
public class CertificateController {

    private final CertificateService certificateService;
    private final CertificateImportService certificateImportService;

    @GetMapping
    public ResponseEntity<List<CertificateResponseDTO>> listAllCertificates() {
        return ResponseEntity.ok(certificateService.listAllCertificates());
    }

    @GetMapping("/{id}")
    public ResponseEntity<CertificateResponseDTO> listCertificateById(@PathVariable Long id) {
        return ResponseEntity.ok(certificateService.listCertificateById(id));
    }

    @PostMapping
    public ResponseEntity<CertificateResponseDTO> createCertificate(@RequestBody @Valid CertificateCreateRequestDTO dto) {
        CertificateResponseDTO certificate = certificateService.createCertificate(dto);

        return ResponseEntity.status(HttpStatus.CREATED).body(certificate);
    }

    @GetMapping("/import/template")
    public ResponseEntity<byte[]> downloadImportTemplate() throws IOException {
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(
                        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"))
                .header("Content-Disposition", "attachment; filename=certificados-importacao.xlsx")
                .body(certificateImportService.createTemplate());
    }

    @PostMapping(value = "/import", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<CertificateImportResultDTO> importCertificates(
            @RequestParam("file") MultipartFile file,
            @RequestParam("createdByUserId") Long createdByUserId
    ) {
        return ResponseEntity.ok(certificateImportService.importFile(file, createdByUserId));
    }

    @PatchMapping("/{id}")
    public ResponseEntity<CertificateResponseDTO> updateCertificate(
            @RequestBody @Valid CertificateUpdateRequestDTO uDto,
            @PathVariable Long id,
            @RequestHeader(name = "X-Actor-User-Id", required = false) Long actorUserId
    ) {
        return ResponseEntity.ok(certificateService.updateCertificate(uDto, id, actorUserId));
    }

    @PatchMapping("/{id}/status")
    public ResponseEntity<CertificateResponseDTO> updateStatus(@RequestBody @Valid StatusCertificateDTO dto, @PathVariable Long id) {
        return ResponseEntity.ok(certificateService.updateStatusCertificate(id, dto));
    }

    @PostMapping("/{id}/renew")
    public ResponseEntity<CertificateResponseDTO> renewCertificate(@RequestBody @Valid RenewCertificateRequestDTO dto, @PathVariable Long id) {
        return ResponseEntity.ok(certificateService.renewCertificate(id, dto));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteCertificate(
            @PathVariable Long id,
            @RequestHeader(name = "X-Actor-User-Id", required = false) Long actorUserId
    ) {
        certificateService.deleteCertificate(id, actorUserId);

        return ResponseEntity.noContent().build();
    }

    @GetMapping("/expired")
    public ResponseEntity<List<CertificateResponseDTO>> expiredCertificates() {
        return ResponseEntity.ok(certificateService.listExpiredCertificates());
    }
}