package com.freshmcalc.domain.service;

import com.freshmcalc.domain.entity.Country;
import com.freshmcalc.domain.entity.ExchangeRate;
import com.freshmcalc.domain.repository.CountryRepository;
import com.freshmcalc.domain.repository.ExchangeRateRepository;
import com.freshmcalc.dto.MarketDto;
import com.freshmcalc.exception.BadRequestException;
import com.freshmcalc.exception.ResourceNotFoundException;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Destination markets (which countries the calculator can sell into, with their
 * VAT and commission defaults) and the admin-entered daily exchange rates.
 */
@Service
@Transactional(readOnly = true)
public class MarketService {

    static final String BASE_CURRENCY = "INR";

    private final CountryRepository countryRepository;
    private final ExchangeRateRepository exchangeRateRepository;

    public MarketService(CountryRepository countryRepository, ExchangeRateRepository exchangeRateRepository) {
        this.countryRepository = countryRepository;
        this.exchangeRateRepository = exchangeRateRepository;
    }

    /** Markets the calculator offers (enabled destinations; India is never a destination). */
    public List<MarketDto.DestinationMarketResponse> listEnabled() {
        return countryRepository.findAllByOrderByNameAsc().stream()
            .filter(c -> Boolean.TRUE.equals(c.getDestinationEnabled()))
            .map(this::toResponse)
            .toList();
    }

    /** Every country, so the admin can switch markets on and off. */
    public List<MarketDto.DestinationMarketResponse> listAdmin() {
        return countryRepository.findAllByOrderByNameAsc().stream()
            .filter(c -> !"IND".equalsIgnoreCase(c.getCode()))
            .map(this::toResponse)
            .toList();
    }

    @Transactional
    public MarketDto.DestinationMarketResponse updateMarket(Long countryId, MarketDto.DestinationMarketRequest req) {
        Country country = countryRepository.findById(countryId)
            .orElseThrow(() -> new ResourceNotFoundException("Country not found: " + countryId));
        if ("IND".equalsIgnoreCase(country.getCode())) {
            throw new BadRequestException("India is the origin market and cannot be a destination.");
        }
        country.setCurrencyCode(req.currencyCode().trim().toUpperCase(Locale.ROOT));
        country.setVatRatePercent(req.vatRatePercent());
        country.setDefaultCommissionPercent(req.defaultCommissionPercent());
        country.setDestinationEnabled(req.destinationEnabled());
        return toResponse(countryRepository.save(country));
    }

    /** Latest "1 unit = N INR" rate for every currency that has one. */
    public List<MarketDto.ExchangeRateResponse> latestRates() {
        Map<String, ExchangeRate> latest = new LinkedHashMap<>();
        for (ExchangeRate rate : exchangeRateRepository.findByToCurrencyOrderByEffectiveDateDesc(BASE_CURRENCY)) {
            latest.putIfAbsent(rate.getFromCurrency(), rate);
        }
        return latest.values().stream().map(this::toResponse).toList();
    }

    public List<MarketDto.ExchangeRateResponse> rateHistory() {
        return exchangeRateRepository.findByToCurrencyOrderByEffectiveDateDesc(BASE_CURRENCY).stream()
            .limit(500)
            .map(this::toResponse)
            .toList();
    }

    @Transactional
    public MarketDto.ExchangeRateResponse addRate(MarketDto.ExchangeRateRequest req, String updatedBy) {
        String currency = req.currency().trim().toUpperCase(Locale.ROOT);
        if (BASE_CURRENCY.equals(currency)) {
            throw new BadRequestException("INR is the base currency; enter a foreign currency.");
        }
        ExchangeRate rate = new ExchangeRate();
        rate.setFromCurrency(currency);
        rate.setToCurrency(BASE_CURRENCY);
        rate.setRate(req.inrPerUnit());
        rate.setEffectiveDate(Instant.now());
        rate.setSource(req.source() == null || req.source().isBlank() ? "Admin entry" : req.source().trim());
        rate.setManuallyApproved(true);
        return toResponse(exchangeRateRepository.save(rate));
    }

    private MarketDto.DestinationMarketResponse toResponse(Country c) {
        return new MarketDto.DestinationMarketResponse(
            c.getId(), c.getName(), c.getCode(), c.getCurrencyCode(),
            c.getVatRatePercent(), c.getDefaultCommissionPercent(), c.getDestinationEnabled());
    }

    private MarketDto.ExchangeRateResponse toResponse(ExchangeRate r) {
        return new MarketDto.ExchangeRateResponse(
            r.getId(), r.getFromCurrency(), r.getRate(), r.getEffectiveDate(), r.getSource(), r.getUpdatedBy());
    }
}
