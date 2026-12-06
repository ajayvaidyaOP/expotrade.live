# Native deployment reference

The production topology is **React/Vite static assets on Nginx → Spring Boot on loopback `127.0.0.1:8084` → MySQL 8 database `expotrade_live`**. It uses systemd and the existing host Nginx, with no Docker. The backend source is under `backend/src`; the root Gradle wrapper/build is `backend/gradlew` / `backend/build.gradle`. The frontend build is in `frontend/`.

Use the root [DEPLOY.md](../DEPLOY.md) for the exact Ubuntu VPS runbook, MySQL provisioning SQL, systemd unit, isolated Nginx vhost, TLS, admin bootstrap, test-mode payment configuration, and safety checks.

## Isolation and safety requirements

- Do not use or modify the existing production database named `expotrade`. The app's production guard requires `DB_URL` to target only `expotrade_live` on local MySQL and `DB_USERNAME=expotrade_live_app`.
- The dedicated MySQL user must not be root and should have privileges scoped only to `expotrade_live.*`.
- Do not import `freshmcalc-current-backup.sql`, generated sample data, or another application's data without explicit authorization.
- The backend is bound to loopback port 8084 by `application-prod.yml`; only Nginx should be public. Do not add or replace Nginx sites blindly; check `nginx -T`, `nginx -t`, and the live domain owner before enabling the dedicated vhost.
- Do not run the API as root. The repository can live at `/root/expotrade.live`, but copy the jar to the service-owned `/opt/expotrade-live` runtime directory and serve frontend files from `/var/www/expotrade.live`.
- Environment secrets belong in `/etc/expotrade-live/expotrade-live.env` with restrictive permissions. Never check them in or write them to logs.
- Razorpay defaults to test mode. Production guard rejects wildcard CORS, unsafe bootstrap passwords, reset-link disclosure, incorrect database targets, and live mode without live API credentials.

## Migration behavior

Flyway's ordered MySQL scripts are in `backend/src/main/resources/db/migration/`. `ddl-auto` is `validate`, not schema creation. First boot applies migrations only to the JDBC-selected schema; independently verify `DB_URL` and take a backup of `expotrade_live` before booting or upgrading. Never manually re-run/import migrations into `expotrade`, and do not change an already applied migration. Add a new sequential migration for future changes.

The bundled SQL file is a backup artifact and is **not** an installation seed. Do not import it unless the owner explicitly authorizes the source and target.

## Backup/restore controls

Back up only the isolated `expotrade_live` database with MySQL `mysqldump`, `--single-transaction`, gzip and an off-host copy. Restoration rehearsals must use a disposable scratch database; production restores require a separate reviewed procedure. Never use generic restore commands with a user-supplied database name. `DEPLOY.md` documents the guarded workflow.

## Readiness still requiring environment access

Frontend TypeScript build, production bundle and unit tests can run in the repository. Backend Gradle tests require Java 21; migration validation requires MySQL 8. Actual TLS/domain conflict checks, systemd startup, SMTP delivery and Razorpay sandbox tests need the VPS and explicitly approved credentials. Do not represent these operational checks as completed until executed there.
