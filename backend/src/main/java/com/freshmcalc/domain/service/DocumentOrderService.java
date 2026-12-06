package com.freshmcalc.domain.service;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.freshmcalc.domain.entity.DocOrder;
import com.freshmcalc.domain.entity.DocOrderStatus;
import com.freshmcalc.domain.entity.DocService;
import com.freshmcalc.domain.entity.DocServiceField;
import com.freshmcalc.domain.entity.DocServicePlan;
import com.freshmcalc.domain.entity.Payment;
import com.freshmcalc.domain.entity.PaymentStatus;
import com.freshmcalc.domain.entity.User;
import com.freshmcalc.domain.repository.DocOrderRepository;
import com.freshmcalc.domain.repository.DocServiceFieldRepository;
import com.freshmcalc.domain.repository.DocServicePlanRepository;
import com.freshmcalc.domain.repository.PaymentRepository;
import com.freshmcalc.domain.repository.UserRepository;
import com.freshmcalc.dto.DocumentDto;
import com.freshmcalc.dto.PaymentDto;
import com.freshmcalc.exception.BadRequestException;
import com.freshmcalc.exception.ResourceNotFoundException;
import com.razorpay.Order;
import com.razorpay.RazorpayClient;
import com.razorpay.RazorpayException;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.security.SecureRandom;
import java.time.DayOfWeek;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.time.format.DateTimeParseException;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.regex.Pattern;
import org.json.JSONObject;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.util.HtmlUtils;

/**
 * Customer orders for export documents.
 *
 * Security model (same as subscriptions): the price comes from the plan in the database, never from
 * the browser; the order is marked PAID only after the Razorpay signature (or webhook) is confirmed
 * by PaymentService, which calls {@link #onPaid(Payment)}.
 */
@Service
@Transactional
public class DocumentOrderService {

    private static final Logger log = LoggerFactory.getLogger(DocumentOrderService.class);
    private static final ZoneId IST = ZoneId.of("Asia/Kolkata");
    private static final Pattern EMAIL = Pattern.compile("^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$");
    private static final Pattern PHONE = Pattern.compile("^[+0-9][0-9 ()-]{6,19}$");
    private static final String ORDER_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    private static final Set<DocOrderStatus> ADMIN_TARGETS =
        Set.of(DocOrderStatus.IN_PROGRESS, DocOrderStatus.COMPLETED, DocOrderStatus.CANCELLED);

    /** Payment.description prefix that links a payment to an order. */
    public static final String PAYMENT_PREFIX = "DOC:";

    private final DocOrderRepository orderRepository;
    private final DocServicePlanRepository planRepository;
    private final DocServiceFieldRepository fieldRepository;
    private final DocumentCatalogService catalogService;
    private final UserRepository userRepository;
    private final PaymentRepository paymentRepository;
    private final RazorpayClient razorpayClient;
    private final MailService mailService;
    private final ObjectMapper objectMapper;
    private final String keyId;
    private final String keySecret;
    private final String supportEmail;
    private final SecureRandom random = new SecureRandom();

    public DocumentOrderService(DocOrderRepository orderRepository,
                                DocServicePlanRepository planRepository,
                                DocServiceFieldRepository fieldRepository,
                                DocumentCatalogService catalogService,
                                UserRepository userRepository,
                                PaymentRepository paymentRepository,
                                RazorpayClient razorpayClient,
                                MailService mailService,
                                ObjectMapper objectMapper,
                                @Value("${razorpay.key-id:}") String keyId,
                                @Value("${razorpay.key-secret:}") String keySecret,
                                @Value("${app.support.email:support@expotrade.live}") String supportEmail) {
        this.orderRepository = orderRepository;
        this.planRepository = planRepository;
        this.fieldRepository = fieldRepository;
        this.catalogService = catalogService;
        this.userRepository = userRepository;
        this.paymentRepository = paymentRepository;
        this.razorpayClient = razorpayClient;
        this.mailService = mailService;
        this.objectMapper = objectMapper;
        this.keyId = keyId;
        this.keySecret = keySecret;
        this.supportEmail = supportEmail;
    }

