package com.freshmcalc.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.time.Instant;

public class VesselDto {

    public record VesselResponse(
        Long id,
        String vesselName,
        String voyageNumber,
        String shippingLine,
        Long originPortId,
        String originPortName,
        String originCountry,
        Long destinationPortId,
        String destinationPortName,
        String destinationCountry,
        String containerType,
        Instant cutoffAt,
        Instant etd,
        Instant eta,
        Integer transitDays,
        BigDecimal freightAmount,
        String freightCurrency,
        String notes,
        Boolean active,
        /** UPCOMING, CUTOFF_PASSED or DEPARTED — computed from the current time. */
        String scheduleStatus,
        Instant updatedAt,
        String updatedBy
    ) {}

    public record VesselRequest(
        @NotBlank @Size(max = 150) String vesselName,
        @Size(max = 50) String voyageNumber,
        @Size(max = 150) String shippingLine,
        @NotNull Long originPortId,
        @NotNull Long destinationPortId,
        @Size(max = 30) String containerType,
        Instant cutoffAt,
        @NotNull Instant etd,
        Instant eta,
        @Min(0) Integer transitDays,
        @DecimalMin("0") BigDecimal freightAmount,
        @Pattern(regexp = "[A-Z]{3}") String freightCurrency,
        @Size(max = 500) String notes,
        @NotNull Boolean active
    ) {}
}
