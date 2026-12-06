#!/usr/bin/env bash
# Non-destructive backup integrity check. This validates gzip and confirms the
# SQL dump references expected app tables; it does NOT perform a restore test.
set -euo pipefail
BACKUP_DIR="${BACKUP_DIR:-/var/backups/expotrade-live}"
LATEST="${1:-$(ls -1t "$BACKUP_DIR"/expotrade_live_*.sql.gz 2>/dev/null | head -n 1 || true)}"
[[ -n "$LATEST" && -f "$LATEST" ]] || { echo "No expotrade_live backup found." >&2; exit 2; }
gzip -t "$LATEST"
for table in users subscription_plans market_rates calculations payments flyway_schema_history; do
  if ! gzip -cd "$LATEST" | grep -Fq "\`$table\`"; then
    echo "Expected table not found in backup: $table" >&2
    exit 1
  fi
done
echo "Backup archive integrity and expected table names verified: $LATEST"
echo "Note: this is not a restore rehearsal. Test restores only in a separately provisioned scratch schema."
