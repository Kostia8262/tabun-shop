---
name: tabun-ship
description: Довести правку магазина TABUN (d:\Проекты\интернет-магазин, Next.js standalone) от кода до стенда — локальный стенд готовым скриптом (сборка, static/public в standalone, копия базы, env, вход в адмінку), dev-стенд next dev в отдельном worktree от origin/master со снятием крупного плана 3D-сцены, проверка API, оплаты заказа и вебхуков WayForPay на стенде без ключей банка (скрипт, обход лимитов, склад), осмотр в Playwright на 375/1024/1440, коммит поимённо и пуш (push в master выкатывает сам), проверка страниц стенда одним ssh, копія на Google Drive. Срабатывает на «выкатывай на стенд», «проверь на проде, что всё доехало», «собери и проверь локально», «подними стенд», «подними dev для конструктора», «сними крупным планом», «проверь оплату локально», «прогони тесты API», «проверь, работает ли сайт». Не занимается переносом правок в Figma (скилл product-to-figma-ds), 3D-рендером товара на манекене (память online-shop, project_3d_mannequin_pipeline), проверкой безопасности (агент security-audit).
---

# tabun-ship — правка магазина TABUN до стенда

Зачем: 24–25.12.2026 локальный стенд собирали руками ~25 раз в одной серии (каждый раз заново: копия static и
public, хеш пароля, `ALLOWED_ORIGINS`, порт), а викатку с перевіркою сторінок — ~15 раз; сабагенти изобретали
то же самое ещё раз. Скрипты ниже делают это одной командой.

Пути — от корня репо `d:\Проекты\интернет-магазин`. Устройство викатки и сервера — `README.md`, разделы
«Викатка» и «Сервер»; решения и грабли серии — память `claude-memory/memories/online-shop/`.

## Шаги

### 1. Перед правкой
- `git status --short` — в дереве часто чужая работа соседней вкладки (конструктор, Figma-агент). Свои файлы
  помнить поимённо; чужие хунки не трогать.
- Если нужно собрать без чужих правок — worktree **внутри проекта**: `d:/Проекты/интернет-магазин/_wt/<имя>` (владелец 02.01.2027: не плодить папки рядом с проектом), не в scratchpad:
  junction `node_modules` между C: и D: ломает webpack. Для серии правок с `next dev` — шаг 2б, скрипт.
- Worktree для быстрой правки или `npx tsc` без стенда — тоже скриптом: `dev-worktree.sh up --name <тема> --no-dev`
  (worktree + junction `web/node_modules`). Без junction `npx tsc` отвечает «This is not the tsc command you are
  looking for» (25.12, `_wt-tabun-fix`, `_wt-tabun-g`). Руками — PowerShell `New-Item -ItemType Junction`, снимать
  `cmd /c rmdir` (не `rm -rf`: уйдёт `node_modules` основного дерева); `cmd //c mklink /J …` из Bash 25.12 не сработал,
  скрипт делает `//J` с путями через `cygpath -w` — проверено 25.12 на `_wt-tabun-curtest`.

### 2. Локальный стенд
```bash
bash .claude/skills/tabun-ship/scripts/local-stand.sh --port 3061      # run_in_background
curl -s -o /dev/null -w '%{http_code}\n' http://localhost:3061/        # дождаться 200
bash .claude/skills/tabun-ship/scripts/local-stand.sh --stop --port 3061   # в конце — погасить свой
```
- Скрипт ждёт чужую `next build` (до 10 мин) и останавливается, если запущен `next dev`: оба ломают сборку
  в общей `.next`. Свой порт гасит сам перед сборкой; чужие стенды не трогает.
- Каждой вкладке/агенту — свой порт (`--dry` покажет, занят ли). Без пересборки — `--no-build`.
- Адмінка — `http://localhost:<порт>/admin` (**localhost**, не 127.0.0.1: cookie и `ALLOWED_ORIGINS`),
  пароль `local-stand-pass-1` или `TABUN_STAND_PASS`. База — копия `web/data/shop.db` во временной папке
  (`--empty-db` — пустая). Ключей Telegram/почты/НП нет — уведомления молчат, это норма.

