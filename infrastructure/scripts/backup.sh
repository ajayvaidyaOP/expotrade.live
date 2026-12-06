#!/usr/bin/env bash
# Consistent logical backup of the isolated ExpoTrade Live MySQL schema only.
# Configure MYSQL_CNF as a root-owned mode-0600 MySQL defaults file.
set -euo pipefail
DB_NAME="${DB_NAME:-expotrade_live}"
BACKUP_DIR="${BACKUP_DIR:-/var/backups/expotrade-live}"
MYSQL_CNF="${MYSQL_CNF:-/root/.my.cnf}"
[[ "$DB_NAME" == "expotrade_live" ]] || { echo "Refusing to back up anything except expotrade_live." >&2; exit 2; }
[[ -r "$MYSQL_CNF" ]] || { echo "Missing readable MySQL defaults file: $MYSQL_CNF" >&2; exit 2; }
[[ "$(stat -c '%a' "$MYSQL_CNF")" == "600" ]] || { echo "MySQL defaults file must have mode 0600." >&2; exit 2; }
install -d -m 0700 "$BACKUP_DIR"
ts="$(date -u +%Y%m%d_%H%M%S)"
out="$BACKUP_DIR/expotrade_live_${ts}.sql.gz"
tmp="$out.tmp"
trap 'rm -f "$tmp"' EXIT
mysqldump --defaults-extra-file="$MYSQL_CNF" --single-transaction --routines --triggers --no-create-db "$DB_NAME" | gzip -c > "$tmp"
gzip -t "$tmp"
mv "$tmp" "$out"
trap - EXIT
chmod 0600 "$out"
echo "Backup created: $out"
find "$BACKUP_DIR" -maxdepth 1 -type f -name 'expotrade_live_*.sql.gz' -mtime +14 -delete
