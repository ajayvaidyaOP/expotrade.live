package com.freshmcalc.domain.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;

/** A document we register for the customer (IEC, DSC, ICEGATE, APEDA...). Managed by the admin. */
@Entity
@Table(name = "doc_services")
public class DocService extends BaseEntity {

    @Column(name = "code", nullable = false, length = 60, unique = true)
    private String code;

    @Column(name = "name", nullable = false, length = 150)
    private String name;

    @Column(name = "description", length = 600)
    private String description;

    @Column(name = "category", length = 60)
    private String category;

    @Column(name = "icon_key", length = 40)
    private String iconKey;

    @Column(name = "instructions", columnDefinition = "TEXT")
    private String instructions;

    @Column(name = "turnaround_days", nullable = false)
    private Integer turnaroundDays = 4;

    @Column(name = "active", nullable = false)
    private Boolean active = true;

    @Column(name = "sort_order", nullable = false)
    private Integer sortOrder = 0;

    public String getCode() { return code; }
    public void setCode(String code) { this.code = code; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
    public String getCategory() { return category; }
    public void setCategory(String category) { this.category = category; }
    public String getIconKey() { return iconKey; }
    public void setIconKey(String iconKey) { this.iconKey = iconKey; }
    public String getInstructions() { return instructions; }
    public void setInstructions(String instructions) { this.instructions = instructions; }
    public Integer getTurnaroundDays() { return turnaroundDays; }
    public void setTurnaroundDays(Integer turnaroundDays) { this.turnaroundDays = turnaroundDays; }
    public Boolean getActive() { return active; }
    public void setActive(Boolean active) { this.active = active; }
    public Integer getSortOrder() { return sortOrder; }
    public void setSortOrder(Integer sortOrder) { this.sortOrder = sortOrder; }
}
