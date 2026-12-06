package com.freshmcalc.domain.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;

/**
 * A customer's request for a document. The service and plan names, the price and the
 * submitted answers are stored as a snapshot, so later admin edits never change an old order.
 */
@Entity
@Table(name = "doc_orders")
public class DocOrder extends BaseEntity {

    @Column(name = "order_no", nullable = false, length = 30, unique = true)
    private String orderNo;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "service_id", nullable = false)
    private DocService service;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "plan_id")
    private DocServicePlan plan;

    @Column(name = "service_name", nullable = false, length = 150)
    private String serviceName;

    @Column(name = "plan_name", length = 120)
    private String planName;

    @Column(name = "amount", nullable = false, precision = 12, scale = 2)
    private BigDecimal amount;

    @Column(name = "currency", nullable = false, length = 10)
    private String currency = "INR";

    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false, length = 20)
    private DocOrderStatus status = DocOrderStatus.PENDING_PAYMENT;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "payment_id")
    private Payment payment;

    @Column(name = "contact_name", nullable = false, length = 150)
    private String contactName;

    @Column(name = "contact_email", nullable = false, length = 190)
    private String contactEmail;

    @Column(name = "contact_phone", nullable = false, length = 30)
    private String contactPhone;

    /** JSON array of {key, label, value}. */
    @Column(name = "form_data", columnDefinition = "TEXT")
    private String formData;

    @Column(name = "turnaround_days", nullable = false)
    private Integer turnaroundDays = 4;

    @Column(name = "paid_at")
    private Instant paidAt;

    @Column(name = "expected_delivery_date")
    private LocalDate expectedDeliveryDate;

    @Column(name = "completed_at")
    private Instant completedAt;

    @Column(name = "support_notes", length = 1000)
    private String supportNotes;

    public String getOrderNo() { return orderNo; }
    public void setOrderNo(String orderNo) { this.orderNo = orderNo; }
    public User getUser() { return user; }
    public void setUser(User user) { this.user = user; }
    public DocService getService() { return service; }
    public void setService(DocService service) { this.service = service; }
    public DocServicePlan getPlan() { return plan; }
    public void setPlan(DocServicePlan plan) { this.plan = plan; }
    public String getServiceName() { return serviceName; }
    public void setServiceName(String serviceName) { this.serviceName = serviceName; }
    public String getPlanName() { return planName; }
    public void setPlanName(String planName) { this.planName = planName; }
    public BigDecimal getAmount() { return amount; }
    public void setAmount(BigDecimal amount) { this.amount = amount; }
    public String getCurrency() { return currency; }
    public void setCurrency(String currency) { this.currency = currency; }
    public DocOrderStatus getStatus() { return status; }
    public void setStatus(DocOrderStatus status) { this.status = status; }
    public Payment getPayment() { return payment; }
    public void setPayment(Payment payment) { this.payment = payment; }
    public String getContactName() { return contactName; }
    public void setContactName(String contactName) { this.contactName = contactName; }
    public String getContactEmail() { return contactEmail; }
    public void setContactEmail(String contactEmail) { this.contactEmail = contactEmail; }
    public String getContactPhone() { return contactPhone; }
    public void setContactPhone(String contactPhone) { this.contactPhone = contactPhone; }
    public String getFormData() { return formData; }
    public void setFormData(String formData) { this.formData = formData; }
    public Integer getTurnaroundDays() { return turnaroundDays; }
    public void setTurnaroundDays(Integer turnaroundDays) { this.turnaroundDays = turnaroundDays; }
    public Instant getPaidAt() { return paidAt; }
    public void setPaidAt(Instant paidAt) { this.paidAt = paidAt; }
    public LocalDate getExpectedDeliveryDate() { return expectedDeliveryDate; }
    public void setExpectedDeliveryDate(LocalDate expectedDeliveryDate) { this.expectedDeliveryDate = expectedDeliveryDate; }
    public Instant getCompletedAt() { return completedAt; }
    public void setCompletedAt(Instant completedAt) { this.completedAt = completedAt; }
    public String getSupportNotes() { return supportNotes; }
    public void setSupportNotes(String supportNotes) { this.supportNotes = supportNotes; }
}
