package com.freshmcalc.domain.repository;

import com.freshmcalc.domain.entity.PortCharge;
import java.time.Instant;
import java.util.Collection;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

@Repository
public interface PortChargeRepository extends JpaRepository<PortCharge, Long> {
    List<PortCharge> findByPort_IdIn(Collection<Long> portIds);

    // JPQL (not a native SELECT EXISTS) so it behaves the same on MySQL and returns a real boolean.
    @Query("""
        SELECT COUNT(c) > 0 FROM PortCharge c
        WHERE c.port.id = :portId
          AND c.direction = :direction
          AND c.chargeCategory = :chargeCategory
          AND c.description = :description
          AND c.currency = :currency
          AND c.chargingBasis = :chargingBasis
          AND c.shippingMode = :shippingMode
          AND COALESCE(c.containerType, '') = COALESCE(:containerType, '')
          AND COALESCE(c.productName, '') = COALESCE(:productName, '')
          AND c.effectiveFrom = :effectiveFrom
          AND COALESCE(c.source, '') = COALESCE(:source, '')
          AND c.id <> COALESCE(:excludeId, -1L)
        """)
    boolean existsDuplicateRecord(
        @Param("portId") Long portId,
        @Param("direction") String direction,
        @Param("chargeCategory") String chargeCategory,
        @Param("description") String description,
        @Param("currency") String currency,
        @Param("chargingBasis") String chargingBasis,
        @Param("shippingMode") String shippingMode,
        @Param("containerType") String containerType,
        @Param("productName") String productName,
        @Param("effectiveFrom") Instant effectiveFrom,
        @Param("source") String source,
        @Param("excludeId") Long excludeId
    );
}
