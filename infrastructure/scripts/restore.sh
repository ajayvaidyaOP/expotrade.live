#!/usr/bin/env bash
# Explicit, destructive restore into ExpoTrade Live's own schema only.
# Never use this script with the unrelated production database `expotrade`.
set -euo pipefail
FILE="${1:-}"
CONFIRM="${2:-}"
[[ "$CONFIRM" == "--confirm-expotrade-live" ]] || { echo "Usage: $0 /path/to/expotrade_live_YYYYMMDD_HHMMSS.sql.gz --confirm-expotrade-live" >&2; exit 2; }
[[ -f "$FILE" ]] || { echo "Backup file not found: $FILE" >&2; exit 2; }
[[ "$FILE" == *expotrade_live_*.sql.gz ]] || { echo "Refusing backup files not clearly named for expotrade_live." >&2; exit 2; }
gzip -t "$FILE"
MYSQL_CNF="${MYSQL_CNF:-/root/.my.cnf}"
[[ -r "$MYSQL_CNF" && "$(stat -c '%a' "$MYSQL_CNF")" == "600" ]] || { echo "MYSQL_CNF must be readable and mode 0600." >&2; exit 2; }
echo "WARNING: importing this SQL will replace matching table data in expotrade_live. It will not create/drop a database."
read -r -p 'Type RESTORE expotrade_live to continue: ' ack
[[ "$ack" == "RESTORE expotrade_live" ]] || { echo "Cancelled."; exit 1; }
gzip -cd "$FILE" | mysql --defaults-extra-file="$MYSQL_CNF" --database=expotrade_live
echo "Import completed into expotrade_live. Check migration status and application health before reopening traffic."
