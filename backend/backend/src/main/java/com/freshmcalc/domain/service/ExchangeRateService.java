package com.freshmcalc.domain.service;

import com.freshmcalc.domain.entity.ExchangeRate;
import com.freshmcalc.domain.repository.ExchangeRateRepository;
import com.freshmcalc.dto.FxDto;
import com.freshmcalc.exception.BadRequestException;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Admin-managed daily exchange rates. Every update is a NEW row (never an
 * overwrite), so the rate history stays auditable and saved cost sheets keep
 * the rate they were calculated with.
 */
@Service
@Transactional(readOnly = true)
public class ExchangeRateService {

    private final ExchangeRateRepository repository;

    public ExchangeRateService(ExchangeRateRepository repository) {
        this.repository = repository;
    }

    /** Latest rate per currency pair. */
    public List<FxDto.FxRateResponse> listCurrent() {
        Map<String, ExchangeRate> latest = new LinkedHashMap<>();
        for (ExchangeRate rate : repository.findAllByOrderByEffectiveDateDescIdDesc()) {
            latest.putIfAbsent(rate.getFromCurrency() + ">" + rate.getToCurrency(), rate);
        }
        return latest.values().stream().map(this::toResponse).toList();
    }

    public List<FxDto.FxRateResponse> history(String from, String to) {
        return repository.findByFromCurrencyAndToCurrencyOrderByEffectiveDateDescIdDesc(
            from.trim().toUpperCase(), to.trim().toUpperCase()).stream().map(this::toResponse).toList();
    }

    @Transactional
    public FxDto.FxRateResponse publish(FxDto.FxRateRequest req) {
        String from = req.fromCurrency().trim().toUpperCase();
        String to = req.toCurrency().trim().toUpperCase();
        if (from.equals(to)) {
            throw new BadRequestException("From and to currencies must be different.");
        }
        ExchangeRate rate = new ExchangeRate();
        rate.setFromCurrency(from);
        rate.setToCurrency(to);
        rate.setRate(req.rate());
        rate.setEffectiveDate(Instant.now());
        rate.setSource(req.source() == null || req.source().isBlank() ? "Admin entry" : req.source().trim());
        rate.setManuallyApproved(true);
        return toResponse(repository.save(rate));
    }

    private FxDto.FxRateResponse toResponse(ExchangeRate r) {
        return new FxDto.FxRateResponse(r.getId(), r.getFromCurrency(), r.getToCurrency(), r.getRate(),
            r.getEffectiveDate(), r.getSource(), r.getManuallyApproved());
    }
}
