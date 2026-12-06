# ExpoTrade Live — native Ubuntu deployment

This runbook deploys the existing app (React/Vite + Spring Boot + MySQL 8) without Docker. It is designed to coexist with other applications on the VPS: it creates a dedicated `expotrade-live` systemd unit, binds Spring Boot only to `127.0.0.1:8084`, serves the built SPA from `/var/www/expotrade.live`, and provides a separate Nginx virtual-host file. It does **not** edit existing sites or services.

> **Database safety:** never connect this app to the existing `expotrade` database. Use only `expotrade_live` and the dedicated `expotrade_live_app` user. Do not import `freshmcalc-current-backup.sql` or any sample/backup data without explicit authorization. Flyway applies the existing versioned migrations to the new database only.

## 1. Audit the VPS first (do not overwrite anything)

Log in as root, inspect current Nginx and ports, and confirm whether the domain is already configured:

```bash
nginx -T 2>&1 | less
nginx -T 2>&1 | grep -nE 'server_name .*expotrade\.live|listen .*(:)?(80|443)'
ss -ltnp
systemctl list-units --type=service --state=running
```

If `expotrade.live` is already served by another site, stop here and coordinate routing; do not enable a duplicate `server_name`. Confirm DNS A/AAAA records for `expotrade.live` and `www.expotrade.live` point to this VPS. The existing Nginx listener remains the only public listener; the API must not be exposed publicly on 8084.

Install/verify Java 21, Node.js 22, MySQL 8 client/server, Nginx, Git, rsync, and gzip using the VPS owner's approved package source. Check the currently installed MySQL before any provisioning. Do not run a database restore/import or touch `expotrade`.

## 2. Provision the isolated database

Generate a long random password and keep it in a password manager. Use a MySQL administrative session (`sudo mysql`) and substitute that password in the statements below; create only the new schema/user:

```sql
CREATE DATABASE IF NOT EXISTS expotrade_live
  CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
CREATE USER IF NOT EXISTS 'expotrade_live_app'@'127.0.0.1' IDENTIFIED BY 'REPLACE_WITH_UNIQUE_RANDOM_PASSWORD';
GRANT ALL PRIVILEGES ON expotrade_live.* TO 'expotrade_live_app'@'127.0.0.1';
FLUSH PRIVILEGES;
```

`GRANT` is scoped to `expotrade_live.*`; do not grant global privileges. If this account already exists, inspect its grants rather than resetting credentials blindly. Verify explicitly:

```sql
SHOW DATABASES LIKE 'expotrade_live';
SHOW GRANTS FOR 'expotrade_live_app'@'127.0.0.1';
```

Do not select or alter the `expotrade` database.

## 3. Build from the checked-out project

The checkout is expected at `/root/expotrade.live`. Keep it owned by root; do not run the Java process as root. Build from the intended branch/commit (do not change branches as part of an update):

```bash
cd /root/expotrade.live/frontend
npm ci
npm run build
npm test

cd /root/expotrade.live/backend
./gradlew clean test bootJar
```

The Spring build requires a JDK 21 toolchain. Resolve any build/test failures before deploying. The checked-in frontend build can deploy without Docker.

## 4. Install the app runtime and secrets

```bash
useradd --system --home /var/lib/expotrade-live --shell /usr/sbin/nologin expotrade-live 2>/dev/null || true
install -d -o root -g expotrade-live -m 0750 /opt/expotrade-live
install -d -o expotrade-live -g expotrade-live -m 0750 /var/lib/expotrade-live /var/log/expotrade-live
install -d -o root -g www-data -m 0755 /var/www/expotrade.live
install -d -o root -g root -m 0700 /etc/expotrade-live
install -m 0600 /root/expotrade.live/infrastructure/expotrade-live.env.example /etc/expotrade-live/expotrade-live.env
openssl rand -base64 48
```

Edit `/etc/expotrade-live/expotrade-live.env` with a secure editor. Set a random `JWT_SECRET`, strong MySQL password, `DB_USERNAME=expotrade_live_app`, the exact local `DB_URL` database `expotrade_live`, a temporary unique admin password (at least 16 characters), and `ADMIN_EMAIL`. Set `APP_PUBLIC_URL=https://expotrade.live`, `CORS_ALLOWED_ORIGINS=https://expotrade.live,https://www.expotrade.live`, and keep `RAZORPAY_TEST_MODE=true`. Keep Razorpay keys empty until test credentials have explicitly been configured; never switch to live mode without explicitly authorized live credentials and successful payment/webhook testing. Keep reset-link logging disabled.

Do not put secrets into shell commands, Git, or logs. Restrict the populated file:

