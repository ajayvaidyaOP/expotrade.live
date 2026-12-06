# ExpoTrade Live developer setup

ExpoTrade Live is a React/Vite + TypeScript frontend and Spring Boot 3 / Java 21 API using **MySQL 8**. The current production topology is a dedicated systemd API on `127.0.0.1:8084` with static web assets served by the host Nginx. Deployment is native; Docker is not part of the supported deployment workflow.

## Prerequisites

- Node.js 22 and npm
- JDK 21 (the Gradle wrapper is checked in)
- A local MySQL 8 instance

## Database safety

For local development create a separate schema called `expotrade_live` and a restricted local application user. **Never point this app at the existing `expotrade` database.** Do not import the bundled SQL backup or sample data without the owner's authorization. Flyway applies the app's MySQL migrations at startup to the schema named in `DB_URL`.

## Backend

Copy `backend/.env.example` to an ignored local environment file or export the variables in your shell. Replace placeholders with locally generated secrets and actual local MySQL credentials. Do not commit populated environment files. At minimum configure `DB_URL`, `DB_USERNAME`, `DB_PASSWORD` and a random `JWT_SECRET` (48 random bytes is recommended).

```bash
cd backend
./gradlew test bootRun
```

Local default API port is 8082. Production profile settings are different and intentionally fail closed unless configured; see [DEPLOY.md](../DEPLOY.md).

## Frontend

```bash
cd frontend
npm ci
npm run dev
```

Vite runs at `http://localhost:5173` and proxies `/api` to `http://localhost:8082`. Use these checks before submitting changes:

```bash
npm run build
npm test
npm run lint
```

## Full test/build commands

```bash
(cd frontend && npm ci && npm run build && npm test && npm run lint)
(cd backend && ./gradlew clean test bootJar)
```

A successful frontend build does not certify the backend, migrations or production integrations. Test migrations only against a disposable MySQL 8 schema and run staging SMTP/Razorpay/TLS checks before production.
