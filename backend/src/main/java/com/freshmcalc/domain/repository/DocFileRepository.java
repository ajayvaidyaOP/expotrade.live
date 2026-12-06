package com.freshmcalc.domain.repository;

import com.freshmcalc.domain.entity.DocFile;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface DocFileRepository extends JpaRepository<DocFile, Long> {
    boolean existsByIdAndUserId(Long id, Long userId);
}
