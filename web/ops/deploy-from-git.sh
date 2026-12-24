#!/usr/bin/env bash
# Лежить на сервері як /var/www/tabun-app/deploy-from-git.sh (копія тут — для історії й нового сервера).
# Його викликає ключ GitHub Actions (forced command) і ручна викатка: тягне master з GitHub і збирає реліз.
set -euo pipefail
APP=/var/www/tabun-app
REPO=$APP/repo
URL=https://github.com/Kostia8262/tabun-shop.git
exec > >(tee -a "$APP/deploy.log") 2>&1
echo "=== $(date '+%F %T') deploy (requested: ${SSH_ORIGINAL_COMMAND:-manual})"
[ -d "$REPO/.git" ] || git clone -q "$URL" "$REPO"
git -C "$REPO" fetch -q origin master
git -C "$REPO" reset -q --hard origin/master
echo "commit $(git -C "$REPO" log --oneline -1)"
exec bash "$REPO/web/ops/build-release.sh"
