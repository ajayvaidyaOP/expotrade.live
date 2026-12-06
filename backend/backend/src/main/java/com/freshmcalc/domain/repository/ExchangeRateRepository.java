package com.freshmcalc.domain.repository;

import com.freshmcalc.domain.entity.ExchangeRate;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface ExchangeRateRepository extends JpaRepository<ExchangeRate, Long> {

    /** Every rate that converts a currency into the given target, newest first. */
    List<ExchangeRate> findByToCurrencyOrderByEffectiveDateDesc(String toCurrency);

    // Used by your existing ExchangeRateService.
    List<ExchangeRate> findAllByOrderByEffectiveDateDescIdDesc();

    List<ExchangeRate> findByFromCurrencyAndToCurrencyOrderByEffectiveDateDescIdDesc(
        String fromCurrency, String toCurrency);
}