    /* ------------------------------------------------------------- customers */

    /** Validate the form against the admin's field list and save a PENDING_PAYMENT order. */
    public DocumentDto.OrderResponse create(Long userId, DocumentDto.CreateOrderRequest req) {
        User user = userRepository.findById(userId)
            .orElseThrow(() -> new ResourceNotFoundException("User not found: " + userId));
        DocService service = catalogService.find(req.serviceId());
        if (!Boolean.TRUE.equals(service.getActive())) {
            throw new BadRequestException("This document is not available right now.");
        }

        List<DocServicePlan> plans = planRepository.findByServiceIdAndActiveTrueOrderBySortOrderAscPriceAsc(service.getId());
        if (plans.isEmpty()) {
            throw new BadRequestException("This document has no plan available right now.");
        }
        DocServicePlan plan;
        if (req.planId() == null) {
            if (plans.size() > 1) throw new BadRequestException("Choose a plan.");
            plan = plans.get(0);
        } else {
            plan = plans.stream().filter(p -> p.getId().equals(req.planId())).findFirst()
                .orElseThrow(() -> new BadRequestException("That plan is not available for this document."));
        }

        String email = req.contactEmail().trim();
        String phone = req.contactPhone().trim();
        if (!EMAIL.matcher(email).matches()) throw new BadRequestException("Enter a valid email address.");
        if (!PHONE.matcher(phone).matches()) throw new BadRequestException("Enter a valid mobile number.");

        List<DocumentDto.Answer> answers = validateAnswers(
            fieldRepository.findByServiceIdAndActiveTrueOrderBySortOrderAscIdAsc(service.getId()), req.answers());

        DocOrder order = new DocOrder();
        order.setOrderNo(newOrderNo());
        order.setUser(user);
        order.setService(service);
        order.setPlan(plan);
        order.setServiceName(service.getName());
        order.setPlanName(plan.getName());
        order.setAmount(plan.getPrice());
        order.setCurrency("INR");
        order.setStatus(DocOrderStatus.PENDING_PAYMENT);
        order.setContactName(req.contactName().trim());
        order.setContactEmail(email);
        order.setContactPhone(phone);
        order.setFormData(toJson(answers));
        order.setTurnaroundDays(plan.getTurnaroundDays() != null ? plan.getTurnaroundDays() : service.getTurnaroundDays());
        return toResponse(orderRepository.save(order), false);
    }

    /** Create a Razorpay order for an unpaid order. Can be called again to retry a failed payment. */
    public PaymentDto.OrderResponse startPayment(Long userId, Long orderId) {
        DocOrder order = owned(userId, orderId);
        if (order.getStatus() != DocOrderStatus.PENDING_PAYMENT) {
            throw new BadRequestException("This order is already " + order.getStatus().name().toLowerCase().replace('_', ' ') + ".");
        }
        if (isBlank(keyId) || isBlank(keySecret) || keyId.startsWith("rzp_test_unconfigured")) {
            throw new BadRequestException(
                "Online payments are not configured yet. Add RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET on the server.");
        }
        BigDecimal price = order.getAmount();
        if (price == null || price.compareTo(BigDecimal.ZERO) <= 0) {
            throw new BadRequestException("This order has no valid price.");
        }
        long amountPaise = price.multiply(new BigDecimal("100")).setScale(0, RoundingMode.HALF_UP).longValueExact();

        java.util.Map<String, Object> notes = new java.util.LinkedHashMap<>();
        notes.put("docOrderId", order.getId());
        notes.put("orderNo", order.getOrderNo());

        String razorpayOrderId;
        try {
            razorpayOrderId = com.freshmcalc.config.RazorpayApi.createOrder(
                keyId, keySecret, amountPaise, order.getOrderNo(), notes);
        } catch (com.freshmcalc.config.RazorpayApi.RazorpayApiException e) {
            log.error("Razorpay order creation failed for document order {}: {}", order.getOrderNo(), e.getMessage());
            if (e.isAuthFailure()) {
                throw new BadRequestException("The payment gateway keys are not valid. Check RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET on the server.");
            }
            throw new BadRequestException("Could not start the payment. Please try again.");
        }

        Payment payment = new Payment();
        payment.setUser(order.getUser());
        payment.setRazorpayOrderId(razorpayOrderId);
        payment.setAmount(price);
        payment.setCurrency("INR");
        payment.setStatus(PaymentStatus.PENDING);
        payment.setDescription(PAYMENT_PREFIX + order.getId());
        paymentRepository.save(payment);

        order.setPayment(payment);
        orderRepository.save(order);
        return new PaymentDto.OrderResponse(razorpayOrderId, String.valueOf(amountPaise), "INR", keyId, null);
    }