```bash
chown root:expotrade-live /etc/expotrade-live/expotrade-live.env
chmod 0640 /etc/expotrade-live/expotrade-live.env
```

Create an initial database backup before the first startup/migration (see Backups below). The first startup runs Flyway migrations against `expotrade_live`. Inspect status/logs and confirm the app does not mention or connect to `expotrade`.

Copy the current backend jar into the isolated runtime path:

```bash
install -o root -g expotrade-live -m 0640 /root/expotrade.live/backend/build/libs/*.jar /opt/expotrade-live/app.jar
```

Install and start only this service:

```bash
install -m 0644 /root/expotrade.live/infrastructure/systemd/expotrade-live.service /etc/systemd/system/expotrade-live.service
systemctl daemon-reload
systemctl enable --now expotrade-live
systemctl status expotrade-live --no-pager
curl --fail http://127.0.0.1:8084/actuator/health
journalctl -u expotrade-live -n 100 --no-pager
```

## 5. TLS and the separate Nginx vhost

Do not use a command that overwrites the active default site. Obtain a certificate via webroot/standalone only after coordinating with the current Nginx owner. Example webroot flow (the ACME path is exposed by the supplied vhost):

```bash
install -d -o www-data -g www-data /var/www/letsencrypt
install -m 0644 /root/expotrade.live/infrastructure/nginx/expotrade.live.acme.conf.example /etc/nginx/sites-available/expotrade.live
# Only after reviewing nginx -T and confirming no other server owns this domain:
ln -s /etc/nginx/sites-available/expotrade.live /etc/nginx/sites-enabled/expotrade.live
nginx -t && systemctl reload nginx
certbot certonly --webroot -w /var/www/letsencrypt --email you@example.com --agree-tos --no-eff-email -d expotrade.live -d www.expotrade.live
```

After the certificate exists, replace only this new application's temporary config with the full TLS example, and inspect/test the aggregate configuration before reload:

```bash
install -m 0644 /root/expotrade.live/infrastructure/nginx/expotrade.live.conf.example /etc/nginx/sites-available/expotrade.live
nginx -t && systemctl reload nginx
```

If the symlink already exists, inspect it rather than replacing it. The vhost serves SPA routes, proxies the unchanged `/api/v1/...` API to loopback port 8084, and does not bind another Nginx listener. Confirm HTTPS, static assets, CORS, API and health endpoint before allowing users to sign in.

## 6. Admin, email, and payments

After HTTPS is verified, sign in using the first-admin credentials and change/confirm the password. Then remove `ADMIN_PASSWORD` from the env file and restart only `expotrade-live`; the existing admin is not changed. Configure real SMTP details and test a password-reset email. Support sender/domain addresses must be verified before launch.

Razorpay remains in test mode. Test end-to-end checkout, signature verification, webhook signature and duplicate delivery. Live mode is intentionally guarded: the app requires an explicit live key ID and secret and a valid production configuration. Do not enable live payments until formally authorized; configure webhook URL `https://expotrade.live/api/v1/webhooks/razorpay` and verify it with test events first.

## Backups and updates

Take and verify a MySQL backup of **only** `expotrade_live` before each migration/deployment. Example using a root-only MySQL client defaults file with restrictive permissions (never put its password on the command line):

```bash
install -m 0700 -d /var/backups/expotrade-live
# Configure /root/.my.cnf securely for a backup-capable account scoped to expotrade_live.*
mysqldump --defaults-extra-file=/root/.my.cnf --single-transaction --routines --triggers --no-create-db expotrade_live | gzip > /var/backups/expotrade-live/expotrade_live_$(date +%Y%m%d_%H%M%S).sql.gz
gzip -t /var/backups/expotrade-live/expotrade_live_*.sql.gz
```

Backups should be copied off-host and restoration rehearsals must use a separate scratch schema, never `expotrade`. No sample SQL or bundled backup is imported by this runbook.

For an update, pull only the intended commit in the existing checkout, rebuild and re-test, take a fresh backup, stage the jar/static build, then restart only `expotrade-live`. Check `journalctl -u expotrade-live`, `curl -f http://127.0.0.1:8084/actuator/health`, and `curl -I https://expotrade.live/`. Keep the previous jar and static build outside the active paths for rollback. Never run `docker`, `docker compose`, `drop database`, or commands against `expotrade`.

## Current verification caveats

Frontend production build and unit tests are verified in the development workspace. Backend compilation, migrations against MySQL 8, live SMTP, CORS through the existing VPS proxy, and Razorpay checkout cannot be truthfully marked verified until run with JDK 21/MySQL 8 and approved staging credentials. Follow the test output and record those results before a production go-live.
