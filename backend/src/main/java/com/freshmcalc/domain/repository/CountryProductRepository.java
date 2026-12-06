package com.freshmcalc.domain.repository;

import com.freshmcalc.domain.entity.CountryProduct;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface CountryProductRepository extends JpaRepository<CountryProduct, Long> {
    List<CountryProduct> findByCountryId(Long countryId);
    boolean existsByCountryIdAndProductId(Long countryId, Long productId);
}
