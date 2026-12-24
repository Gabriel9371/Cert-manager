package br.com.mage.certmanager.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@Entity
@Table(name = "audit_logs")
public class AuditLog {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Enumerated(EnumType.STRING)
    private AuditAction action;

    private LocalDateTime occurredAt;
    private Long certificateId;
    private String certificateName;
    private String certificateCnpj;
    private Long actorId;
    private String actorName;

    @Column(length = 500)
    private String description;
}
