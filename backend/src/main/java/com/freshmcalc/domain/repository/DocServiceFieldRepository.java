package com.freshmcalc.domain.repository;

import com.freshmcalc.domain.entity.DocServiceField;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface DocServiceFieldRepository extends JpaRepository<DocServiceField, Long> {
    List<DocServiceField> findByServiceIdOrderBySortOrderAscIdAsc(Long serviceId);
    List<DocServiceField> findByServiceIdAndActiveTrueOrderBySortOrderAscIdAsc(Long serviceId);
    boolean existsByServiceIdAndFieldKey(Long serviceId, String fieldKey);
}
