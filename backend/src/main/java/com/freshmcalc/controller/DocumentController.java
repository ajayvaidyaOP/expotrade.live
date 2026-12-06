package com.freshmcalc.controller;

import com.freshmcalc.config.security.CustomerUserDetails;
import com.freshmcalc.domain.entity.DocFile;
import com.freshmcalc.domain.service.DocumentCatalogService;
import com.freshmcalc.domain.service.DocumentFileService;
import com.freshmcalc.domain.service.DocumentOrderService;
import com.freshmcalc.dto.DocumentDto;
import com.freshmcalc.dto.PaymentDto;
import com.freshmcalc.exception.BadRequestException;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

/**
 * Export documentation services.
 *  - Signed-in customers: browse documents, place and pay for orders, see their own orders.
 *  - Admin: manage documents, plans (prices), form fields and the fulfilment queue.
 */
@RestController
@RequestMapping("/api/v1")
public class DocumentController {

    private final DocumentCatalogService catalogService;
    private final DocumentOrderService orderService;

    private final DocumentFileService fileService;

    public DocumentController(DocumentCatalogService catalogService, DocumentOrderService orderService,
                              DocumentFileService fileService) {
        this.catalogService = catalogService;
        this.orderService = orderService;
        this.fileService = fileService;
    }

    /** A customer uploads a PAN scan, photo, certificate... Returns the answer value to submit with the order. */
    @PostMapping(value = "/doc-files", consumes = org.springframework.http.MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<java.util.Map<String, Object>> upload(@AuthenticationPrincipal CustomerUserDetails principal,
                                                                @RequestParam("file") org.springframework.web.multipart.MultipartFile file) {
        DocFile saved = fileService.store(userId(principal), file);
        return ResponseEntity.ok(java.util.Map.of("id", saved.getId(), "name", saved.getFileName(), "size", saved.getSizeBytes(),
            "value", "file:" + saved.getId() + "|" + saved.getFileName()));
    }

    /** Support downloads what a customer uploaded. */
    @GetMapping("/admin/doc-files/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<byte[]> download(@PathVariable("id") Long id) {
        DocFile f = fileService.get(id);
        return ResponseEntity.ok()
            .header("Content-Disposition", "attachment; filename=\"" + f.getFileName().replace("\"", "") + "\"")
            .header("Content-Type", f.getContentType())
            .body(f.getData());
    }

    /* -------------------------------------------------------------- customers */

    @GetMapping("/doc-services")
    public ResponseEntity<List<DocumentDto.ServiceSummary>> list() {
        return ResponseEntity.ok(catalogService.listForCustomers());
    }

    @GetMapping("/doc-services/{id}")
    public ResponseEntity<DocumentDto.ServiceDetail> detail(@PathVariable("id") Long id) {
        return ResponseEntity.ok(catalogService.detailForCustomer(id));
    }

    @PostMapping("/doc-orders")
    public ResponseEntity<DocumentDto.OrderResponse> create(@AuthenticationPrincipal CustomerUserDetails principal,
                                                            @Valid @RequestBody DocumentDto.CreateOrderRequest req) {
        fileService.requireOwnedAnswers(userId(principal), req.answers());
        return ResponseEntity.ok(orderService.create(userId(principal), req));
    }

    /** Creates the Razorpay order; the browser then opens checkout and calls /payments/verify. */
    @PostMapping("/doc-orders/{id}/pay")
    public ResponseEntity<PaymentDto.OrderResponse> pay(@AuthenticationPrincipal CustomerUserDetails principal,
                                                        @PathVariable("id") Long id) {
        return ResponseEntity.ok(orderService.startPayment(userId(principal), id));
    }

    @GetMapping("/doc-orders")
    public ResponseEntity<List<DocumentDto.OrderResponse>> mine(@AuthenticationPrincipal CustomerUserDetails principal) {
        return ResponseEntity.ok(orderService.listMine(userId(principal)));
    }

    @GetMapping("/doc-orders/{id}")
    public ResponseEntity<DocumentDto.OrderResponse> mineById(@AuthenticationPrincipal CustomerUserDetails principal,
                                                              @PathVariable("id") Long id) {
        return ResponseEntity.ok(orderService.getMine(userId(principal), id));
    }

    @PostMapping("/doc-orders/{id}/cancel")
    public ResponseEntity<DocumentDto.OrderResponse> cancel(@AuthenticationPrincipal CustomerUserDetails principal,
                                                            @PathVariable("id") Long id) {
        return ResponseEntity.ok(orderService.cancelMine(userId(principal), id));
    }

    /* ------------------------------------------------------------------ admin */

    @GetMapping("/admin/doc-services")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<List<DocumentDto.ServiceSummary>> adminList() {
        return ResponseEntity.ok(catalogService.listForAdmin());
    }

    @GetMapping("/admin/doc-services/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<DocumentDto.ServiceDetail> adminDetail(@PathVariable("id") Long id) {
        return ResponseEntity.ok(catalogService.detailForAdmin(id));
    }

    @PostMapping("/admin/doc-services")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<DocumentDto.ServiceDetail> createService(@Valid @RequestBody DocumentDto.ServiceRequest req) {
        return ResponseEntity.ok(catalogService.createService(req));
    }

    @PutMapping("/admin/doc-services/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<DocumentDto.ServiceDetail> updateService(@PathVariable("id") Long id,
                                                                   @Valid @RequestBody DocumentDto.ServiceRequest req) {
        return ResponseEntity.ok(catalogService.updateService(id, req));
    }

    @PostMapping("/admin/doc-services/{id}/plans")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<DocumentDto.PlanResponse> createPlan(@PathVariable("id") Long id,
                                                               @Valid @RequestBody DocumentDto.PlanRequest req) {
        return ResponseEntity.ok(catalogService.createPlan(id, req));
    }

    @PutMapping("/admin/doc-plans/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<DocumentDto.PlanResponse> updatePlan(@PathVariable("id") Long id,
                                                               @Valid @RequestBody DocumentDto.PlanRequest req) {
        return ResponseEntity.ok(catalogService.updatePlan(id, req));
    }

    @DeleteMapping("/admin/doc-plans/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Void> deletePlan(@PathVariable("id") Long id) {
        catalogService.deletePlan(id);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/admin/doc-services/{id}/fields")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<DocumentDto.FieldResponse> createField(@PathVariable("id") Long id,
                                                                 @Valid @RequestBody DocumentDto.FieldRequest req) {
        return ResponseEntity.ok(catalogService.createField(id, req));
    }

    @PutMapping("/admin/doc-fields/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<DocumentDto.FieldResponse> updateField(@PathVariable("id") Long id,
                                                                 @Valid @RequestBody DocumentDto.FieldRequest req) {
        return ResponseEntity.ok(catalogService.updateField(id, req));
    }

    @DeleteMapping("/admin/doc-fields/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Void> deleteField(@PathVariable("id") Long id) {
        catalogService.deleteField(id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/admin/doc-orders")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<List<DocumentDto.OrderResponse>> adminOrders(@RequestParam(name = "status", required = false) String status) {
        return ResponseEntity.ok(orderService.listAll(status));
    }

    @GetMapping("/admin/doc-orders/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<DocumentDto.OrderResponse> adminOrder(@PathVariable("id") Long id) {
        return ResponseEntity.ok(orderService.getAdmin(id));
    }

    @PatchMapping("/admin/doc-orders/{id}/status")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<DocumentDto.OrderResponse> updateStatus(@PathVariable("id") Long id,
                                                                  @Valid @RequestBody DocumentDto.UpdateStatusRequest req) {
        return ResponseEntity.ok(orderService.updateStatus(id, req));
    }

    private Long userId(CustomerUserDetails principal) {
        if (principal == null) throw new BadRequestException("Authentication required.");
        return principal.getUser().getId();
    }
}
