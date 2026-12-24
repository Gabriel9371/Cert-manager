package br.com.mage.certmanager.repository;

import br.com.mage.certmanager.entity.CertificatesStatusHistory;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface CertificatesStatusHistoryRepository extends JpaRepository<CertificatesStatusHistory, Long> {

    @Modifying
    @Query("DELETE FROM CertificatesStatusHistory history WHERE history.certificate.id = :certificateId")
    void deleteByCertificateId(@Param("certificateId") Long certificateId);
}
