# ExpoTrade Live production-readiness checklist

**This repository is not represented as fully production-certified.** The source and deployment configuration need environment-level validation with JDK 21, MySQL 8, the real VPS/Nginx, a verified SMTP provider and Razorpay test credentials before go-live. Tests run in this development workspace are listed separately from checks that require those external systems.

## Verified code-level checks in the current workspace

- Frontend `npm run build` (TypeScript + Vite production build).
- Frontend `npm test` (25 unit tests in the checked-in Vitest suite).
- Frontend `npm run lint` (passes with existing warnings; see release report).
- Vessel API contract inspected: backend `GET /api/v1/vessels` accepts optional `originPortId` and `destinationPortId`; frontend `listBookable()` calls that endpoint.

## Must be validated in the target environment

- Spring Boot clean build and tests on JDK 21.
- Flyway migrations V1 onward against a fresh, isolated MySQL 8 `expotrade_live` schema; JPA validation and migration rollback/backups.
- Production profile start guard with a service-owned DB user and restrictive credentials.
- Systemd service starts as non-root and binds only to `127.0.0.1:8084`.
- Nginx virtual-host coexistence: inspect existing `nginx -T`, check no duplicate domain owner, validate `nginx -t`, reload only after approval; verify HTTPS, API proxy, SPA fallback and upload limit.
- SMTP password reset and secret redaction/log review.
- Razorpay sandbox checkout, signature and webhook idempotency; no live mode until explicitly approved.
- Off-host backup plus a restore rehearsal in a disposable scratch schema; never use `expotrade` as test target.
- Android/iOS signing, store metadata and any platform purchase compliance review.

## Production hard requirements

- MySQL 8 only. Configure `DB_URL` to local MySQL schema `expotrade_live`; user must be exactly `expotrade_live_app`. Never connect to or alter the unrelated `expotrade` database. Do not import the bundled `.sql` backup or sample rows without authorization.
- Generate a high-entropy `JWT_SECRET`; database password must be strong. Keep environment file root-owned and mode-restricted. No secrets in source or logs.
- Set `APP_PUBLIC_URL=https://expotrade.live`, exact CORS origins (`https://expotrade.live` and optionally `https://www.expotrade.live`), `APP_MAIL_EXPOSE_RESET_LINK=false`, and strong temporary bootstrap admin password. Remove it after initial admin creation.
- Razorpay remains `RAZORPAY_TEST_MODE=true` until live keys are explicitly authorized and verified.
- Use a dedicated `expotrade-live` systemd service and Nginx virtual host only. Do not use Docker or overwrite existing sites/services.

Detailed instructions and boundaries: [DEPLOY.md](../DEPLOY.md). Do not mark this checklist complete without retaining the actual build, migration, health, backup, TLS and integration-test evidence.
