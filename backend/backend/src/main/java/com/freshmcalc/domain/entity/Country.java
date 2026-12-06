package com.freshmcalc.domain.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import java.math.BigDecimal;

/**
 * Reference country.
 */
@Entity
@Table(
    name = "countries",
    uniqueConstraints = @UniqueConstraint(name = "uk_countries_code", columnNames = "code")
)
public class Country extends BaseEntity {

    @Column(name = "name", nullable = false, length = 100)
    private String name;

    @Column(name = "code", nullable = false, length = 3)
    private String code; // ISO 3166-1 alpha-3

    @Column(name = "currency_code", length = 3)
    private String currencyCode;

    /** VAT / GST charged on imported produce in this market, in percent (5 = 5%). */
    @Column(name = "vat_rate_percent", precision = 6, scale = 3)
    private BigDecimal vatRatePercent;

    /** Default selling-side commission the calculator proposes, in percent. */
    @Column(name = "default_commission_percent", precision = 6, scale = 3)
    private BigDecimal defaultCommissionPercent;

    /** Whether this country is offered as a destination market in the calculator. */
    @Column(name = "destination_enabled", nullable = false)
    private Boolean destinationEnabled = false;

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public String getCode() { return code; }
    public void setCode(String code) { this.code = code; }

    public String getCurrencyCode() { return currencyCode; }
    public void setCurrencyCode(String currencyCode) { this.currencyCode = currencyCode; }

    public BigDecimal getVatRatePercent() { return vatRatePercent; }
    public void setVatRatePercent(BigDecimal vatRatePercent) { this.vatRatePercent = vatRatePercent; }

    public BigDecimal getDefaultCommissionPercent() { return defaultCommissionPercent; }
    public void setDefaultCommissionPercent(BigDecimal defaultCommissionPercent) { this.defaultCommissionPercent = defaultCommissionPercent; }

    public Boolean getDestinationEnabled() { return destinationEnabled; }
    public void setDestinationEnabled(Boolean destinationEnabled) { this.destinationEnabled = destinationEnabled; }
}
