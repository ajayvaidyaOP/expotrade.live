package com.freshmcalc.domain.repository;

import com.freshmcalc.domain.entity.Vessel;
import java.time.Instant;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface VesselRepository extends JpaRepository<Vessel, Long> {

    /** Active sailings that have not departed yet, soonest first. */
    List<Vessel> findByActiveTrueAndEtdGreaterThanEqualOrderByEtdAsc(Instant from);

    List<Vessel> findAllByOrderByEtdDesc();
}