### 2б. Dev-стенд в worktree (серия правок с горячей перезагрузкой — конструктор, адмінка)
```bash
bash .claude/skills/tabun-ship/scripts/dev-worktree.sh up --name designer --port 3117   # run_in_background
# правки — прямо в D:/Проекты/интернет-магазин/_wt/designer; коммит оттуда: git add <файлы>; push origin HEAD:master
bash .claude/skills/tabun-ship/scripts/dev-worktree.sh stop --name designer --port 3117   # погасить, worktree оставить
bash .claude/skills/tabun-ship/scripts/dev-worktree.sh down --name designer --port 3117   # убрать всё
```
- **Соседняя вкладка просит память — `stop`, не `down`.** `stop` гасит свой next по порту (с родителем), worktree и
  правки остаются; продолжить — снова `up` с тем же `--name`. `down` — только когда работа закоммичена и в
  `origin/master`: он убирает worktree. 25.12 стенды 3128 и др. гасили по просьбе вкладки, снимающей уроки.
- `up`: fetch → worktree от `origin/master` → junction `web/node_modules` → `next dev`. Вход — `/admin/login`,
  пароль `admin` (`src/lib/auth.ts` так пускает вне production без хеша).
- `down` гасит свой next **с родительским процессом** (иначе висит и роняет соседний `next build`), снимает
  junction до удаления папки и отказывается, если в worktree остались `DEBUG-LOCAL`, незакоммиченное (и новые
  файлы) или коммиты не в `origin/master`.
- Вход в браузере: открыть `/admin/login`, ввести пароль, на нужную страницу **перейти кликом по ссылке**.
  Прямой переход на `/admin/designer` давал `ERR_INVALID_AUTH_CREDENTIALS` (24.12 — 6 раз). Ошибка
  «Execution context was destroyed» после `requestSubmit()`/`reload()` — это навигация, а не сбой: следующий
  шаг — новым `evaluate`.
- **Крупный план 3D (three.js)**: в worktree временно добавить после `scene.current = s;` строку
  `(window as unknown as { __js: unknown }).__js = s; // DEBUG-LOCAL`, в `evaluate` — дождаться `window.__js`,
  `s.fit = () => {}` (скриншот меняет размер окна, `fit` сбрасывает камеру), `s.controls.enableDamping = false`,
  затем `s.controls.target.set(…)`, `s.camera.position.set(…)`, `s.controls.update()`; снимать `selector: "canvas"`.
  Перед коммитом — `git checkout -- <файл>` и заново свою правку, или удалить строку; `down` проверит.
- **Перед обходом страниц в Playwright — прогреть**: `next dev` собирает страницу при первом заходе, и `goto` падает
  по таймауту. По одной: `curl -s -o /dev/null -m 180 -w '%{http_code} %{time_total}\n' http://localhost:<порт>/<путь>`,
  дождаться 200; `goto` — с `timeout: 120000`. 25.12 обход 14 страниц (20 мин) повторяли: `/`, `/catalog` и товар
  не открылись за 60 с; позже `/` снова не открылась за 30 с, curl получил её за 23 с.
- Playwright занят соседней вкладкой («Browser is already in use») — сразу Puppeteer MCP, не ждать.
- Puppeteer: скриншот меняет размер окна и **сбрасывает прокрутку** — снимок «прокрутил и снял» показывает верх
  страницы. Снимать блок через `selector` (нет id — временно присвоить его в `evaluate`).

### 2в. API, оплата и вебхуки на стенде (без ключей банка)
```bash
printf 'WFP_SECRET=local-test-secret\nWFP_MERCHANT=local_test\n' > D:/Проекты/интернет-магазин/_wt/<имя>/web/.env.local  # next dev перечитает
node --no-warnings .claude/skills/tabun-ship/scripts/order-pay-check.mjs http://localhost:3118 "D:/Проекты/интернет-магазин/_wt/<имя>/web/data/shop.db"
```
- `order-pay-check.mjs`: заказ (card / cod) → токен → `/api/pay/order` (чужой токен, чужой origin) → счёт
  в `pay_invoices` вставляется сам → вебхук WayForPay, подписанный HMAC-MD5 тем же секретом → `paid`/`prepaid`,
  повтор вебхука, подмена суммы, подделка подписи, трек. Код выхода = число FAIL. Своя проверка API — по его образцу.
- **Лимиты** `rateLimited` (заказы 5/мин, `pay/order` 8/мин, `pay/create` 6/мин) ключуются по `clientIp()` =
  последнее значение `X-Forwarded-For`. Локально прокси нет — давать каждому запросу свой `X-Forwarded-For`
  (скрипт так делает), а не ждать по 60 с: 25.12 без этого ~6 перезапусков с `sleep 65`.
