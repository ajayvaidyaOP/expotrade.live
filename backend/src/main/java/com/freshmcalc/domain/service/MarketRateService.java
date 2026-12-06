package com.freshmcalc.domain.service;

import com.freshmcalc.domain.entity.MarketRate;
import com.freshmcalc.domain.entity.MarketRateHistory;
import com.freshmcalc.domain.entity.ProductVariety;
import com.freshmcalc.domain.entity.RateStatus;
import com.freshmcalc.domain.repository.MarketRateHistoryRepository;
import com.freshmcalc.domain.repository.MarketRateRepository;
import com.freshmcalc.domain.repository.ProductVarietyRepository;
import com.freshmcalc.dto.RateDto;
import com.freshmcalc.exception.BadRequestException;
import com.freshmcalc.exception.ResourceNotFoundException;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Overseas market-rate management. Rates are wholesale prices in the destination
 * market (Dubai, Riyadh, Rotterdam...) in that market's currency — never Indian
 * domestic prices. India is only the sourcing origin.
 */
@Service
@Transactional
public class MarketRateService {

    private final MarketRateRepository marketRateRepository;
    private final MarketRateHistoryRepository historyRepository;
    private final ProductVarietyRepository varietyRepository;

    public MarketRateService(MarketRateRepository marketRateRepository,
                             MarketRateHistoryRepository historyRepository,
                             ProductVarietyRepository varietyRepository) {
        this.marketRateRepository = marketRateRepository;
        this.historyRepository = historyRepository;
        this.varietyRepository = varietyRepository;
    }

    public List<RateDto.MarketRateResponse> getPublishedRates() {
        return marketRateRepository.findAll().stream()
            .filter(r -> RateStatus.PUBLISHED.equals(r.getStatus()))
            .map(this::toResponse)
            .collect(Collectors.toList());
    }

    public List<RateDto.MarketRateResponse> getAllRates() {
        return marketRateRepository.findAll().stream().map(this::toResponse).toList();
    }

    public List<RateDto.MarketRateResponse> getRateHistory() {
        return historyRepository.findTop1000ByStatusOrderByCreatedAtDesc(RateStatus.PUBLISHED).stream()
            .filter(h -> h.getMarketRate() != null)
            .map(this::toHistoryResponse)
            .toList();
    }

