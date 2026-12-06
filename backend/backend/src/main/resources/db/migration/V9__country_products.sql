-- V9 (MySQL 8): which products each country trades. The admin picks a country, chooses its
-- products here, and can then publish rates only for those products.

CREATE TABLE country_products (
    id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    country_id BIGINT NOT NULL,
    product_id BIGINT NOT NULL,
    created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at DATETIME(6),
    created_by VARCHAR(100),
    updated_by VARCHAR(100),
    CONSTRAINT uq_country_products UNIQUE (country_id, product_id),
    CONSTRAINT fk_country_products_country FOREIGN KEY (country_id) REFERENCES countries(id) ON DELETE CASCADE,
    CONSTRAINT fk_country_products_product FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- Keep today's behaviour: the UAE trades every existing product.
INSERT INTO country_products (country_id, product_id)
SELECT c.id, p.id FROM countries c CROSS JOIN products p WHERE c.code = 'ARE';

-- Any country that already has rates keeps the products it already has rates for.
INSERT IGNORE INTO country_products (country_id, product_id)
SELECT DISTINCT c.id, pv.product_id
FROM market_rates mr
JOIN product_varieties pv ON pv.id = mr.product_variety_id
JOIN countries c ON LOWER(c.name) = LOWER(TRIM(mr.country))
                 OR UPPER(c.code) = UPPER(TRIM(mr.country))
                 OR (c.code = 'ARE' AND LOWER(TRIM(mr.country)) = 'uae');

-- Plan wording is no longer Dubai-only.
UPDATE subscription_plans
   SET description = REPLACE(description, 'Dubai market rates', 'overseas market rates')
 WHERE description LIKE '%Dubai market rates%';
