package com.freshmcalc.controller;

import com.freshmcalc.domain.service.GeoAdminService;
import com.freshmcalc.dto.GeoAdminDto;
import com.freshmcalc.dto.MarketDto;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

/** Admin: add / edit countries and manage their cities. */
@RestController
@RequestMapping("/api/v1/admin/geo")
@PreAuthorize("hasRole('ADMIN')")
public class GeoAdminController {

    private final GeoAdminService service;

    public GeoAdminController(GeoAdminService service) {
        this.service = service;
    }

    @PostMapping("/countries")
    public ResponseEntity<MarketDto.DestinationMarketResponse> createCountry(@Valid @RequestBody GeoAdminDto.CountryRequest req) {
        return ResponseEntity.ok(service.createCountry(req));
    }

    @PutMapping("/countries/{id}")
    public ResponseEntity<MarketDto.DestinationMarketResponse> updateCountry(@PathVariable("id") Long id, @Valid @RequestBody GeoAdminDto.CountryRequest req) {
        return ResponseEntity.ok(service.updateCountry(id, req));
    }

    @GetMapping("/countries/{id}/cities")
    public ResponseEntity<List<GeoAdminDto.CityResponse>> cities(@PathVariable("id") Long id) {
        return ResponseEntity.ok(service.listCities(id));
    }

    @PostMapping("/countries/{id}/cities")
    public ResponseEntity<GeoAdminDto.CityResponse> addCity(@PathVariable("id") Long id, @Valid @RequestBody GeoAdminDto.CityRequest req) {
        return ResponseEntity.ok(service.addCity(id, req));
    }

    @PutMapping("/cities/{id}")
    public ResponseEntity<GeoAdminDto.CityResponse> updateCity(@PathVariable("id") Long id, @Valid @RequestBody GeoAdminDto.CityRequest req) {
        return ResponseEntity.ok(service.updateCity(id, req));
    }

    @DeleteMapping("/cities/{id}")
    public ResponseEntity<Void> deleteCity(@PathVariable("id") Long id) {
        service.deleteCity(id);
        return ResponseEntity.noContent().build();
    }
}
