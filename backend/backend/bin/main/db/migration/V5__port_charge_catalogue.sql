-- Non-destructive port charge catalogue. Existing port and freight quote rows are retained.
CREATE TABLE port_charges (
    id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    port_id BIGINT NOT NULL,
    direction VARCHAR(20) NOT NULL,
    charge_category VARCHAR(60) NOT NULL,
    description VARCHAR(180) NOT NULL,
    amount DECIMAL(19,4) NOT NULL,
    currency VARCHAR(3) NOT NULL,
    charging_basis VARCHAR(20) NOT NULL,
    shipping_mode VARCHAR(12) NOT NULL DEFAULT 'SEA',
    container_type VARCHAR(30),
    product_name VARCHAR(150),
    conditions VARCHAR(500),
    effective_from DATETIME(6) NOT NULL,
    effective_until DATETIME(6),
    source VARCHAR(255),
    last_verified_at DATETIME(6),
    verification_status VARCHAR(20) NOT NULL DEFAULT 'UNCONFIRMED',
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at DATETIME(6),
    created_by VARCHAR(100),
    updated_by VARCHAR(100),
    -- Fingerprint of the "same published record". MySQL cannot index all the columns of the
    -- PostgreSQL expression index directly (3072-byte key limit), so a stored hash is unique instead.
    record_hash CHAR(64) GENERATED ALWAYS AS (SHA2(CONCAT_WS('|',
        port_id, direction, charge_category, description, currency, charging_basis,
        shipping_mode, COALESCE(container_type, ''), COALESCE(product_name, ''),
        effective_from, COALESCE(source, '')), 256)) STORED,
    CONSTRAINT fk_port_charges_port_id FOREIGN KEY (port_id) REFERENCES ports(id),
    CONSTRAINT chk_port_charge_direction CHECK (direction IN ('ORIGIN', 'DESTINATION')),
    CONSTRAINT chk_port_charge_amount CHECK (amount > 0),
    CONSTRAINT chk_port_charge_currency CHECK (REGEXP_LIKE(currency, '^[A-Z]{3}$', 'c')),
    CONSTRAINT chk_port_charge_basis CHECK (charging_basis IN ('PER_SHIPMENT', 'PER_CONTAINER', 'PER_KG', 'PER_TONNE', 'PER_CARTON')),
    CONSTRAINT chk_port_charge_mode CHECK (shipping_mode IN ('SEA', 'AIR', 'ROAD', 'RAIL', 'ANY')),
    CONSTRAINT chk_port_charge_status CHECK (verification_status IN ('VERIFIED', 'INDICATIVE', 'UNCONFIRMED')),
    CONSTRAINT chk_port_charge_validity CHECK (effective_until IS NULL OR effective_until > effective_from)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE INDEX idx_port_charges_port_active ON port_charges(port_id, active);
CREATE INDEX idx_port_charges_route_match ON port_charges(direction, shipping_mode, container_type, effective_from);
-- Prevent accidental duplicate entry of the same published record while allowing distinct sources and validity periods.
CREATE UNIQUE INDEX uk_port_charge_record ON port_charges(record_hash);
