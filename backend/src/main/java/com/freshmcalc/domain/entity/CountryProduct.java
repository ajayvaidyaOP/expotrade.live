package com.freshmcalc.domain.entity;

import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

/** A product that a country trades. Rates can only be published for these products. */
@Entity
@Table(name = "country_products")
public class CountryProduct extends BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "country_id", nullable = false)
    private Country country;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "product_id", nullable = false)
    private Product product;

    public Country getCountry() { return country; }
    public void setCountry(Country country) { this.country = country; }
    public Product getProduct() { return product; }
    public void setProduct(Product product) { this.product = product; }
}
