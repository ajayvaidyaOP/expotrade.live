#!/usr/bin/env bash
# Renew certificates using host certbot; reload the existing Nginx only when
# certbot successfully deploys a renewed cert. Does not restart other services.
set -euo pipefail
command -v certbot >/dev/null || { echo "certbot is required." >&2; exit 1; }
certbot renew --deploy-hook 'nginx -t && systemctl reload nginx'
