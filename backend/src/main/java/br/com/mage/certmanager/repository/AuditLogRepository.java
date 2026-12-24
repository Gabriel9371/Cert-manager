package br.com.mage.certmanager.repository;

import br.com.mage.certmanager.entity.AuditLog;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface AuditLogRepository extends JpaRepository<AuditLog, Long> {
    List<AuditLog> findTop500ByOrderByOccurredAtDesc();
}
