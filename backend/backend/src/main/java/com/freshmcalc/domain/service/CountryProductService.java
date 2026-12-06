package com.freshmcalc.domain.service;

import com.freshmcalc.domain.entity.Country;
import com.freshmcalc.domain.entity.CountryProduct;
import com.freshmcalc.domain.entity.Product;
import com.freshmcalc.domain.entity.ProductVariety;
import com.freshmcalc.domain.repository.CountryProductRepository;
import com.freshmcalc.domain.repository.CountryRepository;
import com.freshmcalc.domain.repository.ProductRepository;
import com.freshmcalc.domain.repository.ProductVarietyRepository;
import com.freshmcalc.dto.MarketDto;
import com.freshmcalc.exception.BadRequestException;
import com.freshmcalc.exception.ResourceNotFoundException;
import java.util.Comparator;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Which products each country trades, and the check that a rate belongs to one of them. */
@Service
@Transactional(readOnly = true)
public class CountryProductService {

    private final CountryRepository countryRepository;
    private final ProductRepository productRepository;
    private final ProductVarietyRepository varietyRepository;
    private final CountryProductRepository countryProductRepository;

    public CountryProductService(CountryRepository countryRepository,
                                 ProductRepository productRepository,
                                 ProductVarietyRepository varietyRepository,
                                 CountryProductRepository countryProductRepository) {
        this.countryRepository = countryRepository;
        this.productRepository = productRepository;
        this.varietyRepository = varietyRepository;
        this.countryProductRepository = countryProductRepository;
    }

    /** Every product, flagged with whether this country trades it. */
    public List<MarketDto.CountryProductResponse> list(Long countryId) {
        requireCountry(countryId);
        Set<Long> enabled = new HashSet<>();
        for (CountryProduct cp : countryProductRepository.findByCountryId(countryId)) {
            enabled.add(cp.getProduct().getId());
        }
        return productRepository.findAll().stream()
            .sorted(Comparator.comparing(Product::getName, String.CASE_INSENSITIVE_ORDER))
            .map(p -> new MarketDto.CountryProductResponse(
                p.getId(), p.getName(), p.getCategory(), p.getStatus(), enabled.contains(p.getId())))
            .toList();
    }

    /** Replace the country's product list with exactly these products. */
    @Transactional
    public List<MarketDto.CountryProductResponse> replace(Long countryId, List<Long> productIds) {
        Country country = requireCountry(countryId);
        Set<Long> wanted = new HashSet<>(productIds);
        for (Long id : wanted) {
            if (!productRepository.existsById(id)) {
                throw new BadRequestException("Unknown product: " + id);
            }
        }
        List<CountryProduct> existing = countryProductRepository.findByCountryId(countryId);
        Set<Long> have = new HashSet<>();
        for (CountryProduct cp : existing) {
            if (wanted.contains(cp.getProduct().getId())) {
                have.add(cp.getProduct().getId());
            } else {
                countryProductRepository.delete(cp);
            }
        }
        for (Long id : wanted) {
            if (have.contains(id)) continue;
            CountryProduct cp = new CountryProduct();
            cp.setCountry(country);
            cp.setProduct(productRepository.getReferenceById(id));
            countryProductRepository.save(cp);
        }
        countryProductRepository.flush();
        return list(countryId);
    }

    /**
     * A rate may only be published for a product the country trades. The country arrives as free
     * text from the rate form ("UAE", "Saudi Arabia"), so it is matched by name or ISO code.
     */
    public void requireProductAllowed(String countryText, Long productVarietyId) {
        if (countryText == null || countryText.isBlank()) {
            throw new BadRequestException("Choose the country for this rate.");
        }
        Country country = findCountry(countryText);
        if (country == null) {
            throw new BadRequestException("\"" + countryText.trim() + "\" is not a known country. Choose it from the list.");
        }
        ProductVariety variety = varietyRepository.findById(productVarietyId)
            .orElseThrow(() -> new ResourceNotFoundException("Product variety not found: " + productVarietyId));
        Long productId = variety.getProduct().getId();
        if (!countryProductRepository.existsByCountryIdAndProductId(country.getId(), productId)) {
            throw new BadRequestException(variety.getProduct().getName() + " is not set up for " + country.getName()
                + ". Add it under Manage products for this country first.");
        }
    }

    private Country findCountry(String text) {
        String t = text.trim().toLowerCase(Locale.ROOT);
        if (t.equals("uae")) t = "united arab emirates";
        for (Country c : countryRepository.findAllByOrderByNameAsc()) {
            if (c.getName().equalsIgnoreCase(t) || (c.getCode() != null && c.getCode().equalsIgnoreCase(t))) {
                return c;
            }
        }
        return null;
    }

    private Country requireCountry(Long countryId) {
        return countryRepository.findById(countryId)
            .orElseThrow(() -> new ResourceNotFoundException("Country not found: " + countryId));
    }
}
