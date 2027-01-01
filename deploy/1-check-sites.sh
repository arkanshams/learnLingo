#!/bin/bash
# Changes nothing on the server. Usage: 1-check-sites.sh before|after
cd "$(dirname "$0")" || exit 1
out="sites-${1:?before or after}.txt"
grep -RhoE '^\s*server_name\s+[^;]+' /etc/nginx/sites-enabled/ | sed -E 's/^\s*server_name\s+//' | tr ' ' '\n' \
  | grep '\.' | grep -v '^learnlingo\.' | sort -u | while read -r name; do
  echo "$(curl -s -m 15 -o /dev/null -w '%{http_code}' "https://$name/" </dev/null) $name"
done | tee "$out"
[ "$1" = after ] || exit 0
if diff sites-before.txt sites-after.txt; then echo "OK: same as before"; else echo "DIFFERENT from before"; exit 1; fi
