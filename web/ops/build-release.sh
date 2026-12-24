#!/usr/bin/env bash
# Збирає реліз з /var/www/tabun-app/repo/web і перемикає pm2 tabun-shop. Викликається з deploy-from-git.sh.
# Дані (/var/www/tabun-app/data) і секрети (/var/www/tabun-app/.env) викатка не чіпає.
set -euo pipefail
APP=/var/www/tabun-app
SRC=$APP/repo/web
exec 9>"$APP/deploy.lock"
flock -w 1200 9 || { echo "інша викатка ще йде"; exit 1; }

# NEXT_PUBLIC_* вшиваються в код під час збірки — тому .env читаємо і тут, а не лише в pm2
if [ -f "$APP/.env" ]; then while IFS= read -r line; do export "$line"; done < <(grep -E "^NEXT_PUBLIC_[A-Z0-9_]+=" "$APP/.env" | tr -d "\r\"'"); fi

cd "$SRC"
npm ci --no-audit --no-fund --loglevel=error
NEXT_TELEMETRY_DISABLED=1 NODE_OPTIONS=--max-old-space-size=1024 nice -n 10 npx next build > "$APP/build.log" 2>&1 || { tail -40 "$APP/build.log"; exit 1; }

rm -rf "$APP/next"
cp -r .next/standalone "$APP/next"
cp -r .next/static "$APP/next/.next/static"
cp -r public "$APP/next/public"
mkdir -p "$APP/data" && chmod 700 "$APP/data"
[ -d "$APP/current" ] && rm -rf "$APP/prev" && mv "$APP/current" "$APP/prev"
mv "$APP/next" "$APP/current"
cp ecosystem.config.cjs "$APP/ecosystem.config.cjs"
if pm2 describe tabun-shop >/dev/null 2>&1; then pm2 reload "$APP/ecosystem.config.cjs" --update-env; else pm2 start "$APP/ecosystem.config.cjs" && pm2 save; fi

for i in 1 2 3 4 5 6 7 8 9 10; do
  code=$(curl -s -o /dev/null -w '%{http_code}' http://127.0.0.1:3021/ || true)
  [ "$code" = 200 ] && { echo "OK: 127.0.0.1:3021 → 200"; exit 0; }
  sleep 2
done
echo "ПОМИЛКА: сайт не відповів 200 ($code) — повертаю попередній реліз"
if [ -d "$APP/prev" ]; then rm -rf "$APP/broken"; mv "$APP/current" "$APP/broken"; mv "$APP/prev" "$APP/current"; pm2 reload "$APP/ecosystem.config.cjs" --update-env; fi
exit 1
