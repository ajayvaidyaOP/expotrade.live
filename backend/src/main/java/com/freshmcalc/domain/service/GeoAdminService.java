package com.freshmcalc.domain.service;

import com.freshmcalc.domain.entity.City;
import com.freshmcalc.domain.entity.Country;
import com.freshmcalc.domain.repository.CityRepository;
import com.freshmcalc.domain.repository.CountryRepository;
import com.freshmcalc.dto.GeoAdminDto;
import com.freshmcalc.dto.MarketDto;
import com.freshmcalc.exception.BadRequestException;
import com.freshmcalc.exception.ResourceNotFoundException;
import java.util.List;
import java.util.Locale;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Admin management of countries (markets) and their cities. */
@Service
public class GeoAdminService {

    private final CountryRepository countryRepository;
    private final CityRepository cityRepository;

    public GeoAdminService(CountryRepository countryRepository, CityRepository cityRepository) {
        this.countryRepository = countryRepository;
        this.cityRepository = cityRepository;
    }

    @Transactional
    public MarketDto.DestinationMarketResponse createCountry(GeoAdminDto.CountryRequest req) {
        String code = req.code().trim().toUpperCase(Locale.ROOT);
        String name = req.name().trim();
        for (Country c : countryRepository.findAll()) {
            if (code.equalsIgnoreCase(c.getCode())) throw new BadRequestException("A country with code " + code + " already exists (" + c.getName() + ").");
            if (name.equalsIgnoreCase(c.getName())) throw new BadRequestException(name + " already exists.");
        }
        Country country = new Country();
        apply(country, req, code, name);
        return toResponse(countryRepository.save(country));
    }

    @Transactional
    public MarketDto.DestinationMarketResponse updateCountry(Long id, GeoAdminDto.CountryRequest req) {
        Country country = requireCountry(id);
        String code = req.code().trim().toUpperCase(Locale.ROOT);
        String name = req.name().trim();
        for (Country c : countryRepository.findAll()) {
            if (c.getId().equals(id)) continue;
            if (code.equalsIgnoreCase(c.getCode())) throw new BadRequestException("Code " + code + " is already used by " + c.getName() + ".");
            if (name.equalsIgnoreCase(c.getName())) throw new BadRequestException(name + " already exists.");
        }
        if ("IND".equalsIgnoreCase(country.getCode()) && Boolean.TRUE.equals(req.destinationEnabled())) {
            throw new BadRequestException("India is the origin market and cannot be a selling market.");
        }
        apply(country, req, code, name);
        return toResponse(countryRepository.save(country));
    }

    @Transactional(readOnly = true)
    public List<GeoAdminDto.CityResponse> listCities(Long countryId) {
        requireCountry(countryId);
        return cityRepository.findByCountryIdOrderByNameAsc(countryId).stream().map(this::toResponse).toList();
    }

    @Transactional
    public GeoAdminDto.CityResponse addCity(Long countryId, GeoAdminDto.CityRequest req) {
        Country country = requireCountry(countryId);
        String name = req.name().trim();
        for (City c : cityRepository.findByCountryIdOrderByNameAsc(countryId)) {
            if (c.getName().equalsIgnoreCase(name)) throw new BadRequestException(name + " is already added for " + country.getName() + ".");
        }
        City city = new City();
        city.setCountry(country);
        city.setName(name);
        city.setState(blankToNull(req.state()));
        return toResponse(cityRepository.save(city));
    }

    @Transactional
    public GeoAdminDto.CityResponse updateCity(Long cityId, GeoAdminDto.CityRequest req) {
        City city = cityRepository.findById(cityId).orElseThrow(() -> new ResourceNotFoundException("City not found: " + cityId));
        String name = req.name().trim();
        for (City c : cityRepository.findByCountryIdOrderByNameAsc(city.getCountry().getId())) {
            if (!c.getId().equals(cityId) && c.getName().equalsIgnoreCase(name)) throw new BadRequestException(name + " is already added.");
        }
        city.setName(name);
        city.setState(blankToNull(req.state()));
        return toResponse(cityRepository.save(city));
    }

    @Transactional
    public void deleteCity(Long cityId) {
        City city = cityRepository.findById(cityId).orElseThrow(() -> new ResourceNotFoundException("City not found: " + cityId));
        try {
            cityRepository.delete(city);
            cityRepository.flush();
        } catch (DataIntegrityViolationException e) {
            throw new BadRequestException(city.getName() + " is used by a port or a route, so it cannot be deleted.");
        }
    }

    private void apply(Country c, GeoAdminDto.CountryRequest req, String code, String name) {
        c.setName(name);
        c.setCode(code);
        c.setCurrencyCode(req.currencyCode().trim().toUpperCase(Locale.ROOT));
        c.setVatRatePercent(req.vatRatePercent());
        c.setDefaultCommissionPercent(req.defaultCommissionPercent());
        c.setDestinationEnabled(req.destinationEnabled());
    }

    private Country requireCountry(Long id) {
        return countryRepository.findById(id).orElseThrow(() -> new ResourceNotFoundException("Country not found: " + id));
    }

    private MarketDto.DestinationMarketResponse toResponse(Country c) {
        return new MarketDto.DestinationMarketResponse(c.getId(), c.getName(), c.getCode(), c.getCurrencyCode(),
            c.getVatRatePercent(), c.getDefaultCommissionPercent(), c.getDestinationEnabled());
    }

    private GeoAdminDto.CityResponse toResponse(City c) {
        return new GeoAdminDto.CityResponse(c.getId(), c.getCountry().getId(), c.getName(), c.getState());
    }

    private static String blankToNull(String s) {
        return s == null || s.isBlank() ? null : s.trim();
    }
}
