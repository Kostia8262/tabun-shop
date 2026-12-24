#!/usr/bin/env bash
# Ручна викатка (запасний шлях). Основний — push у master на GitHub, далі GitHub Actions.
# Сервер сам тягне master з GitHub, тож спершу запуште коміт.
set -euo pipefail
ssh root@62.72.21.71 "bash /var/www/tabun-app/deploy-from-git.sh"
