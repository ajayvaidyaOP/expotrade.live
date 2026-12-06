#!/usr/bin/env bash
# Build/deploy the current checkout to its isolated native systemd/Nginx paths.
# Does not pull/switch branches, execute migrations manually, or touch other apps.
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
SERVICE="expotrade-live"
JAR_SRC="$ROOT/backend/build/libs/expotrade-live-backend-1.0.0.jar"
JAR_DST="/opt/expotrade-live/app.jar"
WEB_DST="/var/www/expotrade.live"
BACKUP_DIR="${BACKUP_DIR:-/var/backups/expotrade-live}"

[[ "$(id -u)" -eq 0 ]] || { echo "Run as root after reviewing the checkout and taking a DB backup." >&2; exit 2; }
[[ -d "$ROOT/.git" ]] || { echo "Not a Git checkout: $ROOT" >&2; exit 2; }
LATEST_BACKUP="$(ls -1t "$BACKUP_DIR"/expotrade_live_*.sql.gz 2>/dev/null | head -n 1 || true)"
[[ -n "$LATEST_BACKUP" ]] || { echo "No database backup found; run infrastructure/scripts/backup.sh first." >&2; exit 2; }
[[ "$(find "$LATEST_BACKUP" -mmin -1440 -print -quit)" == "$LATEST_BACKUP" ]] || { echo "Most recent database backup is older than 24h." >&2; exit 2; }
gzip -t "$LATEST_BACKUP"

cd "$ROOT/frontend"
npm ci
npm run build
npm test
cd "$ROOT/backend"
./gradlew clean test bootJar
[[ -f "$JAR_SRC" ]] || { echo "Expected Spring Boot jar missing: $JAR_SRC" >&2; exit 1; }

install -d -o root -g expotrade-live -m 0750 /opt/expotrade-live
install -d -o root -g www-data -m 0755 "$WEB_DST"
RELEASE_ID="$(date -u +%Y%m%d_%H%M%S)"
WEB_BACKUP="${WEB_DST}.previous.${RELEASE_ID}"
cp -a "$JAR_DST" "$JAR_DST.previous" 2>/dev/null || true
if [[ -f "$WEB_DST/index.html" ]]; then cp -a "$WEB_DST" "$WEB_BACKUP"; fi
install -o root -g expotrade-live -m 0640 "$JAR_SRC" "$JAR_DST.new"
mv -f "$JAR_DST.new" "$JAR_DST"
rsync -a --delete "$ROOT/frontend/dist/" "$WEB_DST/"
chown -R root:www-data "$WEB_DST"
find "$WEB_DST" -type d -exec chmod 0755 {} +
find "$WEB_DST" -type f -exec chmod 0644 {} +

if ! systemctl restart "$SERVICE"; then
  echo "Service restart failed; restoring previous jar if available." >&2
  if [[ -f "$JAR_DST.previous" ]]; then
    install -o root -g expotrade-live -m 0640 "$JAR_DST.previous" "$JAR_DST"
    if [[ -d "$WEB_BACKUP" ]]; then rsync -a --delete "$WEB_BACKUP/" "$WEB_DST/"; fi
    systemctl restart "$SERVICE" || true
  fi
  journalctl -u "$SERVICE" -n 100 --no-pager >&2 || true
  exit 1
fi
for _ in $(seq 1 30); do
  if curl -fsS http://127.0.0.1:8084/actuator/health >/dev/null; then
    echo "ExpoTrade Live service is healthy. DB backup used: $LATEST_BACKUP"
    exit 0
  fi
  sleep 2
done
journalctl -u "$SERVICE" -n 100 --no-pager >&2 || true
if [[ -f "$JAR_DST.previous" ]]; then
  echo "Health check failed; rolling back the jar and static files from this release." >&2
  install -o root -g expotrade-live -m 0640 "$JAR_DST.previous" "$JAR_DST"
  if [[ -d "$WEB_BACKUP" ]]; then rsync -a --delete "$WEB_BACKUP/" "$WEB_DST/"; fi
  if systemctl restart "$SERVICE"; then
    curl -fsS http://127.0.0.1:8084/actuator/health >/dev/null || true
  fi
else
  echo "Health check failed and no previous jar exists for rollback." >&2
fi
exit 1