- **Склад dev-базы пустеет** от тестовых заказов → 409. Скрипт перед прогоном делает
  `UPDATE variants SET on_hand=50, reserved=0` — только в базе worktree/стенда, базу основного дерева не трогает.
  Размеры — `SIZES` = S, M, L, XL, XXL (`lib/catalog.ts`), XS нет.
- `.env.local` в `.gitignore` (`.env*`), но выдуманный секрет удалить, когда проверка окончена, — до `down`
  и до сборки, чтобы он не уехал в стенд.

### 2г. Бриф агентам `feature-qa` / `security-audit` (TABUN-часть, повторялась в каждом брифе 24–25.12)
- Стенд — свой worktree скриптом: `up --name qa|sec --port 31xx` из `d:/Проекты/интернет-магазин`; между фазами при
  нехватке памяти — `stop`; в конце — `down`. Общее дерево не трогать (отстаёт, чужие правки).
- Боевой https://tabun.mycomputer.education — только GET, без заказов и заявок (уходят владельцу в Telegram),
  без массовых запросов.
- Playwright общий: только `browser_run_code_unsafe` в своём `newContext()`, без `browser_close`/`browser_navigate`.
  Перед кликами убрать `nextjs-portal`; баннер cookie — `localStorage tabun_consent_v1 = 'seen'` (кроме проверки
  баннера); корзина — `tabun_cart_v1`; черновик оформления — `sessionStorage tabun_checkout_draft_v1`.
- **Отчёты не в репо:** QA — в `.playwright-mcp/` вызывающей сессии; `docs/SECURITY-*.md` в `.gitignore` (репо
  публичное) — не коммитить и не `add -f`, не просить агента «закоммить отчёт» (25.12 бриф просил, агент верно отказался).

### 3. Осмотр
- Playwright MCP: `browser_snapshot`, потом снимки на **375×812, 1024×768, 1440×900** (меню каталога —
  на 1440; телефонная шапка — на 375). Снимок — `filename: .playwright-mcp/tabun-<тема>-<ширина>.png`,
  папка в коммит не идёт. Цвета/радиусы/высоты — `getComputedStyle`, а не на глаз.
- Меню шапки в тестах искать как `header [role=region]` — у слайдера тоже `role=region`.
- Закончил — `browser_close`.

### 4. Коммит и пуш
- Только поимённо: `git add <файлы>`, затем `git status --short` и `git diff --cached --stat`.
- Не коммитить: `docs/SECURITY-*.md` (репо публичное), `3d/models/*.glb` исходники 60 МБ, `3d/views/*/reference.png`
  (чужое фото), `docs/finance/`, `tools/finance/`.
- `GIT_TERMINAL_PROMPT=0 GCM_INTERACTIVE=never git push origin master`; хук coord назовёт чужие коммиты,
  которые уедут вместе, — сказать пользователю.

### 5. Викатка и проверка
- **С 25.12 push в `master` с правкой `web/**` выкатывает сам**: раннер `tabun-vps` на VPS (служба
  `actions.runner.Kostia8262-tabun-shop.tabun-vps`), прогон ~1,5 мин. Коммиты без `web/**` (`.claude`, `docs`,
  `[skip ci]`) не выкатывают. Ручной `tabun-deploy` поверх идущего прогона не запускать — две сборки разом.
- Дождаться прогона (`gh run list -R Kostia8262/tabun-shop -L 3` — success) и проверить **без** выкатки:
```bash
bash .claude/skills/tabun-ship/scripts/check-stand.sh --no-deploy                     # коды страниц
bash .claude/skills/tabun-ship/scripts/check-stand.sh --no-deploy /admin/designer /en  # свои страницы
```
- `check-stand.sh` без `--no-deploy` — запасной путь, когда раннер лежит (прогон висит в `queued`/`pending`).
- Пуш при чужой выкатке: хук coord отвечает «выкатку держит вкладка …» — не повторять в цикле, а
  `SendMessage(to: "<вкладка>", …, notify_when_idle: true)` и ждать; потом `git fetch` и `rebase origin/master`
  (из worktree — `push origin HEAD:master`). 25.12 так ждали соседнюю вкладку трижды.
- Ждём коммит на сервере = свой и 200 на страницах (`/admin` — 303 на вход). Упало — скрипт сервера сам
  вернул прошлый релиз; читать `/var/www/tabun-app/build.log`.
