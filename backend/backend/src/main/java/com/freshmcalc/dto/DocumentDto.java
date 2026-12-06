package com.freshmcalc.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;

/** Request/response shapes for Export Documentation Services. */
public class DocumentDto {

    /* ------------------------------------------------------------ catalogue */

    public record PlanResponse(
        Long id, String name, String description, BigDecimal price, String validityLabel,
        Integer turnaroundDays, Boolean active, Integer sortOrder) {}

    public record FieldResponse(
        Long id, String fieldKey, String label, String fieldType, Boolean required,
        String placeholder, String helpText, List<String> options, Integer sortOrder, Boolean active) {}

    /** Card on the documents screen. */
    public record ServiceSummary(
        Long id, String code, String name, String description, String category, String iconKey,
        Integer turnaroundDays, Boolean active, Integer sortOrder, BigDecimal startingPrice, int planCount) {}

    /** Everything the order form (or the admin editor) needs. */
    public record ServiceDetail(
        Long id, String code, String name, String description, String category, String iconKey,
        String instructions, Integer turnaroundDays, Boolean active, Integer sortOrder,
        List<PlanResponse> plans, List<FieldResponse> fields) {}

    public record ServiceRequest(
        @NotBlank @Size(max = 60) String code,
        @NotBlank @Size(max = 150) String name,
        @Size(max = 600) String description,
        @Size(max = 60) String category,
        @Size(max = 40) String iconKey,
        @Size(max = 4000) String instructions,
        @NotNull @Min(0) Integer turnaroundDays,
        @NotNull Boolean active,
        @NotNull Integer sortOrder) {}

    public record PlanRequest(
        @NotBlank @Size(max = 120) String name,
        @Size(max = 500) String description,
        @NotNull @DecimalMin(value = "1", message = "Price must be at least 1") BigDecimal price,
        @Size(max = 60) String validityLabel,
        @Min(0) Integer turnaroundDays,
        @NotNull Boolean active,
        @NotNull Integer sortOrder) {}

    public record FieldRequest(
        @Size(max = 60) String fieldKey,
        @NotBlank @Size(max = 150) String label,
        @NotBlank String fieldType,
        @NotNull Boolean required,
        @Size(max = 200) String placeholder,
        @Size(max = 300) String helpText,
        List<String> options,
        @NotNull Integer sortOrder,
        @NotNull Boolean active) {}

    /* --------------------------------------------------------------- orders */

    public record CreateOrderRequest(
        @NotNull Long serviceId,
        Long planId,
        @NotBlank @Size(max = 150) String contactName,
        @NotBlank @Size(max = 190) String contactEmail,
        @NotBlank @Size(max = 30) String contactPhone,
        Map<String, String> answers) {}

    public record Answer(String key, String label, String value) {}

    public record OrderResponse(
        Long id, String orderNo, Long serviceId, String serviceName, Long planId, String planName,
        BigDecimal amount, String currency, String status, String contactName, String contactEmail,
        String contactPhone, List<Answer> answers, Integer turnaroundDays, Instant createdAt,
        Instant paidAt, LocalDate expectedDeliveryDate, Instant completedAt, String supportNotes,
        String customerEmail, String customerName) {}

    public record UpdateStatusRequest(@NotBlank String status, @Size(max = 1000) String supportNotes) {}
}
