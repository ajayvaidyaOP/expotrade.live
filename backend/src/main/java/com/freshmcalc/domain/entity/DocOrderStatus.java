package com.freshmcalc.domain.entity;

/** Lifecycle of an export-documentation order. */
public enum DocOrderStatus {
    PENDING_PAYMENT,
    PAID,
    IN_PROGRESS,
    COMPLETED,
    CANCELLED,
    REFUNDED
}
