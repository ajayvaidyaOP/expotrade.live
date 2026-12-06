package com.freshmcalc.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.time.Instant;

public class FxDto {

    /** 1 {@code fromCurrency} = {@code rate} {@code toCurrency}. */
    public record FxRateResponse(
        Long id,
        String fromCurrency,
        String toCurrency,
        BigDecimal rate,
        Instant effectiveDate,
        String source,
        Boolean approved
    ) {}

    public record FxRateRequest(
        @NotBlank @Pattern(regexp = "[A-Za-z]{3}") String fromCurrency,
        @NotBlank @Pattern(regexp = "[A-Za-z]{3}") String toCurrency,
        @NotNull @DecimalMin(value = "0", inclusive = false) BigDecimal rate,
        @Size(max = 255) String source
    ) {}
}
