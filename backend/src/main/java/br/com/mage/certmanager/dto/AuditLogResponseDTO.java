package br.com.mage.certmanager.dto;

import br.com.mage.certmanager.entity.AuditAction;

import java.time.LocalDateTime;

public record AuditLogResponseDTO(
        Long id,
        AuditAction action,
        LocalDateTime occurredAt,
        Long certificateId,
        String certificateName,
        String certificateCnpj,
        Long actorId,
        String actorName,
        String description
) {
}
