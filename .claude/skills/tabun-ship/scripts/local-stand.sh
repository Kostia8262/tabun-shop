#!/usr/bin/env bash
# Локальний стенд TABUN на збірці standalone — так само, як на сервері (web/ops/build-release.sh).
# Запуск — у фоні (run_in_background), бо сервер лишається в передньому плані:
#   bash .claude/skills/tabun-ship/scripts/local-stand.sh [--port 3061] [--no-build] [--empty-db] [--force] [--dry]
#   bash .claude/skills/tabun-ship/scripts/local-stand.sh --stop [--port 3061]   # погасити СВІЙ стенд за портом
# Вхід в адмінку: http://localhost:<порт>/admin (саме localhost, не 127.0.0.1), пароль — TABUN_STAND_PASS
# або local-stand-pass-1. Дані — копія web/data/shop.db у тимчасовій теці, бойова база не чіпається.
set -euo pipefail

PORT=3061; BUILD=1; DB=copy; DRY=0; FORCE=0; STOP=0
while [ $# -gt 0 ]; do
  case "$1" in
    --port) PORT="$2"; shift 2 ;;
    --no-build) BUILD=0; shift ;;
    --empty-db) DB=empty; shift ;;
    --force) FORCE=1; shift ;;
    --dry) DRY=1; shift ;;
    --stop) STOP=1; shift ;;
    *) echo "невідомий ключ: $1"; exit 2 ;;
  esac
done

WEB="$(cd "$(dirname "$0")/../../../../web" && pwd)"
SA="$WEB/.next/standalone"
winpath() { if command -v cygpath >/dev/null 2>&1; then cygpath -m "$1"; else printf '%s' "$1"; fi; }

# PID, що слухає наш порт (лише свій порт — чужі стенди не гасимо)
port_pid() {
  if command -v netstat >/dev/null 2>&1 && netstat -ano >/dev/null 2>&1; then
    netstat -ano | awk -v p=":$PORT" '$2 ~ p"$" && $4 == "LISTENING" {print $5; exit}'
  else
    lsof -ti "tcp:$PORT" -sTCP:LISTEN 2>/dev/null | head -1
  fi
}
kill_port() {
  local pid; pid="$(port_pid || true)"
  [ -z "$pid" ] && return 0
  echo "гашу свій стенд на :$PORT (PID $pid)"
  if command -v taskkill >/dev/null 2>&1; then taskkill //PID "$pid" //T //F >/dev/null; else kill "$pid"; fi
  sleep 1
}

if [ "$STOP" = 1 ]; then kill_port; exit 0; fi

# Чужа збірка або next dev у тій самій .next ламають next build («Invariant: no direct app page entry»,
# «worker exited 1») — 24–25.12 так падали двічі. Чекаємо чужу збірку до 10 хв, на next dev — зупинка.
node_cmds() { wmic process where "name='node.exe'" get CommandLine 2>/dev/null | tr -d '\r' || ps -eo args 2>/dev/null; }
if [ "$BUILD" = 1 ] && [ "$FORCE" = 0 ]; then
  if node_cmds | grep -a -q "next dev"; then
    echo "СТОП: запущено next dev (можливо, сусідня вкладка в цій самій теці). Список:"
    node_cmds | grep -a "next dev" | cut -c1-160
    echo "Свій — погасіть за PID; чужий — домовтесь із вкладкою або --force, якщо він в іншому проєкті."
    exit 3
  fi
  for i in $(seq 1 40); do
    node_cmds | grep -a -q "next build" || break
    [ "$i" = 1 ] && echo "чекаю, поки закінчиться чужа next build…"
    [ "$i" = 40 ] && { echo "СТОП: чужа next build іде вже 10 хв"; exit 3; }
    sleep 15
  done
fi

STAND="${TABUN_STAND_DIR:-${TMPDIR:-${TEMP:-/tmp}}/tabun-stand-$PORT}"
LOG="$STAND/build.log"
PASS="${TABUN_STAND_PASS:-local-stand-pass-1}"

if [ "$DRY" = 1 ]; then
  echo "web=$WEB"; echo "stand=$(winpath "$STAND")"; echo "port=$PORT build=$BUILD db=$DB"
  echo "listener=$(port_pid || true)"; exit 0
fi

kill_port   # standalone зайнятий своїм же сервером — на Windows копія static падає
mkdir -p "$STAND/data"

if [ "$BUILD" = 1 ]; then
  echo "next build… (лог: $(winpath "$LOG"))"
  ( cd "$WEB" && NEXT_TELEMETRY_DISABLED=1 npm run build >"$LOG" 2>&1 ) || { tail -40 "$LOG"; exit 1; }
  grep -a -E "Compiled|Generating static pages" "$LOG" | tail -2 || true
fi
[ -f "$SA/server.js" ] || { echo "немає $SA/server.js — потрібна збірка (без --no-build)"; exit 1; }

# standalone не містить static і public — без них сторінка без стилів і картинок
rm -rf "$SA/.next/static" "$SA/public"
mkdir -p "$SA/.next"
cp -r "$WEB/.next/static" "$SA/.next/static"
cp -r "$WEB/public" "$SA/public"

rm -f "$STAND/data"/shop.db*
if [ "$DB" = copy ] && [ -f "$WEB/data/shop.db" ]; then
  cp "$WEB/data"/shop.db* "$STAND/data/"
  echo "база: копія web/data/shop.db"
else
  echo "база: порожня (схему створить застосунок)"
fi

HASH="$(cd "$WEB" && node ops/hash-password.mjs "$PASS" | tail -1 | sed 's/^ADMIN_PASSWORD_HASH=//')"
export PORT HOSTNAME=127.0.0.1 NODE_ENV=production
export DATA_DIR="$(winpath "$STAND/data")"
export ADMIN_PASSWORD_HASH="$HASH"
export SITE_URL="http://localhost:$PORT"
export ALLOWED_ORIGINS="localhost:$PORT,127.0.0.1:$PORT"
export NP_CRON_KEY="local-cron-key"
echo "стенд: http://localhost:$PORT  (адмінка /admin, пароль: $PASS)  дані: $DATA_DIR"
cd "$SA"
exec node server.js
