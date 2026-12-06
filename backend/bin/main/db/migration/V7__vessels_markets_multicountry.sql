-- V7 (MySQL 8): admin-managed vessels, destination markets (VAT / commission) and the
-- extra calculation fields needed for multi-country export costing.
-- Non-destructive: existing rows keep working (UAE stays the default market).

-- ---------------------------------------------------------------- vessels
-- Daily vessel schedule maintained by the admin. Users pick a vessel in the
-- calculator; its route, sailing dates and freight pre-fill the cost sheet.
CREATE TABLE vessels (
    id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    vessel_name VARCHAR(150) NOT NULL,
    voyage_number VARCHAR(50),
    shipping_line VARCHAR(150),
    origin_port_id BIGINT NOT NULL,
    destination_port_id BIGINT NOT NULL,
    container_type VARCHAR(30),
    cutoff_at DATETIME(6),
    etd DATETIME(6) NOT NULL,
    eta DATETIME(6),
    transit_days INTEGER CHECK (transit_days IS NULL OR transit_days >= 0),
    freight_amount DECIMAL(19,4) CHECK (freight_amount IS NULL OR freight_amount >= 0),
    freight_currency VARCHAR(3) CHECK (freight_currency IS NULL OR REGEXP_LIKE(freight_currency, '^[A-Z]{3}$', 'c')),
    notes VARCHAR(500),
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at DATETIME(6),
    created_by VARCHAR(100),
    updated_by VARCHAR(100),
    CONSTRAINT chk_vessel_dates CHECK (eta IS NULL OR eta >= etd),
    CONSTRAINT chk_vessel_route CHECK (origin_port_id <> destination_port_id),
    CONSTRAINT fk_vessels_origin_port_id FOREIGN KEY (origin_port_id) REFERENCES ports(id),
    CONSTRAINT fk_vessels_destination_port_id FOREIGN KEY (destination_port_id) REFERENCES ports(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE INDEX idx_vessels_route_etd ON vessels(origin_port_id, destination_port_id, etd);
CREATE INDEX idx_vessels_active_etd ON vessels(active, etd);

-- ------------------------------------------------------ destination markets
-- Each destination country carries the VAT and the default selling-side
-- commission the calculator should offer. The admin edits these.
ALTER TABLE countries
    ADD COLUMN vat_rate_percent DECIMAL(6,3) CHECK (vat_rate_percent IS NULL OR vat_rate_percent >= 0),
    ADD COLUMN default_commission_percent DECIMAL(6,3) CHECK (default_commission_percent IS NULL OR default_commission_percent >= 0),
    ADD COLUMN destination_enabled BOOLEAN NOT NULL DEFAULT FALSE;

-- UAE has been the live market so far: keep it enabled with the previous
-- calculator defaults (5% VAT, 5% mandi commission). Other markets are
-- switched on by the admin once their VAT / commission / FX are verified.
UPDATE countries
   SET destination_enabled = TRUE,
       vat_rate_percent = 5,
       default_commission_percent = 5
 WHERE code = 'ARE';

-- ------------------------------------------------------------ exchange rates
-- Admin enters "1 <currency> = N INR" daily. Latest row per currency wins.
-- (The unique key uk_exchange_rates_pair_date from V1 already serves this lookup.)

-- -------------------------------------------------------- calculation extras
ALTER TABLE calculations
    ADD COLUMN destination_currency VARCHAR(3) NOT NULL DEFAULT 'AED',
    ADD COLUMN vessel_name VARCHAR(150),
    ADD COLUMN voyage_number VARCHAR(50),
    ADD COLUMN vessel_etd DATETIME(6);

