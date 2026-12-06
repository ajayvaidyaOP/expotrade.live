-- V8 (MySQL 8): Export Documentation Services.
-- Admin-managed catalogue of documents (IEC, DSC, ICEGATE, APEDA...), their plans/prices and
-- the form fields each document needs, plus the customer orders that support fulfils.
-- NOTE: seeded prices are PLACEHOLDERS. Set the real prices in Admin > Document Services.

CREATE TABLE doc_services (
    id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    code VARCHAR(60) NOT NULL,
    name VARCHAR(150) NOT NULL,
    description VARCHAR(600),
    category VARCHAR(60),
    icon_key VARCHAR(40),
    instructions TEXT,
    turnaround_days INT NOT NULL DEFAULT 4 CHECK (turnaround_days >= 0),
    active BOOLEAN NOT NULL DEFAULT TRUE,
    sort_order INT NOT NULL DEFAULT 0,
    created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at DATETIME(6),
    created_by VARCHAR(100),
    updated_by VARCHAR(100),
    CONSTRAINT uq_doc_services_code UNIQUE (code)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE doc_service_plans (
    id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    service_id BIGINT NOT NULL,
    name VARCHAR(120) NOT NULL,
    description VARCHAR(500),
    price DECIMAL(12,2) NOT NULL CHECK (price > 0),
    validity_label VARCHAR(60),
    turnaround_days INT CHECK (turnaround_days IS NULL OR turnaround_days >= 0),
    active BOOLEAN NOT NULL DEFAULT TRUE,
    sort_order INT NOT NULL DEFAULT 0,
    created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at DATETIME(6),
    created_by VARCHAR(100),
    updated_by VARCHAR(100),
    CONSTRAINT fk_doc_plans_service FOREIGN KEY (service_id) REFERENCES doc_services(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
CREATE INDEX idx_doc_plans_service ON doc_service_plans(service_id, sort_order);

CREATE TABLE doc_service_fields (
    id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    service_id BIGINT NOT NULL,
    field_key VARCHAR(60) NOT NULL,
    label VARCHAR(150) NOT NULL,
    field_type VARCHAR(20) NOT NULL DEFAULT 'TEXT',
    required BOOLEAN NOT NULL DEFAULT TRUE,
    placeholder VARCHAR(200),
    help_text VARCHAR(300),
    options TEXT,
    sort_order INT NOT NULL DEFAULT 0,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at DATETIME(6),
    created_by VARCHAR(100),
    updated_by VARCHAR(100),
    CONSTRAINT uq_doc_fields_key UNIQUE (service_id, field_key),
    CONSTRAINT fk_doc_fields_service FOREIGN KEY (service_id) REFERENCES doc_services(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
CREATE INDEX idx_doc_fields_service ON doc_service_fields(service_id, sort_order);

CREATE TABLE doc_orders (
    id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    order_no VARCHAR(30) NOT NULL,
    user_id BIGINT NOT NULL,
    service_id BIGINT NOT NULL,
    plan_id BIGINT,
    service_name VARCHAR(150) NOT NULL,
    plan_name VARCHAR(120),
    amount DECIMAL(12,2) NOT NULL,
    currency VARCHAR(10) NOT NULL DEFAULT 'INR',
    status VARCHAR(20) NOT NULL DEFAULT 'PENDING_PAYMENT',
    payment_id BIGINT,
    contact_name VARCHAR(150) NOT NULL,
    contact_email VARCHAR(190) NOT NULL,
    contact_phone VARCHAR(30) NOT NULL,
    form_data TEXT,
    turnaround_days INT NOT NULL DEFAULT 4,
    paid_at DATETIME(6),
    expected_delivery_date DATE,
    completed_at DATETIME(6),
    support_notes VARCHAR(1000),
    created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at DATETIME(6),
    created_by VARCHAR(100),
    updated_by VARCHAR(100),
    CONSTRAINT uq_doc_orders_no UNIQUE (order_no),
    CONSTRAINT fk_doc_orders_user FOREIGN KEY (user_id) REFERENCES users(id),
    CONSTRAINT fk_doc_orders_service FOREIGN KEY (service_id) REFERENCES doc_services(id),
    CONSTRAINT fk_doc_orders_plan FOREIGN KEY (plan_id) REFERENCES doc_service_plans(id) ON DELETE SET NULL,
    CONSTRAINT fk_doc_orders_payment FOREIGN KEY (payment_id) REFERENCES payments(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
CREATE INDEX idx_doc_orders_user ON doc_orders(user_id, created_at);
CREATE INDEX idx_doc_orders_status ON doc_orders(status, created_at);

-- ------------------------------------------------------------------ seed: documents
INSERT INTO doc_services (code, name, description, category, icon_key, instructions, turnaround_days, sort_order) VALUES
('IEC_NEW', 'IEC New', 'Importer-Exporter Code (IEC) from DGFT - mandatory to export from India.', 'Registration', 'badge',
 'Keep ready: PAN card, Aadhaar, cancelled cheque / bank letter, address proof and a passport photo. Our support team will email you if anything else is needed.', 4, 10),
('IEC_MODIFY', 'IEC Modify', 'Update name, address, bank or other details on your existing IEC.', 'Amendment', 'pencil',
 'Keep ready: your IEC certificate and proof of the change you want (for example a new address proof or bank letter).', 4, 20),
('DSC_CLASS3', 'DSC Class-3 (2 Years)', 'Class-3 Digital Signature Certificate, needed for DGFT, ICEGATE and customs filings.', 'Digital Signature', 'key',
 'Keep ready: PAN card, Aadhaar, a passport photo and an email id and mobile number that are in your name. Video verification may be required.', 3, 30),
('ICEGATE_REG', 'ICEGATE Registration', 'Register your IEC on ICEGATE to file shipping bills and track customs refunds.', 'Registration', 'landmark',
 'Keep ready: IEC certificate, AD code letter and a valid Class-3 DSC (we can arrange a DSC for you).', 4, 40),
('ICEGATE_UPDATE', 'ICEGATE Update', 'Update your ICEGATE profile - bank, AD code, authorised signatory or contact details.', 'Amendment', 'landmark',
 'Keep ready: your ICEGATE login id and proof of the details you want to change.', 4, 50),
('AD_CODE', 'AD Code Registration', 'Authorised Dealer (AD) code registration with customs for your export bank account.', 'Registration', 'building',
 'Keep ready: IEC certificate, bank AD code letter from your bank and a cancelled cheque.', 4, 60),
('BANK_INCENTIVE', 'Bank Incentive Registration', 'Register your bank account for export incentives such as RoDTEP, RoSCTL and duty drawback.', 'Registration', 'wallet',
 'Keep ready: IEC certificate, AD code and cancelled cheque of the incentive bank account.', 4, 70),
('DGFT_IEC_FILING', 'DGFT IEC Filing', 'Annual IEC update and other DGFT filings handled by our team.', 'Filing', 'file',
 'Keep ready: IEC certificate and the DGFT login mobile number or email.', 4, 80),
('APEDA_NEW', 'APEDA / RCMC New (F&V)', 'Registration-cum-Membership Certificate (RCMC) from APEDA for fresh fruits and vegetables exporters.', 'APEDA', 'leaf',
 'Keep ready: IEC certificate, PAN, GST certificate, bank details and a list of the products you export.', 5, 90),
('APEDA_AMEND', 'APEDA / RCMC Amendment (F&V)', 'Amend details on your existing APEDA RCMC.', 'APEDA', 'leaf',
 'Keep ready: your RCMC certificate and proof of the change.', 5, 100),
('APEDA_RENEW', 'APEDA / RCMC Renewal (F&V)', 'Renew your APEDA RCMC before it expires.', 'APEDA', 'leaf',
 'Keep ready: your current RCMC certificate and the last 3 years of export proof, if available.', 5, 110),
('PORT_KYC', 'Port KYC', 'KYC registration at the port / terminal so you can book and ship cargo.', 'Registration', 'anchor',
 'Keep ready: IEC certificate, PAN, GST certificate and an authorised signatory letter.', 3, 120),
('APEDA_SPICE_NEW', 'APEDA / RCMC New (Spice Board)', 'Registration with the Spices Board of India for spice exporters.', 'APEDA', 'leaf',
 'Keep ready: IEC certificate, PAN, GST certificate, bank details and the list of spices you export.', 5, 130),
('FSSAI_NEW', 'FSSAI Certificate New', 'FSSAI food business licence or registration.', 'Licence', 'shield',
 'Keep ready: PAN, Aadhaar, address proof of the premises, a passport photo and a list of food products.', 7, 140);

-- ------------------------------------------------------------------ seed: plans (PLACEHOLDER prices)
INSERT INTO doc_service_plans (service_id, name, description, price, validity_label, turnaround_days, sort_order)
SELECT s.id, p.name, p.description, p.price, p.validity_label, p.turnaround_days, p.sort_order
FROM doc_services s
JOIN (
    SELECT 'IEC_NEW' AS code, 'Standard' AS name, 'Filing and certificate by email' AS description, 1499.00 AS price, 'Lifetime' AS validity_label, 4 AS turnaround_days, 1 AS sort_order
    UNION ALL SELECT 'IEC_NEW', 'Express', 'Priority handling', 2499.00, 'Lifetime', 2, 2
    UNION ALL SELECT 'IEC_MODIFY', 'Standard', 'One amendment request', 999.00, NULL, 4, 1
    UNION ALL SELECT 'DSC_CLASS3', 'Signature', 'Class-3 signing certificate, 2 years', 1299.00, '2 Years', 3, 1
    UNION ALL SELECT 'DSC_CLASS3', 'Signature + Encryption', 'Signing and encryption certificate, 2 years', 1599.00, '2 Years', 3, 2
    UNION ALL SELECT 'ICEGATE_REG', 'Standard', 'ICEGATE registration', 1499.00, NULL, 4, 1
    UNION ALL SELECT 'ICEGATE_UPDATE', 'Standard', 'One profile update', 799.00, NULL, 4, 1
    UNION ALL SELECT 'AD_CODE', 'Standard', 'AD code registration with customs', 999.00, NULL, 4, 1
    UNION ALL SELECT 'BANK_INCENTIVE', 'Standard', 'Incentive bank registration', 1999.00, NULL, 4, 1
    UNION ALL SELECT 'DGFT_IEC_FILING', 'Standard', 'One DGFT filing', 1499.00, NULL, 4, 1
    UNION ALL SELECT 'APEDA_NEW', 'Standard', 'New RCMC (F&V)', 2999.00, '5 Years', 5, 1
    UNION ALL SELECT 'APEDA_AMEND', 'Standard', 'One RCMC amendment', 1499.00, NULL, 5, 1
    UNION ALL SELECT 'APEDA_RENEW', 'Standard', 'RCMC renewal', 1999.00, '5 Years', 5, 1
    UNION ALL SELECT 'PORT_KYC', 'Standard', 'Port KYC for one port', 999.00, NULL, 3, 1
    UNION ALL SELECT 'APEDA_SPICE_NEW', 'Standard', 'New Spices Board RCMC', 2999.00, '5 Years', 5, 1
    UNION ALL SELECT 'FSSAI_NEW', 'Basic registration', 'Turnover up to the basic limit', 1499.00, '1 Year', 7, 1
    UNION ALL SELECT 'FSSAI_NEW', 'State licence', 'State FSSAI licence', 3999.00, '1 Year', 10, 2
) p ON p.code = s.code;

-- ------------------------------------------------------------------ seed: form fields
-- Common applicant details for every document.
INSERT INTO doc_service_fields (service_id, field_key, label, field_type, required, placeholder, help_text, options, sort_order)
SELECT s.id, f.field_key, f.label, f.field_type, f.required, f.placeholder, f.help_text, f.options, f.sort_order
FROM doc_services s
JOIN (
    SELECT 'applicant_name' AS field_key, 'Applicant / firm name' AS label, 'TEXT' AS field_type, TRUE AS required, 'Exactly as on PAN' AS placeholder, NULL AS help_text, NULL AS options, 10 AS sort_order
    UNION ALL SELECT 'pan_number', 'PAN number', 'TEXT', TRUE, 'ABCDE1234F', 'PAN of the person or firm', NULL, 20
    UNION ALL SELECT 'address', 'Address', 'TEXTAREA', TRUE, 'Door no., street, area', NULL, NULL, 40
    UNION ALL SELECT 'city', 'City', 'TEXT', TRUE, NULL, NULL, NULL, 50
    UNION ALL SELECT 'state', 'State', 'TEXT', TRUE, NULL, NULL, NULL, 60
    UNION ALL SELECT 'pincode', 'PIN code', 'NUMBER', TRUE, '422001', NULL, NULL, 70
) f;

-- Business type (not needed for the individual DSC).
INSERT INTO doc_service_fields (service_id, field_key, label, field_type, required, options, sort_order)
SELECT s.id, 'firm_type', 'Type of firm', 'SELECT', TRUE,
       'Proprietorship\nPartnership\nLLP\nPrivate Limited\nPublic Limited\nIndividual', 30
FROM doc_services s WHERE s.code <> 'DSC_CLASS3';

-- Existing IEC is needed by everything except a brand new IEC and the DSC.
INSERT INTO doc_service_fields (service_id, field_key, label, field_type, required, placeholder, help_text, sort_order)
SELECT s.id, 'iec_number', 'IEC number', 'TEXT', TRUE, '10-digit IEC', 'Found on your IEC certificate', 15
FROM doc_services s WHERE s.code NOT IN ('IEC_NEW', 'DSC_CLASS3', 'FSSAI_NEW');

-- Document specific fields.
INSERT INTO doc_service_fields (service_id, field_key, label, field_type, required, placeholder, help_text, options, sort_order)
SELECT s.id, f.field_key, f.label, f.field_type, f.required, f.placeholder, f.help_text, f.options, f.sort_order
FROM doc_services s
JOIN (
    SELECT 'IEC_NEW' AS code, 'date_of_birth' AS field_key, 'Date of birth / incorporation' AS label, 'DATE' AS field_type, TRUE AS required, NULL AS placeholder, NULL AS help_text, NULL AS options, 80 AS sort_order
    UNION ALL SELECT 'IEC_NEW', 'bank_name', 'Bank name', 'TEXT', TRUE, 'e.g. HDFC Bank', NULL, NULL, 90
    UNION ALL SELECT 'IEC_NEW', 'ifsc_code', 'Bank IFSC code', 'TEXT', TRUE, 'HDFC0001234', 'Account details are collected securely by support by email', NULL, 100
    UNION ALL SELECT 'IEC_MODIFY', 'change_requested', 'What should be changed?', 'TEXTAREA', TRUE, 'Describe the change in detail', NULL, NULL, 80
    UNION ALL SELECT 'DSC_CLASS3', 'date_of_birth', 'Date of birth', 'DATE', TRUE, NULL, NULL, NULL, 15
    UNION ALL SELECT 'DSC_CLASS3', 'usb_token', 'USB token', 'SELECT', TRUE, NULL, 'A USB token is needed to store the DSC', 'I need a new USB token\nI already have a USB token', 80
    UNION ALL SELECT 'ICEGATE_REG', 'dsc_available', 'Do you have a Class-3 DSC?', 'SELECT', TRUE, NULL, 'We can arrange one if not', 'Yes\nNo - please arrange one', 80
    UNION ALL SELECT 'ICEGATE_UPDATE', 'change_requested', 'What should be updated?', 'TEXTAREA', TRUE, 'Describe the change in detail', NULL, NULL, 80
    UNION ALL SELECT 'AD_CODE', 'bank_name', 'Bank name', 'TEXT', TRUE, 'e.g. State Bank of India', NULL, NULL, 80
    UNION ALL SELECT 'AD_CODE', 'branch', 'Branch', 'TEXT', TRUE, NULL, NULL, NULL, 90
    UNION ALL SELECT 'AD_CODE', 'port_of_registration', 'Port of registration', 'TEXT', TRUE, 'e.g. Nhava Sheva (JNPT)', NULL, NULL, 100
    UNION ALL SELECT 'BANK_INCENTIVE', 'bank_name', 'Bank name', 'TEXT', TRUE, NULL, NULL, NULL, 80
    UNION ALL SELECT 'BANK_INCENTIVE', 'scheme', 'Incentive scheme', 'SELECT', TRUE, NULL, NULL, 'RoDTEP\nRoSCTL\nDuty Drawback\nMore than one', 90
    UNION ALL SELECT 'DGFT_IEC_FILING', 'filing_type', 'Filing required', 'SELECT', TRUE, NULL, NULL, 'Annual IEC update\nAmendment\nOther', 80
    UNION ALL SELECT 'DGFT_IEC_FILING', 'filing_notes', 'Details', 'TEXTAREA', FALSE, 'Anything we should know', NULL, NULL, 90
    UNION ALL SELECT 'APEDA_NEW', 'products', 'Products you export', 'TEXTAREA', TRUE, 'e.g. Pomegranate, Onion, Banana', NULL, NULL, 80
    UNION ALL SELECT 'APEDA_AMEND', 'rcmc_number', 'Existing RCMC number', 'TEXT', TRUE, NULL, NULL, NULL, 80
    UNION ALL SELECT 'APEDA_AMEND', 'change_requested', 'What should be changed?', 'TEXTAREA', TRUE, NULL, NULL, NULL, 90
    UNION ALL SELECT 'APEDA_RENEW', 'rcmc_number', 'Existing RCMC number', 'TEXT', TRUE, NULL, NULL, NULL, 80
    UNION ALL SELECT 'APEDA_RENEW', 'rcmc_expiry', 'RCMC expiry date', 'DATE', TRUE, NULL, NULL, NULL, 90
    UNION ALL SELECT 'PORT_KYC', 'port_name', 'Port / terminal', 'TEXT', TRUE, 'e.g. JNPT, Mundra', NULL, NULL, 80
    UNION ALL SELECT 'APEDA_SPICE_NEW', 'products', 'Spices you export', 'TEXTAREA', TRUE, NULL, NULL, NULL, 80
    UNION ALL SELECT 'FSSAI_NEW', 'fssai_type', 'Licence type', 'SELECT', TRUE, NULL, NULL, 'Basic registration\nState licence\nCentral licence', 80
    UNION ALL SELECT 'FSSAI_NEW', 'business_activity', 'Business activity', 'SELECT', TRUE, NULL, NULL, 'Exporter\nManufacturer\nTrader\nStorage / warehouse', 90
    UNION ALL SELECT 'FSSAI_NEW', 'products', 'Food products', 'TEXTAREA', TRUE, NULL, NULL, NULL, 100
) f ON f.code = s.code;