    public RateDto.MarketRateResponse getRate(Long id) {
        MarketRate rate = marketRateRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("Market rate not found: " + id));
        if (!RateStatus.PUBLISHED.equals(rate.getStatus())) {
            throw new ResourceNotFoundException("Published market rate not found: " + id);
        }
        return toResponse(rate);
    }

    public RateDto.MarketRateResponse createRate(RateDto.CreateMarketRateRequest req, String updatedBy) {
        requireOverseasMarket(req.country(), req.city(), req.currency());
        ProductVariety variety = varietyRepository.findById(req.productVarietyId())
            .orElseThrow(() -> new ResourceNotFoundException("Product variety not found: " + req.productVarietyId()));

        MarketRate rate = new MarketRate();
        rate.setProductVariety(variety);
        // Dubai remains the default market for older clients that send no location.
        boolean noLocation = isBlank(req.country()) && isBlank(req.city());
        rate.setMarketName(req.marketName() != null ? req.marketName() : noLocation ? "Dubai, UAE" : req.city());
        rate.setCountry(!isBlank(req.country()) ? req.country().trim() : "UAE");
        rate.setCity(!isBlank(req.city()) ? req.city().trim() : noLocation ? "Dubai" : req.country().trim());
        rate.setPriceAmount(req.priceAmount());
        rate.setCurrency(!isBlank(req.currency()) ? req.currency().trim().toUpperCase() : "AED");
        rate.setPricingUnit(req.pricingUnit());
        rate.setPackagingDetails(req.packagingDetails());
        rate.setOriginCountry(req.originCountry());
        rate.setEffectiveDateTime(req.effectiveDateTime() != null ? req.effectiveDateTime() : Instant.now());
        rate.setLastUpdated(Instant.now());
        rate.setDataSource(req.dataSource() != null ? req.dataSource() : "ADMIN");
        rate.setSourceReference(req.sourceReference());
        rate.setAutomaticallyFetched(false); // admin-entered; never labeled as real-time auto-fetched
        rate.setStatus(RateStatus.DRAFT);
        rate.setUpdatedBy(updatedBy);

        MarketRate saved = marketRateRepository.save(rate);
        return toResponse(saved);
    }

    public RateDto.MarketRateResponse updateRate(Long id, RateDto.UpdateMarketRateRequest req, String updatedBy) {
        requireOverseasMarket(req.country(), req.city(), req.currency());
        MarketRate rate = marketRateRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("Market rate not found: " + id));

        // Snapshot history before change
        MarketRateHistory history = new MarketRateHistory();
        history.setMarketRate(rate);
        history.setPriceAmount(rate.getPriceAmount());
        history.setCurrency(rate.getCurrency());
        history.setPricingUnit(rate.getPricingUnit());
        history.setEffectiveDateTime(rate.getEffectiveDateTime());
        history.setStatus(rate.getStatus());
        history.setChangedBy(updatedBy);
        history.setChangeReason("Update by " + updatedBy);
        historyRepository.save(history);

        if (req.marketName() != null) rate.setMarketName(req.marketName());
        if (req.country() != null) rate.setCountry(req.country());
        if (req.city() != null) rate.setCity(req.city());
        if (req.priceAmount() != null) rate.setPriceAmount(req.priceAmount());
        if (req.currency() != null) rate.setCurrency(req.currency());
        if (req.pricingUnit() != null) rate.setPricingUnit(req.pricingUnit());
        if (req.packagingDetails() != null) rate.setPackagingDetails(req.packagingDetails());
        if (req.originCountry() != null) rate.setOriginCountry(req.originCountry());
        if (req.effectiveDateTime() != null) rate.setEffectiveDateTime(req.effectiveDateTime());
        if (req.dataSource() != null) rate.setDataSource(req.dataSource());
        if (req.sourceReference() != null) rate.setSourceReference(req.sourceReference());
        rate.setLastUpdated(Instant.now());
        rate.setUpdatedBy(updatedBy);

        MarketRate saved = marketRateRepository.save(rate);
        if (RateStatus.PUBLISHED.equals(saved.getStatus())) {
            snapshotPublished(saved, updatedBy, "Published rate updated");
        }
        return toResponse(saved);
    }

    public RateDto.MarketRateResponse publishRate(Long id, RateDto.PublishRateRequest req, String updatedBy) {
        MarketRate rate = marketRateRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("Market rate not found: " + id));
        RateStatus previousStatus = rate.getStatus();
        rate.setStatus(req.status() != null ? RateStatus.valueOf(req.status()) : RateStatus.PUBLISHED);
        rate.setLastUpdated(Instant.now());
        rate.setUpdatedBy(updatedBy);
        MarketRate saved = marketRateRepository.save(rate);
        if (RateStatus.PUBLISHED.equals(saved.getStatus()) && previousStatus != RateStatus.PUBLISHED) {
            snapshotPublished(saved, updatedBy, "Rate published");
        }
        return toResponse(saved);
    }

    public void markStale(Long id, String updatedBy) {
        MarketRate rate = marketRateRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("Market rate not found: " + id));
        rate.setStatus(RateStatus.STALE);
        rate.setLastUpdated(Instant.now());
        rate.setUpdatedBy(updatedBy);
        marketRateRepository.save(rate);
    }

    private void snapshotPublished(MarketRate rate, String changedBy, String reason) {
        MarketRateHistory history = new MarketRateHistory();
        history.setMarketRate(rate);
        history.setPriceAmount(rate.getPriceAmount());
        history.setCurrency(rate.getCurrency());
        history.setPricingUnit(rate.getPricingUnit());
        history.setEffectiveDateTime(rate.getEffectiveDateTime());
        history.setStatus(RateStatus.PUBLISHED);
        history.setChangedBy(changedBy);
        history.setChangeReason(reason);
        historyRepository.save(history);
    }

    private RateDto.MarketRateResponse toHistoryResponse(MarketRateHistory h) {
        MarketRate r = h.getMarketRate();
        ProductVariety v = r.getProductVariety();
        return new RateDto.MarketRateResponse(
            h.getId(), v != null ? v.getId() : null,
            v != null ? v.getProduct().getName() : null,
            v != null ? v.getVariety() : null, v != null ? v.getGrade() : null,
            r.getMarketName(), r.getCountry(), r.getCity(), h.getPriceAmount(), h.getCurrency(),
            h.getPricingUnit(), r.getPackagingDetails(), r.getOriginCountry(), h.getEffectiveDateTime(),
            h.getCreatedAt(), r.getDataSource(), r.getSourceReference(), r.getAutomaticallyFetched(),
            h.getStatus() != null ? h.getStatus().name() : null, h.getChangedBy());
    }

    private static boolean isBlank(String value) {
        return value == null || value.isBlank();
    }

    /**
     * Subscriber rates are overseas selling prices. Indian domestic prices
     * (India / INR) are rejected, and a non-UAE market must state its currency
     * so a Riyadh price is never silently stored as AED.
     */
    private void requireOverseasMarket(String country, String city, String currency) {
        String c = country == null ? "" : country.trim().toLowerCase();
        String ccy = currency == null ? "" : currency.trim().toUpperCase();
        if (c.equals("india") || c.equals("ind") || "INR".equals(ccy)) {
            throw new BadRequestException("Market rates must be overseas selling prices, not Indian domestic prices.");
        }
        boolean uae = c.isEmpty() || c.equals("uae") || c.equals("united arab emirates") || c.equals("are");
        if (!uae && ccy.isEmpty()) {
            throw new BadRequestException("Enter the currency of the market price (e.g. SAR, EUR, GBP).");
        }
    }

    private RateDto.MarketRateResponse toResponse(MarketRate r) {
        ProductVariety v = r.getProductVariety();
        return new RateDto.MarketRateResponse(
            r.getId(),
            v != null ? v.getId() : null,
            v != null ? v.getProduct().getName() : null,
            v != null ? v.getVariety() : null,
            v != null ? v.getGrade() : null,
            r.getMarketName(),
            r.getCountry(),
            r.getCity(),
            r.getPriceAmount(),
            r.getCurrency(),
            r.getPricingUnit(),
            r.getPackagingDetails(),
            r.getOriginCountry(),
            r.getEffectiveDateTime(),
            r.getLastUpdated(),
            r.getDataSource(),
            r.getSourceReference(),
            r.getAutomaticallyFetched(),
            r.getStatus() != null ? r.getStatus().name() : null,
            r.getUpdatedBy()
        );
    }
}
