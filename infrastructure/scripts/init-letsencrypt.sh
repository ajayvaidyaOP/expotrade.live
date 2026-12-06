#!/usr/bin/env bash
# Obtain a certificate via the already-running host Nginx webroot. This script
# does not edit Nginx configuration or reload/restart any existing service.
set -euo pipefail
DOMAIN="${1:-expotrade.live}"
EMAIL="${2:-}"
[[ "$DOMAIN" == "expotrade.live" ]] || { echo "This deployment is pinned to expotrade.live; refusing other domains." >&2; exit 2; }
[[ -n "$EMAIL" ]] || { echo "Usage: $0 expotrade.live contact-email" >&2; exit 2; }
[[ -d /var/www/letsencrypt ]] || { echo "Create /var/www/letsencrypt and configure the ACME webroot location first." >&2; exit 2; }
certbot certonly --webroot -w /var/www/letsencrypt --email "$EMAIL" --agree-tos --no-eff-email -d expotrade.live -d www.expotrade.live
