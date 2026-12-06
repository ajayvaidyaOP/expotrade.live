-- Preserve the exact payment-to-subscription relationship so a refund can
-- revoke only the entitlement unlocked by that payment.
ALTER TABLE subscriptions
    ADD COLUMN source_payment_id BIGINT NULL,
    ADD CONSTRAINT fk_subscriptions_source_payment FOREIGN KEY (source_payment_id) REFERENCES payments(id);

-- MySQL allows many NULLs in a unique index, so no partial-index WHERE clause is needed
-- (PostgreSQL needed one): only non-NULL payment ids must be unique.
CREATE UNIQUE INDEX ux_subscriptions_source_payment
    ON subscriptions(source_payment_id);
