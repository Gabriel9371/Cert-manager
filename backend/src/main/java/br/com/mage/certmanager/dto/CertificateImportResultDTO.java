package br.com.mage.certmanager.dto;

import java.util.List;

public record CertificateImportResultDTO(
        int importedCount,
        List<Integer> ignoredRows,
        List<CertificateImportRowErrorDTO> errors
) {
}
