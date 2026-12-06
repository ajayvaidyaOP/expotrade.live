package com.freshmcalc.controller;

import com.freshmcalc.config.security.CustomerUserDetails;
import com.freshmcalc.domain.service.AccessControlService;
import com.freshmcalc.domain.service.VesselService;
import com.freshmcalc.dto.VesselDto;
import com.freshmcalc.exception.BadRequestException;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

/** Vessel schedule: read by calculator users, maintained by the admin. */
@RestController
@RequestMapping("/api/v1/vessels")
public class VesselController {

    private final VesselService vesselService;
    private final AccessControlService accessControlService;

    public VesselController(VesselService vesselService, AccessControlService accessControlService) {
        this.vesselService = vesselService;
        this.accessControlService = accessControlService;
    }

    @GetMapping
    public ResponseEntity<List<VesselDto.VesselResponse>> listUpcoming(
            @AuthenticationPrincipal CustomerUserDetails principal,
            @RequestParam(name = "originPortId", required = false) Long originPortId,
            @RequestParam(name = "destinationPortId", required = false) Long destinationPortId) {
        if (principal == null) throw new BadRequestException("Authentication required.");
        accessControlService.require(principal.getUser(), AccessControlService.Feature.CALCULATOR);
        return ResponseEntity.ok(vesselService.listUpcoming(originPortId, destinationPortId));
    }

    @GetMapping("/admin")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<List<VesselDto.VesselResponse>> listAll() {
        return ResponseEntity.ok(vesselService.listAdmin());
    }

    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<VesselDto.VesselResponse> create(@Valid @RequestBody VesselDto.VesselRequest req) {
        return ResponseEntity.ok(vesselService.create(req));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<VesselDto.VesselResponse> update(@PathVariable("id") Long id,
                                                           @Valid @RequestBody VesselDto.VesselRequest req) {
        return ResponseEntity.ok(vesselService.update(id, req));
    }
}
