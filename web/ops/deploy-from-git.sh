#!/usr/bin/env bash
# Лежить на сервері як /usr/local/sbin/tabun-deploy (root, 755); копія тут — для історії й нового сервера.
# Його викликає раннер GitHub Actions (sudo, лише цей файл) і ручна викатка: тягне master з GitHub і збирає реліз.
# Змінили цей файл — оновіть копію на сервері руками: раннер виконує серверну, а не з репозиторію.
set -euo pipefail
APP=/var/www/tabun-app
REPO=$APP/repo
URL=https://github.com/Kostia8262/tabun-shop.git
exec > >(tee -a "$APP/deploy.log") 2>&1
echo "=== $(date '+%F %T') deploy (requested: ${SUDO_USER:-manual})"
[ -d "$REPO/.git" ] || git clone -q "$URL" "$REPO"
git -C "$REPO" fetch -q origin master
git -C "$REPO" reset -q --hard origin/master
echo "commit $(git -C "$REPO" log --oneline -1)"
exec bash "$REPO/web/ops/build-release.sh"