    @Transactional(readOnly = true)
    public List<DocumentDto.OrderResponse> listMine(Long userId) {
        return orderRepository.findByUserIdOrderByCreatedAtDesc(userId).stream().map(o -> toResponse(o, false)).toList();
    }

    @Transactional(readOnly = true)
    public DocumentDto.OrderResponse getMine(Long userId, Long orderId) {
        return toResponse(owned(userId, orderId), false);
    }

    public DocumentDto.OrderResponse cancelMine(Long userId, Long orderId) {
        DocOrder order = owned(userId, orderId);
        if (order.getStatus() != DocOrderStatus.PENDING_PAYMENT) {
            throw new BadRequestException("Only an unpaid order can be cancelled. Contact support for a paid order.");
        }
        order.setStatus(DocOrderStatus.CANCELLED);
        return toResponse(orderRepository.save(order), false);
    }

    /* ----------------------------------------------------------------- admin */

    @Transactional(readOnly = true)
    public List<DocumentDto.OrderResponse> listAll(String status) {
        List<DocOrder> orders;
        if (status == null || status.isBlank() || "ALL".equalsIgnoreCase(status)) {
            orders = orderRepository.findAllByOrderByCreatedAtDesc();
        } else {
            orders = orderRepository.findByStatusOrderByCreatedAtDesc(parseStatus(status));
        }
        return orders.stream().map(o -> toResponse(o, true)).toList();
    }

    @Transactional(readOnly = true)
    public DocumentDto.OrderResponse getAdmin(Long id) {
        return toResponse(find(id), true);
    }

    /** Support moves a paid order through IN_PROGRESS to COMPLETED, and can cancel it. */
    public DocumentDto.OrderResponse updateStatus(Long id, DocumentDto.UpdateStatusRequest req) {
        DocOrder order = find(id);
        DocOrderStatus target = parseStatus(req.status());
        if (!ADMIN_TARGETS.contains(target)) {
            throw new BadRequestException("Status can be set to IN_PROGRESS, COMPLETED or CANCELLED.");
        }
        if (order.getStatus() == DocOrderStatus.CANCELLED) {
            throw new BadRequestException("A cancelled order cannot be reopened.");
        }
        if (order.getStatus() == DocOrderStatus.PENDING_PAYMENT || order.getStatus() == DocOrderStatus.REFUNDED) {
            if (target != DocOrderStatus.CANCELLED || order.getStatus() == DocOrderStatus.REFUNDED) {
                throw new BadRequestException("A " + order.getStatus().name().toLowerCase().replace('_', ' ')
                    + " order cannot be moved to " + target.name().toLowerCase().replace('_', ' ') + ".");
            }
        }
        DocOrderStatus previous = order.getStatus();
        order.setStatus(target);
        if (req.supportNotes() != null) {
            order.setSupportNotes(req.supportNotes().isBlank() ? null : req.supportNotes().trim());
        }
        if (target == DocOrderStatus.COMPLETED && previous != DocOrderStatus.COMPLETED) {
            order.setCompletedAt(Instant.now());
        }
        orderRepository.save(order);

        if (target != previous && (target == DocOrderStatus.IN_PROGRESS || target == DocOrderStatus.COMPLETED)) {
            notifyCustomerStatus(order);
        }
        return toResponse(order, true);
    }

