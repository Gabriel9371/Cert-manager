package br.com.mage.certmanager.service;

import br.com.mage.certmanager.entity.AuditAction;
import br.com.mage.certmanager.entity.AuditLog;
import br.com.mage.certmanager.entity.Certificate;
import br.com.mage.certmanager.entity.User;
import br.com.mage.certmanager.repository.AuditLogRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.mockito.Mockito.verify;

@ExtendWith(MockitoExtension.class)
class AuditLogServiceTest {

    @Mock
    private AuditLogRepository auditLogRepository;

    @InjectMocks
    private AuditLogService auditLogService;

    @Test
    void recordStoresCertificateAndActorSnapshots() {
        Certificate certificate = Certificate.builder()
                .id(12L)
                .companyName("Empresa Exemplo")
                .cnpj("12345678000199")
                .build();
        User actor = User.builder()
                .id(4L)
                .name("Pessoa Exemplo")
                .build();

        auditLogService.record(
                AuditAction.UPDATED,
                certificate,
                actor,
                "Usuário não identificado",
                "Dados do certificado atualizados"
        );

        ArgumentCaptor<AuditLog> captor = ArgumentCaptor.forClass(AuditLog.class);
        verify(auditLogRepository).save(captor.capture());
        AuditLog saved = captor.getValue();

        assertEquals(AuditAction.UPDATED, saved.getAction());
        assertEquals(12L, saved.getCertificateId());
        assertEquals("Empresa Exemplo", saved.getCertificateName());
        assertEquals("12345678000199", saved.getCertificateCnpj());
        assertEquals(4L, saved.getActorId());
        assertEquals("Pessoa Exemplo", saved.getActorName());
        assertNotNull(saved.getOccurredAt());
    }

    @Test
    void recordUsesFallbackActorWhenNoUserWasSelected() {
        Certificate certificate = Certificate.builder()
                .id(12L)
                .companyName("Empresa Exemplo")
                .cnpj("12345678000199")
                .build();

        auditLogService.record(
                AuditAction.STATUS_CHANGED,
                certificate,
                null,
                "Sistema",
                "Status alterado de ACTIVE para EXPIRED"
        );

        ArgumentCaptor<AuditLog> captor = ArgumentCaptor.forClass(AuditLog.class);
        verify(auditLogRepository).save(captor.capture());
        assertEquals("Sistema", captor.getValue().getActorName());
        assertNull(captor.getValue().getActorId());
    }

    @Test
    void recordImportStoresBatchActionAndActor() {
        User actor = User.builder()
                .id(4L)
                .name("Pessoa Exemplo")
                .build();

        auditLogService.recordImport(actor, 3, 1);

        ArgumentCaptor<AuditLog> captor = ArgumentCaptor.forClass(AuditLog.class);
        verify(auditLogRepository).save(captor.capture());
        AuditLog saved = captor.getValue();

        assertEquals(AuditAction.IMPORT, saved.getAction());
        assertEquals("Importação de certificados", saved.getCertificateName());
        assertEquals(4L, saved.getActorId());
        assertEquals("Pessoa Exemplo", saved.getActorName());
        assertEquals("3 certificado(s) importado(s); 1 linha(s) ignorada(s) por prazo superior a 1 ano",
                saved.getDescription());
        assertNotNull(saved.getOccurredAt());
        assertNull(saved.getCertificateId());
        assertNull(saved.getCertificateCnpj());
    }
}
