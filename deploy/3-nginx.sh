#!/bin/bash
# Adds one nginx file for this domain and gets its certificate. Reloads, never restarts.
set -euo pipefail
cd "$(dirname "$0")"
domain=learnlingo.ashams.top
file=/etc/nginx/sites-available/learnlingo
link=/etc/nginx/sites-enabled/learnlingo

nginx -t -q || { echo "nginx already has an error. Nothing was changed."; exit 1; }
apply() {
  ln -sfn "$file" "$link"
  if ! nginx -t; then
    rm -f "$link" "$file"
    echo "The test failed, so the new file was removed. Other sites were not touched."; exit 1
  fi
  systemctl reload nginx
}

if [ ! -f "/etc/letsencrypt/live/$domain/fullchain.pem" ]; then
  cp nginx-http.conf "$file"; apply
  certbot certonly --non-interactive --webroot -w /var/www/learnlingo/acme -d "$domain" --deploy-hook "nginx -t -q && systemctl reload nginx"
fi
cat nginx-http.conf nginx-https.conf > "$file"; apply
sleep 1
curl -sS -o /dev/null -w 'https %{http_code}\n' "https://$domain/"
curl -sS -o /dev/null -w 'http  %{http_code} -> %{redirect_url}\n' "http://$domain/"