    /* ----------------------------------------------- payment callbacks (PaymentService) */

    /** The payment for an order was confirmed. Idempotent. */
    public void onPaid(Payment payment) {
        DocOrder order = orderForPayment(payment);
        if (order == null) return;
        if (order.getStatus() != DocOrderStatus.PENDING_PAYMENT) {
            return; // already processed (verify call and webhook both arrive)
        }
        Instant now = Instant.now();
        order.setStatus(DocOrderStatus.PAID);
        order.setPayment(payment);
        order.setPaidAt(payment.getPaidAt() != null ? payment.getPaidAt() : now);
        order.setExpectedDeliveryDate(addWorkingDays(LocalDate.now(IST), order.getTurnaroundDays()));
        orderRepository.save(order);
        log.info("Document order {} paid", order.getOrderNo());
        notifySupportNewOrder(order);
        notifyCustomerReceived(order);
    }

    /** A refund was issued in Razorpay. */
    public void onRefunded(Payment payment) {
        DocOrder order = orderForPayment(payment);
        if (order == null) return;
        order.setStatus(DocOrderStatus.REFUNDED);
        orderRepository.save(order);
        log.info("Document order {} refunded", order.getOrderNo());
    }

    public static boolean isDocumentPayment(Payment payment) {
        return payment != null && payment.getDescription() != null && payment.getDescription().startsWith(PAYMENT_PREFIX);
    }

    /* --------------------------------------------------------------- helpers */

    private DocOrder orderForPayment(Payment payment) {
        if (!isDocumentPayment(payment)) return null;
        try {
            Long orderId = Long.parseLong(payment.getDescription().substring(PAYMENT_PREFIX.length()));
            return orderRepository.findById(orderId).orElse(null);
        } catch (NumberFormatException e) {
            return null;
        }
    }

    private DocOrder owned(Long userId, Long orderId) {
        if (userId == null) throw new BadRequestException("Authentication required.");
        DocOrder order = find(orderId);
        if (order.getUser() == null || !userId.equals(order.getUser().getId())) {
            // Same message as "missing" so order ids cannot be probed.
            throw new ResourceNotFoundException("Order not found: " + orderId);
        }
        return order;
    }

    private DocOrder find(Long id) {
        return orderRepository.findById(id).orElseThrow(() -> new ResourceNotFoundException("Order not found: " + id));
    }

    private DocOrderStatus parseStatus(String status) {
        try {
            return DocOrderStatus.valueOf(status.trim().toUpperCase());
        } catch (IllegalArgumentException e) {
            throw new BadRequestException("Unknown status: " + status);
        }
    }

