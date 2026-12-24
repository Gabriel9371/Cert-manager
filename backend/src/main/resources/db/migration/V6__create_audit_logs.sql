CREATE TABLE audit_logs (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    action VARCHAR(32) NOT NULL,
    occurred_at DATETIME NOT NULL,
    certificate_id BIGINT,
    certificate_name VARCHAR(100),
    certificate_cnpj VARCHAR(18),
    actor_id BIGINT,
    actor_name VARCHAR(100) NOT NULL,
    description VARCHAR(500) NOT NULL,
    INDEX idx_audit_logs_occurred_at (occurred_at)
);

INSERT INTO audit_logs (
    action,
    occurred_at,
    certificate_id,
    certificate_name,
    certificate_cnpj,
    actor_id,
    actor_name,
    description
)
SELECT
    'STATUS_CHANGED',
    COALESCE(status_history.changed_at, CURRENT_TIMESTAMP),
    status_history.certificate_id,
    COALESCE(cert.company_name, CONCAT('Certificado #', status_history.certificate_id)),
    cert.cnpj,
    status_history.changed_by_id,
    COALESCE(actor.name, 'Sistema'),
    CONCAT(
        'Status alterado de ',
        COALESCE(status_history.previous_status, 'desconhecido'),
        ' para ',
        COALESCE(status_history.new_status, 'desconhecido')
    )
FROM certificate_status_history status_history
LEFT JOIN certificates cert ON cert.id = status_history.certificate_id
LEFT JOIN users actor ON actor.id = status_history.changed_by_id;
