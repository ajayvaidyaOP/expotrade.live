package com.freshmcalc.controller;

import com.freshmcalc.config.security.CustomerUserDetails;
import com.freshmcalc.domain.service.AccessControlService;
import com.freshmcalc.domain.service.ExchangeRateService;
import com.freshmcalc.dto.FxDto;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** Daily FX rates: plans with calculator access read the current rates, only admins publish new ones. */
@RestController
@RequestMapping("/api/v1/fx")
public class ExchangeRateController {

    private final ExchangeRateService service;
    private final AccessControlService accessControlService;

    public ExchangeRateController(ExchangeRateService service, AccessControlService accessControlService) {
        this.service = service;
        this.accessControlService = accessControlService;
    }

    @GetMapping
    public ResponseEntity<List<FxDto.FxRateResponse>> current(@AuthenticationPrincipal CustomerUserDetails principal) {
        accessControlService.require(principal == null ? null : principal.getUser(), AccessControlService.Feature.CALCULATOR);
        return ResponseEntity.ok(service.listCurrent());
    }

    @GetMapping("/history")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<List<FxDto.FxRateResponse>> history(@RequestParam("from") String from, @RequestParam("to") String to) {
        return ResponseEntity.ok(service.history(from, to));
    }

    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<FxDto.FxRateResponse> publish(@Valid @RequestBody FxDto.FxRateRequest req) {
        return ResponseEntity.ok(service.publish(req));
    }
}
