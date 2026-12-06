package com.freshmcalc.controller;

import com.freshmcalc.config.security.CustomerUserDetails;
import com.freshmcalc.domain.service.CountryProductService;
import com.freshmcalc.domain.service.MarketService;
import com.freshmcalc.dto.MarketDto;
import com.freshmcalc.exception.BadRequestException;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

/** Destination markets and exchange rates. Read: any signed-in user. Write: admin. */
@RestController
@RequestMapping("/api/v1/markets")
public class MarketController {

    private final MarketService marketService;
    private final CountryProductService countryProductService;

    public MarketController(MarketService marketService, CountryProductService countryProductService) {
        this.marketService = marketService;
        this.countryProductService = countryProductService;
    }

    @GetMapping("/destinations")
    public ResponseEntity<List<MarketDto.DestinationMarketResponse>> destinations() {
        return ResponseEntity.ok(marketService.listEnabled());
    }

    @GetMapping("/destinations/admin")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<List<MarketDto.DestinationMarketResponse>> destinationsAdmin() {
        return ResponseEntity.ok(marketService.listAdmin());
    }

    @PutMapping("/destinations/{countryId}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<MarketDto.DestinationMarketResponse> updateDestination(
            @PathVariable("countryId") Long countryId,
            @Valid @RequestBody MarketDto.DestinationMarketRequest req) {
        return ResponseEntity.ok(marketService.updateMarket(countryId, req));
    }

    /** All products, flagged with whether this country trades them (admin). */
    @GetMapping("/destinations/{countryId}/products")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<List<MarketDto.CountryProductResponse>> countryProducts(@PathVariable("countryId") Long countryId) {
        return ResponseEntity.ok(countryProductService.list(countryId));
    }

    /** Replace the products this country trades (admin). */
    @PutMapping("/destinations/{countryId}/products")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<List<MarketDto.CountryProductResponse>> setCountryProducts(
            @PathVariable("countryId") Long countryId,
            @Valid @RequestBody MarketDto.CountryProductsRequest req) {
        return ResponseEntity.ok(countryProductService.replace(countryId, req.productIds()));
    }

    @GetMapping("/exchange-rates")
    public ResponseEntity<List<MarketDto.ExchangeRateResponse>> latestRates() {
        return ResponseEntity.ok(marketService.latestRates());
    }

    @GetMapping("/exchange-rates/history")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<List<MarketDto.ExchangeRateResponse>> rateHistory() {
        return ResponseEntity.ok(marketService.rateHistory());
    }

    @PostMapping("/exchange-rates")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<MarketDto.ExchangeRateResponse> addRate(
            @AuthenticationPrincipal CustomerUserDetails principal,
            @Valid @RequestBody MarketDto.ExchangeRateRequest req) {
        if (principal == null) throw new BadRequestException("Authentication required.");
        return ResponseEntity.ok(marketService.addRate(req, principal.getUser().getEmail()));
    }
}