    private List<DocumentDto.Answer> validateAnswers(List<DocServiceField> fields, Map<String, String> raw) {
        Map<String, String> given = raw == null ? Map.of() : raw;
        List<DocumentDto.Answer> out = new ArrayList<>();
        for (DocServiceField f : fields) {
            String value = given.get(f.getFieldKey());
            value = value == null ? "" : value.trim();
            if (value.isEmpty()) {
                if (Boolean.TRUE.equals(f.getRequired())) throw new BadRequestException(f.getLabel() + " is required.");
                continue;
            }
            if (value.length() > 2000) throw new BadRequestException(f.getLabel() + " is too long.");
            switch (f.getFieldType()) {
                case "NUMBER" -> {
                    if (!value.matches("^-?[0-9]+([.][0-9]+)?$")) throw new BadRequestException(f.getLabel() + " must be a number.");
                }
                case "EMAIL" -> {
                    if (!EMAIL.matcher(value).matches()) throw new BadRequestException(f.getLabel() + " must be a valid email.");
                }
                case "PHONE" -> {
                    if (!PHONE.matcher(value).matches()) throw new BadRequestException(f.getLabel() + " must be a valid phone number.");
                }
                case "DATE" -> {
                    try {
                        LocalDate.parse(value, DateTimeFormatter.ISO_LOCAL_DATE);
                    } catch (DateTimeParseException e) {
                        throw new BadRequestException(f.getLabel() + " must be a valid date.");
                    }
                }
                case "SELECT" -> {
                    List<String> options = f.getOptions() == null ? List.of()
                        : Arrays.stream(f.getOptions().split("\\R")).map(String::trim).toList();
                    if (!options.contains(value)) throw new BadRequestException("Choose a valid option for " + f.getLabel() + ".");
                }
                case "FILE" -> {
                    // Uploaded earlier through /doc-files; the answer is "file:<id>|<name>".
                    if (!value.matches("^file:[0-9]+\\|.{1,150}$")) throw new BadRequestException("Upload a file for " + f.getLabel() + ".");
                }
                default -> { /* TEXT, TEXTAREA: length checked above */ }
            }
            out.add(new DocumentDto.Answer(f.getFieldKey(), f.getLabel(), value));
        }
        return out;
    }

    private String newOrderNo() {
        for (int attempt = 0; attempt < 10; attempt++) {
            StringBuilder sb = new StringBuilder("FD-")
                .append(LocalDate.now(IST).format(DateTimeFormatter.ofPattern("yyMMdd"))).append('-');
            for (int i = 0; i < 5; i++) sb.append(ORDER_ALPHABET.charAt(random.nextInt(ORDER_ALPHABET.length())));
            String no = sb.toString();
            if (!orderRepository.existsByOrderNo(no)) return no;
        }
        throw new BadRequestException("Could not create the order. Please try again.");
    }

    static LocalDate addWorkingDays(LocalDate from, int days) {
        LocalDate date = from;
        int added = 0;
        while (added < days) {
            date = date.plusDays(1);
            if (date.getDayOfWeek() != DayOfWeek.SATURDAY && date.getDayOfWeek() != DayOfWeek.SUNDAY) added++;
        }
        return date;
    }

    private String toJson(List<DocumentDto.Answer> answers) {
        try {
            return objectMapper.writeValueAsString(answers);
        } catch (JsonProcessingException e) {
            throw new BadRequestException("Could not save the form. Please try again.");
        }
    }

    private List<DocumentDto.Answer> fromJson(String json) {
        if (json == null || json.isBlank()) return List.of();
        try {
            return objectMapper.readValue(json, new TypeReference<List<DocumentDto.Answer>>() {});
        } catch (JsonProcessingException e) {
            log.warn("Unreadable form data on a document order: {}", e.getMessage());
            return List.of();
        }
    }

    private DocumentDto.OrderResponse toResponse(DocOrder o, boolean admin) {
        User u = admin ? o.getUser() : null;
        String customerName = u == null ? null : ((u.getFirstName() == null ? "" : u.getFirstName()) + " "
            + (u.getLastName() == null ? "" : u.getLastName())).trim();
        return new DocumentDto.OrderResponse(
            o.getId(), o.getOrderNo(), o.getService().getId(), o.getServiceName(),
            o.getPlan() == null ? null : o.getPlan().getId(), o.getPlanName(),
            o.getAmount(), o.getCurrency(), o.getStatus().name(), o.getContactName(), o.getContactEmail(),
            o.getContactPhone(), fromJson(o.getFormData()), o.getTurnaroundDays(), o.getCreatedAt(), o.getPaidAt(),
            o.getExpectedDeliveryDate(), o.getCompletedAt(), o.getSupportNotes(),
            u == null ? null : u.getEmail(), customerName);
    }

    /* ----------------------------------------------------------------- email */

