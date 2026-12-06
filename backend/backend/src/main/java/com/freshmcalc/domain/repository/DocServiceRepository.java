package com.freshmcalc.domain.repository;

import com.freshmcalc.domain.entity.DocService;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface DocServiceRepository extends JpaRepository<DocService, Long> {
    List<DocService> findByActiveTrueOrderBySortOrderAscNameAsc();
    List<DocService> findAllByOrderBySortOrderAscNameAsc();
    boolean existsByCodeIgnoreCase(String code);
}
