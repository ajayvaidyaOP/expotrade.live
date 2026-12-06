package com.freshmcalc.domain.service;

import com.freshmcalc.domain.entity.Port;
import com.freshmcalc.domain.entity.Vessel;
import com.freshmcalc.domain.repository.PortRepository;
import com.freshmcalc.domain.repository.VesselRepository;
import com.freshmcalc.dto.VesselDto;
import com.freshmcalc.exception.BadRequestException;
import com.freshmcalc.exception.ResourceNotFoundException;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Locale;
import java.util.Objects;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Admin-managed vessel schedule. Subscribers only see upcoming, active sailings. */
@Service
@Transactional(readOnly = true)
public class VesselService {

    private final VesselRepository vesselRepository;
    private final PortRepository portRepository;

    public VesselService(VesselRepository vesselRepository, PortRepository portRepository) {
        this.vesselRepository = vesselRepository;
        this.portRepository = portRepository;
    }

    /** Upcoming active sailings, optionally narrowed to a route. */
    public List<VesselDto.VesselResponse> listUpcoming(Long originPortId, Long destinationPortId) {
        Instant now = Instant.now();
        // A one-day grace keeps today's sailing visible until the day ends.
        return vesselRepository.findByActiveTrueAndEtdGreaterThanEqualOrderByEtdAsc(now.minus(1, ChronoUnit.DAYS))
            .stream()
            .filter(v -> originPortId == null || Objects.equals(v.getOriginPort().getId(), originPortId))
            .filter(v -> destinationPortId == null || Objects.equals(v.getDestinationPort().getId(), destinationPortId))
            .map(v -> toResponse(v, now))
            .toList();
    }

    public List<VesselDto.VesselResponse> listAdmin() {
        Instant now = Instant.now();
        return vesselRepository.findAllByOrderByEtdDesc().stream().map(v -> toResponse(v, now)).toList();
    }

    @Transactional
    public VesselDto.VesselResponse create(VesselDto.VesselRequest req) {
        Vessel vessel = new Vessel();
        apply(vessel, req);
        return toResponse(vesselRepository.save(vessel), Instant.now());
    }

    @Transactional
    public VesselDto.VesselResponse update(Long id, VesselDto.VesselRequest req) {
        Vessel vessel = vesselRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("Vessel not found: " + id));
        apply(vessel, req);
        return toResponse(vesselRepository.save(vessel), Instant.now());
    }

    private void apply(Vessel vessel, VesselDto.VesselRequest req) {
        if (Objects.equals(req.originPortId(), req.destinationPortId())) {
            throw new BadRequestException("Origin and destination ports must be different.");
        }
        if (req.eta() != null && req.eta().isBefore(req.etd())) {
            throw new BadRequestException("ETA cannot be earlier than ETD.");
        }
        if (req.cutoffAt() != null && req.cutoffAt().isAfter(req.etd())) {
            throw new BadRequestException("Gate cut-off must be before the departure (ETD).");
        }
        if (req.freightAmount() != null && req.freightAmount().signum() > 0
            && (req.freightCurrency() == null || req.freightCurrency().isBlank())) {
            throw new BadRequestException("Choose the currency of the freight amount.");
        }
        Port origin = portRepository.findById(req.originPortId())
            .orElseThrow(() -> new ResourceNotFoundException("Origin port not found: " + req.originPortId()));
        Port destination = portRepository.findById(req.destinationPortId())
            .orElseThrow(() -> new ResourceNotFoundException("Destination port not found: " + req.destinationPortId()));

        vessel.setVesselName(req.vesselName().trim());
        vessel.setVoyageNumber(blankToNull(req.voyageNumber()));
        vessel.setShippingLine(blankToNull(req.shippingLine()));
        vessel.setOriginPort(origin);
        vessel.setDestinationPort(destination);
        String container = blankToNull(req.containerType());
        vessel.setContainerType(container == null ? null : container.toUpperCase(Locale.ROOT));
        vessel.setCutoffAt(req.cutoffAt());
        vessel.setEtd(req.etd());
        vessel.setEta(req.eta());
        Integer transit = req.transitDays();
        if (transit == null && req.eta() != null) {
            transit = (int) ChronoUnit.DAYS.between(req.etd(), req.eta());
        }
        vessel.setTransitDays(transit);
        vessel.setFreightAmount(req.freightAmount());
        vessel.setFreightCurrency(blankToNull(req.freightCurrency()));
        vessel.setNotes(blankToNull(req.notes()));
        vessel.setActive(req.active());
    }

    private String scheduleStatus(Vessel v, Instant now) {
        if (v.getEtd().isBefore(now)) return "DEPARTED";
        if (v.getCutoffAt() != null && v.getCutoffAt().isBefore(now)) return "CUTOFF_PASSED";
        return "UPCOMING";
    }

    private VesselDto.VesselResponse toResponse(Vessel v, Instant now) {
        Port o = v.getOriginPort();
        Port d = v.getDestinationPort();
        return new VesselDto.VesselResponse(
            v.getId(), v.getVesselName(), v.getVoyageNumber(), v.getShippingLine(),
            o.getId(), o.getName(), o.getCountryName(),
            d.getId(), d.getName(), d.getCountryName(),
            v.getContainerType(), v.getCutoffAt(), v.getEtd(), v.getEta(), v.getTransitDays(),
            v.getFreightAmount(), v.getFreightCurrency(), v.getNotes(), v.getActive(),
            scheduleStatus(v, now), v.getUpdatedAt(), v.getUpdatedBy());
    }

    private String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }
}
