package br.com.mage.certmanager.service;

import br.com.mage.certmanager.dto.AuditLogResponseDTO;
import br.com.mage.certmanager.entity.AuditAction;
import br.com.mage.certmanager.entity.AuditLog;
import br.com.mage.certmanager.entity.Certificate;
import br.com.mage.certmanager.entity.User;
import br.com.mage.certmanager.repository.AuditLogRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

@RequiredArgsConstructor
@Service
public class AuditLogService {

    private final AuditLogRepository auditLogRepository;

    @Transactional
    public void record(
            AuditAction action,
            Certificate certificate,
            User actor,
            String fallbackActorName,
            String description
    ) {
        AuditLog log = AuditLog.builder()
                .action(action)
                .occurredAt(LocalDateTime.now())
                .certificateId(certificate.getId())
                .certificateName(certificate.getCompanyName())
                .certificateCnpj(certificate.getCnpj())
                .actorId(actor == null ? null : actor.getId())
                .actorName(actor == null ? fallbackActorName : actor.getName())
                .description(description)
                .build();

        auditLogRepository.save(log);
    }

    @Transactional
    public void recordImport(User actor, int importedCount, int ignoredCount) {
        String description = importedCount + " certificado(s) importado(s)";
        if (ignoredCount > 0) {
            description += "; " + ignoredCount
                    + " linha(s) ignorada(s) por prazo superior a 1 ano";
        }

        auditLogRepository.save(AuditLog.builder()
                .action(AuditAction.IMPORT)
                .occurredAt(LocalDateTime.now())
                .certificateName("Importação de certificados")
                .actorId(actor.getId())
                .actorName(actor.getName())
                .description(description)
                .build());
    }

    @Transactional(readOnly = true)
    public List<AuditLogResponseDTO> listRecent() {
        return auditLogRepository.findTop500ByOrderByOccurredAtDesc().stream()
                .map(log -> new AuditLogResponseDTO(
                        log.getId(),
                        log.getAction(),
                        log.getOccurredAt(),
                        log.getCertificateId(),
                        log.getCertificateName(),
                        log.getCertificateCnpj(),
                        log.getActorId(),
                        log.getActorName(),
                        log.getDescription()
                ))
                .toList();
    }
}
