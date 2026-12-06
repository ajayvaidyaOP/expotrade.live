package com.freshmcalc.domain.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.time.Instant;

/**
 * A scheduled sailing maintained by the admin (vessel, voyage, route, dates and
 * freight). Users pick one in the calculator to pre-fill route and freight.
 */
@Entity
@Table(name = "vessels")
public class Vessel extends BaseEntity {

    @Column(name = "vessel_name", nullable = false, length = 150)
    private String vesselName;

    @Column(name = "voyage_number", length = 50)
    private String voyageNumber;

    @Column(name = "shipping_line", length = 150)
    private String shippingLine;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "origin_port_id", nullable = false)
    private Port originPort;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "destination_port_id", nullable = false)
    private Port destinationPort;

    @Column(name = "container_type", length = 30)
    private String containerType;

    @Column(name = "cutoff_at")
    private Instant cutoffAt;

    @Column(name = "etd", nullable = false)
    private Instant etd;

    @Column(name = "eta")
    private Instant eta;

    @Column(name = "transit_days")
    private Integer transitDays;

    @Column(name = "freight_amount", precision = 19, scale = 4)
    private BigDecimal freightAmount;

    @Column(name = "freight_currency", length = 3)
    private String freightCurrency;

    @Column(name = "notes", length = 500)
    private String notes;

    @Column(name = "active", nullable = false)
    private Boolean active = true;

    public String getVesselName() { return vesselName; }
    public void setVesselName(String vesselName) { this.vesselName = vesselName; }
    public String getVoyageNumber() { return voyageNumber; }
    public void setVoyageNumber(String voyageNumber) { this.voyageNumber = voyageNumber; }
    public String getShippingLine() { return shippingLine; }
    public void setShippingLine(String shippingLine) { this.shippingLine = shippingLine; }
    public Port getOriginPort() { return originPort; }
    public void setOriginPort(Port originPort) { this.originPort = originPort; }
    public Port getDestinationPort() { return destinationPort; }
    public void setDestinationPort(Port destinationPort) { this.destinationPort = destinationPort; }
    public String getContainerType() { return containerType; }
    public void setContainerType(String containerType) { this.containerType = containerType; }
    public Instant getCutoffAt() { return cutoffAt; }
    public void setCutoffAt(Instant cutoffAt) { this.cutoffAt = cutoffAt; }
    public Instant getEtd() { return etd; }
    public void setEtd(Instant etd) { this.etd = etd; }
    public Instant getEta() { return eta; }
    public void setEta(Instant eta) { this.eta = eta; }
    public Integer getTransitDays() { return transitDays; }
    public void setTransitDays(Integer transitDays) { this.transitDays = transitDays; }
    public BigDecimal getFreightAmount() { return freightAmount; }
    public void setFreightAmount(BigDecimal freightAmount) { this.freightAmount = freightAmount; }
    public String getFreightCurrency() { return freightCurrency; }
    public void setFreightCurrency(String freightCurrency) { this.freightCurrency = freightCurrency; }
    public String getNotes() { return notes; }
    public void setNotes(String notes) { this.notes = notes; }
    public Boolean getActive() { return active; }
    public void setActive(Boolean active) { this.active = active; }
}