    private void notifySupportNewOrder(DocOrder o) {
        StringBuilder rows = new StringBuilder();
        for (DocumentDto.Answer a : fromJson(o.getFormData())) {
            rows.append("<tr><td style=\"padding:4px 12px 4px 0;color:#5b6b62\">").append(esc(a.label()))
                .append("</td><td style=\"padding:4px 0\"><b>").append(esc(a.value())).append("</b></td></tr>");
        }
        String body = """
            <div style="font-family:system-ui,-apple-system,'Segoe UI',sans-serif;max-width:560px;color:#132a1f">
              <h2 style="margin:0 0 8px;color:#17432f">New paid document order %s</h2>
              <p style="margin:0 0 12px;line-height:1.6"><b>%s</b> - %s<br>Amount paid: INR %s<br>
                 Deliver by: %s (%d working days)</p>
              <p style="margin:0 0 12px;line-height:1.6">Customer: %s<br>%s<br>%s</p>
              <table style="border-collapse:collapse;font-size:14px">%s</table>
              <p style="margin:16px 0 0;font-size:13px;color:#5b6b62">Open Admin &gt; Document Orders to update the status.</p>
            </div>
            """.formatted(esc(o.getOrderNo()), esc(o.getServiceName()), esc(nullToDash(o.getPlanName())),
                o.getAmount().toPlainString(), o.getExpectedDeliveryDate(), o.getTurnaroundDays(),
                esc(o.getContactName()), esc(o.getContactEmail()), esc(o.getContactPhone()), rows);
        boolean sent = mailService.send(supportEmail, "New document order " + o.getOrderNo() + " - " + o.getServiceName(), body);
        if (!sent) {
            log.warn("Support email for order {} was not sent (SMTP not configured). The order is in Admin > Document Orders.", o.getOrderNo());
        }
    }

    private void notifyCustomerReceived(DocOrder o) {
        String body = """
            <div style="font-family:system-ui,-apple-system,'Segoe UI',sans-serif;max-width:520px;padding:8px;color:#132a1f">
              <h2 style="margin:0 0 8px;color:#17432f">We received your order %s</h2>
              <p style="line-height:1.6">Thank you, %s. Your payment for <b>%s</b> is confirmed and our support team has your details.
              We will register the document and email it to you by <b>%s</b> (%d working days).</p>
              <p style="line-height:1.6;font-size:13px;color:#5b6b62">If we need any extra papers we will write to this email address.
              You can follow the status in ExpoTrade Live under Export Documents &gt; My orders.</p>
            </div>
            """.formatted(esc(o.getOrderNo()), esc(o.getContactName()), esc(o.getServiceName()),
                o.getExpectedDeliveryDate(), o.getTurnaroundDays());
        mailService.send(o.getContactEmail(), "Order " + o.getOrderNo() + " received - " + o.getServiceName(), body);
    }

    private void notifyCustomerStatus(DocOrder o) {
        boolean done = o.getStatus() == DocOrderStatus.COMPLETED;
        String note = isBlank(o.getSupportNotes()) ? "" : "<p style=\"line-height:1.6\">Note from support: " + esc(o.getSupportNotes()) + "</p>";
        String body = """
            <div style="font-family:system-ui,-apple-system,'Segoe UI',sans-serif;max-width:520px;padding:8px;color:#132a1f">
              <h2 style="margin:0 0 8px;color:#17432f">%s</h2>
              <p style="line-height:1.6">Order %s - <b>%s</b>.</p>%s
            </div>
            """.formatted(done ? "Your document is ready" : "We started working on your document",
                esc(o.getOrderNo()), esc(o.getServiceName()), note);
        mailService.send(o.getContactEmail(),
            (done ? "Completed: " : "In progress: ") + o.getServiceName() + " (" + o.getOrderNo() + ")", body);
    }

    private static String esc(String value) {
        return HtmlUtils.htmlEscape(value == null ? "" : value);
    }

    private static String nullToDash(String v) {
        return v == null || v.isBlank() ? "-" : v;
    }

    private static boolean isBlank(String v) {
        return v == null || v.isBlank();
    }
}
