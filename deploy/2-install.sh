#!/bin/bash
# Installs the app, or replaces it with this version. Words and settings are kept.
set -euo pipefail
cd "$(dirname "$0")"
base=/var/www/learnlingo

if ! systemctl cat learnlingo.service >/dev/null 2>&1 && ss -ltnH | awk '{print $4}' | grep -q ':3100$'; then
  echo "Port 3100 is already in use. Nothing was changed."; exit 1
fi
id learnlingo >/dev/null 2>&1 || useradd --system --user-group --home-dir "$base" --no-create-home --shell /usr/sbin/nologin learnlingo
install -d -m 755 "$base" "$base/acme"
install -d -m 700 -o learnlingo -g learnlingo "$base/data"

rm -rf "$base/app.new"
cp -r app "$base/app.new"
chown -R root:root "$base/app.new"
chmod -R u=rwX,go=rX "$base/app.new"

if [ ! -f "$base/.env" ]; then
  install -m 640 -g learnlingo /dev/null "$base/.env"
  cat > "$base/.env" <<'ENV'
HOST=127.0.0.1
PORT=3100
DATABASE_PATH=/var/www/learnlingo/data/learn-lingo.db
WEB_DIR=/var/www/learnlingo/app/web
ADMIN_PASSWORD_HASH=
ENV
fi
if ! grep -q '^ADMIN_PASSWORD_HASH=scrypt:' "$base/.env"; then
  echo "Choose the admin password (10 characters or more). Nothing shows while you type."
  /usr/bin/node "$base/app.new/server/dist/set-password.js" "$base/.env"
fi

systemctl stop learnlingo.service 2>/dev/null || true
rm -rf "$base/app"
mv "$base/app.new" "$base/app"
install -m 644 learnlingo.service /etc/systemd/system/learnlingo.service
systemctl daemon-reload
systemctl enable --quiet learnlingo.service
systemctl start learnlingo.service

for _ in $(seq 20); do
  if curl -fs -o /dev/null http://127.0.0.1:3100/api/ping; then
    echo "OK: the app is running"
    ss -ltnp | grep ':3100 '
    systemctl show learnlingo.service -p MemoryCurrent
    exit 0
  fi
  sleep 1
done
echo "The app did not answer. Its log:"; journalctl -u learnlingo.service -n 30 --no-pager; exit 1
