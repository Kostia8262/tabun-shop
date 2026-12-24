#!/usr/bin/env bash
# Викатка тестового стенду TABUN і перевірка сторінок — одним ssh-заходом (масові перевірки — з сервера, не сотнею curl ззовні).
#   bash .claude/skills/tabun-ship/scripts/check-stand.sh [--no-deploy] [/шлях …]
# Спершу коміт має бути в origin/master: сервер тягне master з GitHub сам.
# curl іде на 127.0.0.1:3021 з x-forwarded-proto: https — так, як ходить LiteSpeed (без заголовка 24.12 не ловився 500 EPROTO).
set -euo pipefail
DEPLOY=1
if [ "${1:-}" = "--no-deploy" ]; then DEPLOY=0; shift; fi
PAGES="${*:-/ /catalog /product/kviten /product/kvitkovyi-kin /faq /track /cart /checkout /en /en/catalog /admin /sitemap.xml}"

REMOTE='set -e; A=/var/www/tabun-app'
[ "$DEPLOY" = 1 ] && REMOTE="$REMOTE; /usr/local/sbin/tabun-deploy 2>&1 | tail -4"
REMOTE="$REMOTE; echo \"commit: \$(git -C \$A/repo log --oneline -1)\"; for u in $PAGES; do printf '%s %s\n' \"\$(curl -s -o /dev/null -w '%{http_code}' -H 'x-forwarded-proto: https' http://127.0.0.1:3021\$u)\" \"\$u\"; done"

ssh root@62.72.21.71 "$REMOTE"
