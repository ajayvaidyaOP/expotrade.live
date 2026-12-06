# ExpoTrade Live

ExpoTrade Live is a fresh-produce export and market-rate application, originally developed as FreshmCalc. This repository contains the existing React/Vite + TypeScript web app, a Spring Boot 3 / Java 21 REST API, MySQL 8 schema migrations, native Capacitor shells, and operations documentation. The business calculation engine, API routes, authentication model, database identifiers and mobile application IDs are intentionally retained.

## Architecture

- **Frontend:** React 18, TypeScript, Vite, React Router, TanStack Query, Capacitor.
- **Backend:** Java 21, Spring Boot, Spring Security/JWT, JPA, Flyway.
- **Database:** MySQL 8 only. Migrations: `backend/src/main/resources/db/migration/`.
- **API:** `/api/v1` (for example, authenticated `GET /api/v1/vessels`).
- **Production:** Nginx serves static assets and proxies API calls to a dedicated Spring service on loopback `127.0.0.1:8084`; systemd manages the service. Native deployment only; do not use Docker.
- **New isolated application database:** `expotrade_live`, using `expotrade_live_app`. Do not use the unrelated live database `expotrade`.

## Repository map

```text
frontend/                         React/Vite app, tests, native wrappers
backend/src/                      Spring Boot app and production migrations
backend/build.gradle              Java build
infrastructure/systemd/           Dedicated systemd service unit
infrastructure/nginx/             Dedicated Nginx vhost example
infrastructure/scripts/           Native build/deploy and MySQL backup tools
infrastructure/expotrade-live.env.example  Safe deployment environment template
docs/                             Setup, API/payment, mobile and readiness notes
DEPLOY.md                         Ubuntu VPS deployment runbook
```

## Local development and verification

Prerequisites: Node.js 22, JDK 21, MySQL 8. Create a disposable local schema named `expotrade_live` and a local user with access only to it. Configure backend variables from `backend/.env.example`; secrets in templates are placeholders and must be generated locally. Never point local app migrations at `expotrade` and never import the bundled backup/sample SQL without explicit authorization.

```bash
cd frontend
npm ci
npm run build
npm test
npm run lint

cd ../backend
./gradlew test bootJar
```

Run backend with `SPRING_PROFILES_ACTIVE` unset for local development and the necessary `DB_*` / `JWT_SECRET` variables configured. Vite serves on port 5173 and proxies `/api` to backend port 8082 by default. For the production profile, the application requires the isolated schema, dedicated user, 8084 port, exact HTTPS CORS origins and secure secrets; see `DEPLOY.md`.

## Deployment

Follow [DEPLOY.md](DEPLOY.md), not old container-based notes. It describes non-disruptive coexistence with other VPS applications, separate systemd and Nginx configuration, MySQL provisioning, TLS, backup and release procedures. Inspect `nginx -T` before enabling any new virtual host. No existing site, service, database or port listener should be replaced.

## Security and release gates

- Production startup fails closed for weak/missing JWT and DB secrets, incorrect schema/user, wildcard/unapproved CORS, reset-link disclosure, known bootstrap passwords, and live Razorpay mode without explicitly configured live credentials.
- Razorpay stays in test mode by default.
- Frontend typecheck/build and tests can be verified in this workspace. Backend build/tests require JDK 21; schema migration/integration testing requires MySQL 8; domain/TLS/systemd/SMTP/payment checks need the actual staging VPS and approved credentials.
- The included `freshmcalc-current-backup.sql` is not an install seed. Do not import it unless authorized.

See [docs/production-readiness.md](docs/production-readiness.md), [docs/mobile-apps.md](docs/mobile-apps.md), [docs/razorpay.md](docs/razorpay.md), and [docs/export-documents.md](docs/export-documents.md).
