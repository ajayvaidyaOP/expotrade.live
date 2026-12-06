package com.freshmcalc.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

import com.freshmcalc.domain.entity.Port;
import com.freshmcalc.domain.entity.Vessel;
import com.freshmcalc.domain.repository.PortRepository;
import com.freshmcalc.domain.repository.VesselRepository;
import com.freshmcalc.domain.service.VesselService;
import com.freshmcalc.dto.VesselDto;
import com.freshmcalc.exception.BadRequestException;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.MockitoAnnotations;

class VesselServiceTest {

    @Mock private VesselRepository vesselRepository;
    @Mock private PortRepository portRepository;
    @InjectMocks private VesselService service;

    private Port origin;
    private Port destination;

    @BeforeEach
    void setUp() {
        MockitoAnnotations.openMocks(this);
        origin = port(1L, "JNPA / Nhava Sheva");
        destination = port(2L, "Jebel Ali Port, Dubai");
        when(portRepository.findById(1L)).thenReturn(Optional.of(origin));
        when(portRepository.findById(2L)).thenReturn(Optional.of(destination));
        when(vesselRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));
    }

    @Test
    void derivesTransitDaysFromEta() {
        Instant etd = Instant.now().plus(5, ChronoUnit.DAYS);
        VesselDto.VesselResponse res = service.create(request(1L, 2L, etd, etd.plus(11, ChronoUnit.DAYS), null, null, null, null));
        assertEquals(11, res.transitDays());
        assertEquals("REEFER", res.containerType());
        assertTrue(res.active());
    }

    @Test
    void keepsTransitDaysThatTheAdminTyped() {
        Instant etd = Instant.now().plus(5, ChronoUnit.DAYS);
        VesselDto.VesselResponse res = service.create(request(1L, 2L, etd, null, 9, null, null, null));
        assertEquals(9, res.transitDays());
        assertNull(res.eta());
        assertEquals("UPCOMING", res.scheduleStatus());
    }

    @Test
    void marksSailingsWhoseCutoffHasPassed() {
        Instant etd = Instant.now().plus(5, ChronoUnit.DAYS);
        VesselDto.VesselResponse res = service.create(request(1L, 2L, etd, null, 9, Instant.now().minus(1, ChronoUnit.DAYS), null, null));
        assertEquals("CUTOFF_PASSED", res.scheduleStatus());
    }

    @Test
    void rejectsEtaBeforeEtd() {
        Instant etd = Instant.now().plus(5, ChronoUnit.DAYS);
        assertThrows(BadRequestException.class,
            () -> service.create(request(1L, 2L, etd, etd.minus(1, ChronoUnit.DAYS), null, null, null, null)));
    }

    @Test
    void rejectsCutoffAfterEtd() {
        Instant etd = Instant.now().plus(5, ChronoUnit.DAYS);
        assertThrows(BadRequestException.class,
            () -> service.create(request(1L, 2L, etd, null, 9, etd.plus(1, ChronoUnit.DAYS), null, null)));
    }

    @Test
    void rejectsSamePortForOriginAndDestination() {
        Instant etd = Instant.now().plus(5, ChronoUnit.DAYS);
        assertThrows(BadRequestException.class,
            () -> service.create(request(1L, 1L, etd, null, 9, null, null, null)));
    }

    @Test
    void rejectsFreightWithoutCurrency() {
        Instant etd = Instant.now().plus(5, ChronoUnit.DAYS);
        assertThrows(BadRequestException.class,
            () -> service.create(request(1L, 2L, etd, null, 9, null, new BigDecimal("1200"), null)));
    }

    @Test
    void customersOnlySeeUpcomingSailingsForTheirPorts() {
        Port other = port(3L, "Mundra Port");
        Vessel onRoute = vessel("On route", Instant.now().plus(3, ChronoUnit.DAYS), origin, destination);
        Vessel otherRoute = vessel("Other route", Instant.now().plus(2, ChronoUnit.DAYS), other, destination);
        when(vesselRepository.findByActiveTrueAndEtdGreaterThanEqualOrderByEtdAsc(any()))
            .thenReturn(List.of(onRoute, otherRoute));

        List<VesselDto.VesselResponse> result = service.listUpcoming(1L, 2L);

        assertEquals(List.of("On route"), result.stream().map(VesselDto.VesselResponse::vesselName).toList());
        assertEquals(2, service.listUpcoming(null, null).size());
        assertTrue(service.listUpcoming(99L, 2L).isEmpty());
    }

    private VesselDto.VesselRequest request(Long originId, Long destinationId, Instant etd, Instant eta, Integer days,
                                            Instant cutoff, BigDecimal freight, String freightCurrency) {
        return new VesselDto.VesselRequest(
            "MSC Aurora",    // vesselName
            "IM512A",        // voyageNumber
            "MSC",           // shippingLine
            originId,        // originPortId
            destinationId,   // destinationPortId
            "reefer",        // containerType (stored upper case)
            cutoff,          // cutoffAt
            etd,             // etd
            eta,             // eta
            days,            // transitDays
            freight,         // freightAmount
            freightCurrency, // freightCurrency
            null,            // notes
            true);           // active
    }

    private Vessel vessel(String name, Instant etd, Port from, Port to) {
        Vessel v = new Vessel();
        v.setVesselName(name);
        v.setOriginPort(from);
        v.setDestinationPort(to);
        v.setEtd(etd);
        v.setActive(true);
        return v;
    }

    private Port port(Long id, String name) {
        Port p = new Port();
        p.setId(id);
        p.setName(name);
        return p;
    }
}