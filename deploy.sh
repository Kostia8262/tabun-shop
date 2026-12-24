#!/usr/bin/env bash
# Викатка тестового стенду TABUN на https://tabun.mycomputer.education
# Запуск з папки web:  bash deploy.sh
# Збирає на сервері з вихідників (Linux), кладе standalone у current/, перезапускає pm2 tabun-shop (127.0.0.1:3021).
# Дані замовлень — /var/www/tabun-app/data (поза кодом, викатка їх не чіпає).
set -euo pipefail
HOST="root@62.72.21.71"
APP=/var/www/tabun-app
cd "$(dirname "$0")"

tar --exclude=node_modules --exclude=.next --exclude=data --exclude='.env*' -czf /tmp/tabun-src.tgz \
  package.json package-lock.json next.config.ts tsconfig.json postcss.config.mjs ecosystem.config.cjs src public
scp -q /tmp/tabun-src.tgz "$HOST:/tmp/tabun-src.tgz"
rm -f /tmp/tabun-src.tgz

ssh "$HOST" "bash -s" <<'REMOTE'
set -euo pipefail
APP=/var/www/tabun-app
mkdir -p $APP/src-build $APP/data
chmod 700 $APP/data
rm -rf $APP/src-build/src $APP/src-build/public
tar -xzf /tmp/tabun-src.tgz -C $APP/src-build && rm /tmp/tabun-src.tgz
cd $APP/src-build
npm ci --no-audit --no-fund --loglevel=error
NEXT_TELEMETRY_DISABLED=1 NODE_OPTIONS=--max-old-space-size=1024 nice -n 10 npx next build > $APP/build.log 2>&1 || { tail -40 $APP/build.log; exit 1; }
rm -rf $APP/next && cp -r .next/standalone $APP/next && cp -r .next/static $APP/next/.next/static && cp -r public $APP/next/public
[ -d $APP/current ] && rm -rf $APP/prev && mv $APP/current $APP/prev
mv $APP/next $APP/current
cp ecosystem.config.cjs $APP/ecosystem.config.cjs
if pm2 describe tabun-shop >/dev/null 2>&1; then pm2 reload $APP/ecosystem.config.cjs --update-env; else pm2 start $APP/ecosystem.config.cjs && pm2 save; fi
sleep 3
curl -s -o /dev/null -w 'local %{http_code}\n' http://127.0.0.1:3021/
REMOTE
