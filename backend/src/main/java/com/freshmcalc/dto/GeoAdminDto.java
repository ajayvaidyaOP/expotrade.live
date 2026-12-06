package com.freshmcalc.dto;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;

/** Admin requests to add / edit countries and their cities. */
public final class GeoAdminDto {

    private GeoAdminDto() {}

    public record CountryRequest(
        @NotBlank @Size(max = 100) String name,
        @NotBlank @Pattern(regexp = "[A-Za-z]{3}", message = "Country code must be 3 letters, e.g. SAU") String code,
        @NotBlank @Pattern(regexp = "[A-Za-z]{3}", message = "Currency must be 3 letters, e.g. SAR") String currencyCode,
        @DecimalMin("0") @DecimalMax("100") BigDecimal vatRatePercent,
        @DecimalMin("0") @DecimalMax("100") BigDecimal defaultCommissionPercent,
        @NotNull Boolean destinationEnabled
    ) {}

    public record CityRequest(
        @NotBlank @Size(max = 100) String name,
        @Size(max = 100) String state
    ) {}

    public record CityResponse(Long id, Long countryId, String name, String state) {}
}
