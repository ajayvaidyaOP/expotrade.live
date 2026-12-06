package com.freshmcalc.domain.repository;

import com.freshmcalc.domain.entity.DocServicePlan;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface DocServicePlanRepository extends JpaRepository<DocServicePlan, Long> {
    List<DocServicePlan> findByServiceIdOrderBySortOrderAscPriceAsc(Long serviceId);
    List<DocServicePlan> findByServiceIdAndActiveTrueOrderBySortOrderAscPriceAsc(Long serviceId);
}
