#!/usr/bin/env bash
# Dev-стенд TABUN (next dev з гарячим перезавантаженням) в окремому worktree від свіжого origin/master,
# щоб не чіпати спільне дерево, де працює сусідня вкладка.
#   bash .claude/skills/tabun-ship/scripts/dev-worktree.sh up   [--name designer] [--port 3117] [--no-dev]   # run_in_background
#   bash .claude/skills/tabun-ship/scripts/dev-worktree.sh down [--name designer] [--port 3117]
#   bash .claude/skills/tabun-ship/scripts/dev-worktree.sh stop [--name designer] [--port 3117]   # лише погасити next
#   bash .claude/skills/tabun-ship/scripts/dev-worktree.sh status [--name designer] [--port 3117]
# stop: гасить СВІЙ next за портом, worktree і правки лишаються (сусідня вкладка просить памʼять — це, а не down;
#       знову підняти — up з тим самим --name). 25.12 стенд гасили на прохання вкладки двічі.
# up: git fetch → worktree <основне дерево>/_wt/<name> (detached origin/master; є — бере як є) → junction
#     web/node_modules на node_modules основного дерева → next dev на порту (вхід в адмінку — пароль admin,
#     бо без ADMIN_PASSWORD_HASH і не в production так пускає src/lib/auth.ts).
# down: гасить СВІЙ next dev за портом разом із батьківським процесом next, знімає junction (до видалення
#       теки — щоб не зачепити node_modules основного дерева), перевіряє, що в worktree не лишилось DEBUG-LOCAL
#       і незакомічених правок (зокрема нових файлів — remove --force знищив би їх), і прибирає worktree.
#       Незакомічене — СТОП, нічого не видаляє.
# Worktree — тільки на D:: junction node_modules між C: і D: Next не резолвить (24.12, перша спроба в scratchpad).
set -euo pipefail

CMD="${1:-}"; shift || true
NAME=dev; PORT=3117; DEV=1
while [ $# -gt 0 ]; do
  case "$1" in
    --name) NAME="$2"; shift 2 ;;
    --port) PORT="$2"; shift 2 ;;
    --no-dev) DEV=0; shift ;;
    *) echo "невідомий ключ: $1"; exit 2 ;;
  esac
done

REPO="$(cd "$(dirname "$0")/../../../.." && pwd)"
MAIN="$(git -C "$REPO" worktree list --porcelain | sed -n '1s/^worktree //p')"   # основне дерево (скрипт може лежати і в worktree)
WT="$MAIN/_wt/$NAME"   # усі тимчасові копії — в одній теці всередині проєкту (власник 02.01.2027), _wt/ у .gitignore
win() { cygpath -w "$1"; }

port_pid() { netstat -ano | awk -v p=":$PORT" '$2 ~ p"$" && $4 == "LISTENING" {print $5; exit}'; }
parent_of() { powershell -NoProfile -Command "\$p=Get-CimInstance Win32_Process -Filter 'ProcessId=$1'; if(\$p){\$q=Get-CimInstance Win32_Process -Filter ('ProcessId='+\$p.ParentProcessId); if(\$q -and \$q.CommandLine -match 'next'){\$q.ProcessId}}" 2>/dev/null | tr -d '\r'; }
kill_port() {
  local pid par; pid="$(port_pid || true)"
  [ -z "$pid" ] && return 0
  par="$(parent_of "$pid" || true)"
  echo "гашу свій next на :$PORT (PID $pid${par:+, батьківський next $par})"
  taskkill //PID "$pid" //T //F >/dev/null 2>&1 || true
  [ -n "$par" ] && { taskkill //PID "$par" //T //F >/dev/null 2>&1 || true; }
  sleep 1
}

case "$CMD" in
  status)
    echo "main=$MAIN"; echo "worktree=$WT $( [ -d "$WT" ] && git -C "$WT" log --oneline -1 || echo '(немає)')"
    echo "port $PORT: $(port_pid || true)"
    [ -d "$WT" ] && git -C "$WT" status --short || true
    ;;
  stop)
    kill_port
    [ -n "$(port_pid || true)" ] && { echo "СТОП: порт $PORT досі зайнятий (PID $(port_pid))"; exit 3; }
    echo "погашено :$PORT; worktree лишився: $WT (знову — up --name $NAME --port $PORT)"
    ;;
  up)
    if [ ! -d "$WT" ]; then
      git -C "$MAIN" fetch -q origin
      git -C "$MAIN" worktree add -q --detach "$WT" origin/master
      echo "worktree: $WT ← origin/master $(git -C "$WT" log --oneline -1)"
    else
      echo "worktree уже є: $WT ($(git -C "$WT" log --oneline -1)); свіжий master — git -C \"$WT\" rebase origin/master"
    fi
    if [ ! -e "$WT/web/node_modules" ]; then
      cmd //c mklink //J "$(win "$WT/web/node_modules")" "$(win "$MAIN/web/node_modules")" >/dev/null
    fi
    [ -f "$WT/web/node_modules/next/package.json" ] || { echo "СТОП: junction node_modules не працює"; exit 1; }
    [ "$DEV" = 0 ] && { echo "готово без dev-сервера"; exit 0; }
    [ -n "$(port_pid || true)" ] && { echo "СТОП: порт $PORT зайнятий (PID $(port_pid)) — інший порт або down"; exit 3; }
    echo "dev: http://localhost:$PORT/admin/login (пароль admin)"
    cd "$WT/web" && NEXT_TELEMETRY_DISABLED=1 exec npx next dev -p "$PORT"
    ;;
  down)
    kill_port
    [ -d "$WT" ] || { echo "worktree немає"; exit 0; }
    if grep -rIl "DEBUG-LOCAL" "$WT/web/src" 2>/dev/null; then echo "СТОП: у worktree лишились рядки DEBUG-LOCAL (вище)"; exit 4; fi
    DIRTY="$(git -C "$WT" status --short || true)"   # і нові файли (??): remove --force стер би їх
    if [ -n "$DIRTY" ]; then echo "СТОП: незакомічені правки у worktree:"; echo "$DIRTY"; exit 4; fi
    AHEAD="$(git -C "$WT" log --oneline origin/master..HEAD 2>/dev/null || true)"
    if [ -n "$AHEAD" ]; then echo "СТОП: коміти не в origin/master (спершу push HEAD:master):"; echo "$AHEAD"; exit 4; fi
    [ -e "$WT/web/node_modules" ] && cmd //c rmdir "$(win "$WT/web/node_modules")"
    git -C "$MAIN" worktree remove --force "$WT"
    echo "прибрано: $WT"
    ;;
  *) sed -n '2,7p' "$0"; exit 2 ;;
esac