- Проверка идёт с `x-forwarded-proto: https`, как от LiteSpeed: без заголовка 500 от rewrite не видно.
- Вид на стенде — https://tabun.mycomputer.education, **без пароля** с 26.12 (решение владельца: заходить и тестировать
  с любого устройства). Закрыт только от индексации (noindex, robots.txt); снимать это — при запуске, не раньше.
  Вход в адмінку остался под паролем.

### 6. Копия и память
- `cd d:/Проекты && bash ~/claude-memory/toolkit/backup/sync-projects.sh "интернет-магазин"`; код ≠ 0 или `SKIP` —
  сказать пользователю, что третьей копии нет.
- Решения владельца и грабли серии — строкой в `claude-memory/memories/online-shop/` (файл темы, не новый).

## Грабли (24–25.12)
- `next build` падает «worker exited 1», если агент в это время правит файлы — пересобрать после его правок.
- `TaskStop` фоновой задачи может оставить висеть `node` — гасить по порту (`--stop`), не по имени процесса.
- Хеш пароля: в env кладётся значение **после** `ADMIN_PASSWORD_HASH=` (скрипт уже так делает).

## Отчёт
Коммит(ы), что выкачено (коммит на сервере из `check-stand.sh`), коды страниц, ширины осмотра, копия на Drive
(да/нет), что не проверено.

## Журнал
- **25.12.2026** — создан куратором (C-791) по серии 24–25.12: ~25 ручных сборок стенда и ~15 выкаток
  с проверкой в сессии 9aaae61e и её агентах, стенд и ручная выкатка в c7ce8db1. Скрипты проверены:
  `--dry` и `check-stand.sh --no-deploy` на живом сервере; полная сборка скриптом не запускалась.
- **25.12.2026** — шаг 5 (C-797): раннер `tabun-vps` включён (25.12, run 51777119455), push выкатывает сам;
  `check-stand.sh` — с `--no-deploy`; ожидание чужого замка deploy (3 отказа хука в c7ce8db1).
- **25.12.2026** — шаг 2б и `scripts/dev-worktree.sh` (C-798): в c7ce8db1 цикл «worktree на D: + junction +
  next dev :3117 + вход + `window.__js` для камеры + снятие DEBUG + гашение по PID» собран руками 4 раза
  (24.12 22:36, 23:03, 23:35; 25.12 11:18), первый раз — в scratchpad на C: и переделан. Скрипт проверен
  `up --no-dev`/`down` (в т.ч. отказ на DEBUG-LOCAL); гашение живого next по порту не запускалось.
- **25.12.2026** — шаг 2в и `scripts/order-pay-check.mjs` (C-799): в c7ce8db1 (оплата заказа 5a180ed) проверка
  оплаты собиралась в scratchpad, прогон упирался в `rateLimited` и пустой склад ~6 раз (12:16–12:30Z,
  `sleep 65`); `.env.local` с выдуманным `WFP_SECRET` и HMAC вручную. Скрипт перенесён, добавлены свой
  `X-Forwarded-For` на запрос и пополнение склада; проверены синтаксис, пополнение на образце базы и отказ на
  базе основного дерева, на живом стенде новый вариант не запускался. Строка Puppeteer про прокрутку — оттуда же.
- **25.12.2026** — C-804: `dev-worktree.sh stop` (погасить, worktree оставить) и `down` с проверкой новых файлов;
  шаг 1 — worktree без стенда через `up --no-dev` (в 9aaae61e `npx tsc` «not the tsc command» и ручной junction
  дважды, 14:48 и 14:58); шаг 2г — TABUN-часть брифа агентов (повторялась в 6 брифах `feature-qa`/`security-audit`
  24–25.12, «отчёт не коммитить» — 4 раза). Проверены `bash -n` и `stop`/`status` на свободном порту; `down` с новым
  файлом — на временном worktree.
- **28.12.2026** — шаг 5 (C-813): стенд больше не под basic auth, пароль снят владельцем 26.12 (9aaae61e);
  проверено `curl -sI` 28.12: 200, `x-robots-tag: noindex, nofollow`.
- **28.12.2026** — шаг 2б (C-814): прогрев страниц `next dev` до Playwright — два таймаута в 9aaae61e 25.12
  (21:50 и 22:49 UTC). На живом стенде не запускалось.
