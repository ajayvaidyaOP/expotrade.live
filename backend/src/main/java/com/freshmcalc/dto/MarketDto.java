package com.freshmcalc.dto;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

/** Destination markets (VAT, commission, currency) and daily exchange rates. */
public class MarketDto {

    public record DestinationMarketResponse(
        Long countryId,
        String name,
        String code,
        String currencyCode,
        BigDecimal vatRatePercent,
        BigDecimal defaultCommissionPercent,
        Boolean destinationEnabled
    ) {}

    public record DestinationMarketRequest(
        @NotBlank @Pattern(regexp = "[A-Z]{3}") String currencyCode,
        @DecimalMin("0") @DecimalMax("100") BigDecimal vatRatePercent,
        @DecimalMin("0") @DecimalMax("100") BigDecimal defaultCommissionPercent,
        @NotNull Boolean destinationEnabled
    ) {}

    /** 1 unit of {@code currency} = {@code inrPerUnit} INR. */
    public record ExchangeRateResponse(
        Long id,
        String currency,
        BigDecimal inrPerUnit,
        Instant effectiveDate,
        String source,
        String updatedBy
    ) {}

    public record ExchangeRateRequest(
        @NotBlank @Pattern(regexp = "[A-Z]{3}") String currency,
        @NotNull @DecimalMin(value = "0", inclusive = false) BigDecimal inrPerUnit,
        @Size(max = 255) String source
    ) {}

    /** One product and whether the selected country trades it. */
    public record CountryProductResponse(
        Long productId,
        String name,
        String category,
        String status,
        Boolean enabled
    ) {}

    public record CountryProductsRequest(@NotNull List<Long> productIds) {}
}
