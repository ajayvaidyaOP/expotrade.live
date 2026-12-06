package com.freshmcalc.domain.service;

import com.freshmcalc.domain.entity.DocService;
import com.freshmcalc.domain.entity.DocServiceField;
import com.freshmcalc.domain.entity.DocServicePlan;
import com.freshmcalc.domain.repository.DocServiceFieldRepository;
import com.freshmcalc.domain.repository.DocServicePlanRepository;
import com.freshmcalc.domain.repository.DocServiceRepository;
import com.freshmcalc.dto.DocumentDto;
import com.freshmcalc.exception.BadRequestException;
import com.freshmcalc.exception.ConflictException;
import com.freshmcalc.exception.ResourceNotFoundException;
import java.math.BigDecimal;
import java.util.Arrays;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** The admin-managed catalogue: documents, their plans (prices) and their form fields. */
@Service
@Transactional(readOnly = true)
public class DocumentCatalogService {

    public static final Set<String> FIELD_TYPES = Set.of("TEXT", "TEXTAREA", "NUMBER", "EMAIL", "PHONE", "DATE", "SELECT", "FILE");

    private final DocServiceRepository serviceRepository;
    private final DocServicePlanRepository planRepository;
    private final DocServiceFieldRepository fieldRepository;

    public DocumentCatalogService(DocServiceRepository serviceRepository,
                                  DocServicePlanRepository planRepository,
                                  DocServiceFieldRepository fieldRepository) {
        this.serviceRepository = serviceRepository;
        this.planRepository = planRepository;
        this.fieldRepository = fieldRepository;
    }

    /* ------------------------------------------------------------- customers */

    /** Active documents that have at least one active plan (a document with no price cannot be bought). */
    public List<DocumentDto.ServiceSummary> listForCustomers() {
        return serviceRepository.findByActiveTrueOrderBySortOrderAscNameAsc().stream()
            .map(s -> summary(s, planRepository.findByServiceIdAndActiveTrueOrderBySortOrderAscPriceAsc(s.getId())))
            .filter(s -> s.planCount() > 0)
            .toList();
    }

    public DocumentDto.ServiceDetail detailForCustomer(Long id) {
        DocService service = find(id);
        if (!Boolean.TRUE.equals(service.getActive())) {
            throw new ResourceNotFoundException("This document is not available right now.");
        }
        return detail(service,
            planRepository.findByServiceIdAndActiveTrueOrderBySortOrderAscPriceAsc(id),
            fieldRepository.findByServiceIdAndActiveTrueOrderBySortOrderAscIdAsc(id));
    }

    /* ----------------------------------------------------------------- admin */

    public List<DocumentDto.ServiceSummary> listForAdmin() {
        return serviceRepository.findAllByOrderBySortOrderAscNameAsc().stream()
            .map(s -> summary(s, planRepository.findByServiceIdAndActiveTrueOrderBySortOrderAscPriceAsc(s.getId())))
            .toList();
    }

    public DocumentDto.ServiceDetail detailForAdmin(Long id) {
        DocService service = find(id);
        return detail(service,
            planRepository.findByServiceIdOrderBySortOrderAscPriceAsc(id),
            fieldRepository.findByServiceIdOrderBySortOrderAscIdAsc(id));
    }

    @Transactional
    public DocumentDto.ServiceDetail createService(DocumentDto.ServiceRequest req) {
        String code = normalizeCode(req.code());
        if (serviceRepository.existsByCodeIgnoreCase(code)) {
            throw new ConflictException("A document with the code " + code + " already exists.");
        }
        DocService service = new DocService();
        applyService(service, req, code);
        return detailForAdmin(serviceRepository.save(service).getId());
    }

    @Transactional
    public DocumentDto.ServiceDetail updateService(Long id, DocumentDto.ServiceRequest req) {
        DocService service = find(id);
        String code = normalizeCode(req.code());
        if (!code.equalsIgnoreCase(service.getCode()) && serviceRepository.existsByCodeIgnoreCase(code)) {
            throw new ConflictException("A document with the code " + code + " already exists.");
        }
        applyService(service, req, code);
        serviceRepository.save(service);
        return detailForAdmin(id);
    }

    @Transactional
    public DocumentDto.PlanResponse createPlan(Long serviceId, DocumentDto.PlanRequest req) {
        DocServicePlan plan = new DocServicePlan();
        plan.setService(find(serviceId));
        applyPlan(plan, req);
        return toPlan(planRepository.save(plan));
    }

    @Transactional
    public DocumentDto.PlanResponse updatePlan(Long planId, DocumentDto.PlanRequest req) {
        DocServicePlan plan = planRepository.findById(planId)
            .orElseThrow(() -> new ResourceNotFoundException("Plan not found: " + planId));
        applyPlan(plan, req);
        return toPlan(planRepository.save(plan));
    }

    /** Old orders keep their own copy of the plan name and price, so a plan can be deleted safely. */
    @Transactional
    public void deletePlan(Long planId) {
        if (!planRepository.existsById(planId)) {
            throw new ResourceNotFoundException("Plan not found: " + planId);
        }
        planRepository.deleteById(planId);
    }

    @Transactional
    public DocumentDto.FieldResponse createField(Long serviceId, DocumentDto.FieldRequest req) {
        DocService service = find(serviceId);
        String key = fieldKey(req);
        if (fieldRepository.existsByServiceIdAndFieldKey(serviceId, key)) {
            throw new ConflictException("This document already has a field with the key \"" + key + "\".");
        }
        DocServiceField field = new DocServiceField();
        field.setService(service);
        field.setFieldKey(key);
        applyField(field, req);
        return toField(fieldRepository.save(field));
    }

    @Transactional
    public DocumentDto.FieldResponse updateField(Long fieldId, DocumentDto.FieldRequest req) {
        DocServiceField field = fieldRepository.findById(fieldId)
            .orElseThrow(() -> new ResourceNotFoundException("Field not found: " + fieldId));
        // The key stays fixed after creation so answers on old orders stay readable.
        applyField(field, req);
        return toField(fieldRepository.save(field));
    }

    @Transactional
    public void deleteField(Long fieldId) {
        if (!fieldRepository.existsById(fieldId)) {
            throw new ResourceNotFoundException("Field not found: " + fieldId);
        }
        fieldRepository.deleteById(fieldId);
    }

    /* --------------------------------------------------------------- helpers */

    public DocService find(Long id) {
        return serviceRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("Document not found: " + id));
    }

    private void applyService(DocService s, DocumentDto.ServiceRequest r, String code) {
        s.setCode(code);
        s.setName(r.name().trim());
        s.setDescription(blankToNull(r.description()));
        s.setCategory(blankToNull(r.category()));
        s.setIconKey(blankToNull(r.iconKey()));
        s.setInstructions(blankToNull(r.instructions()));
        s.setTurnaroundDays(r.turnaroundDays());
        s.setActive(r.active());
        s.setSortOrder(r.sortOrder());
    }

    private void applyPlan(DocServicePlan p, DocumentDto.PlanRequest r) {
        p.setName(r.name().trim());
        p.setDescription(blankToNull(r.description()));
        p.setPrice(r.price().setScale(2, java.math.RoundingMode.HALF_UP));
        p.setValidityLabel(blankToNull(r.validityLabel()));
        p.setTurnaroundDays(r.turnaroundDays());
        p.setActive(r.active());
        p.setSortOrder(r.sortOrder());
    }

    private void applyField(DocServiceField f, DocumentDto.FieldRequest r) {
        String type = r.fieldType().trim().toUpperCase(Locale.ROOT);
        if (!FIELD_TYPES.contains(type)) {
            throw new BadRequestException("Field type must be one of " + String.join(", ", FIELD_TYPES.stream().sorted().toList()) + ".");
        }
        List<String> options = r.options() == null ? List.of()
            : r.options().stream().map(String::trim).filter(o -> !o.isEmpty()).distinct().toList();
        if ("SELECT".equals(type) && options.size() < 2) {
            throw new BadRequestException("A dropdown field needs at least two choices.");
        }
        f.setLabel(r.label().trim());
        f.setFieldType(type);
        f.setRequired(r.required());
        f.setPlaceholder(blankToNull(r.placeholder()));
        f.setHelpText(blankToNull(r.helpText()));
        f.setOptions("SELECT".equals(type) ? String.join("\n", options) : null);
        f.setSortOrder(r.sortOrder());
        f.setActive(r.active());
    }

    private String fieldKey(DocumentDto.FieldRequest r) {
        String base = r.fieldKey() != null && !r.fieldKey().isBlank() ? r.fieldKey() : r.label();
        String key = base.trim().toLowerCase(Locale.ROOT).replaceAll("[^a-z0-9]+", "_").replaceAll("^_+|_+$", "");
        if (key.isEmpty()) throw new BadRequestException("Give the field a label.");
        return key.length() > 60 ? key.substring(0, 60) : key;
    }

    private String normalizeCode(String code) {
        String c = code.trim().toUpperCase(Locale.ROOT).replaceAll("[^A-Z0-9]+", "_").replaceAll("^_+|_+$", "");
        if (c.isEmpty()) throw new BadRequestException("Enter a code such as IEC_NEW.");
        return c;
    }

    private String blankToNull(String v) {
        return v == null || v.isBlank() ? null : v.trim();
    }

    private DocumentDto.ServiceSummary summary(DocService s, List<DocServicePlan> activePlans) {
        BigDecimal from = activePlans.stream().map(DocServicePlan::getPrice).min(Comparator.naturalOrder()).orElse(null);
        return new DocumentDto.ServiceSummary(s.getId(), s.getCode(), s.getName(), s.getDescription(), s.getCategory(),
            s.getIconKey(), s.getTurnaroundDays(), s.getActive(), s.getSortOrder(), from, activePlans.size());
    }

    private DocumentDto.ServiceDetail detail(DocService s, List<DocServicePlan> plans, List<DocServiceField> fields) {
        return new DocumentDto.ServiceDetail(s.getId(), s.getCode(), s.getName(), s.getDescription(), s.getCategory(),
            s.getIconKey(), s.getInstructions(), s.getTurnaroundDays(), s.getActive(), s.getSortOrder(),
            plans.stream().map(this::toPlan).toList(), fields.stream().map(this::toField).toList());
    }

    private DocumentDto.PlanResponse toPlan(DocServicePlan p) {
        return new DocumentDto.PlanResponse(p.getId(), p.getName(), p.getDescription(), p.getPrice(), p.getValidityLabel(),
            p.getTurnaroundDays(), p.getActive(), p.getSortOrder());
    }

    private DocumentDto.FieldResponse toField(DocServiceField f) {
        List<String> options = f.getOptions() == null || f.getOptions().isBlank() ? List.of()
            : Arrays.stream(f.getOptions().split("\\R")).map(String::trim).filter(o -> !o.isEmpty()).collect(Collectors.toList());
        return new DocumentDto.FieldResponse(f.getId(), f.getFieldKey(), f.getLabel(), f.getFieldType(), f.getRequired(),
            f.getPlaceholder(), f.getHelpText(), options, f.getSortOrder(), f.getActive());
    }
}
