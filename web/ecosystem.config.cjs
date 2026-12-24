// pm2: тестовий стенд TABUN. Секрети (TG_BOT_TOKEN, TG_CHAT_ID, META_*) — у /var/www/tabun-app/.env, не в репозиторії.
const fs = require("fs");
const envFile = "/var/www/tabun-app/.env";
const extra = {};
if (fs.existsSync(envFile)) {
  for (const line of fs.readFileSync(envFile, "utf8").split("\n")) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m) extra[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
}

module.exports = {
  apps: [
    {
      name: "tabun-shop",
      cwd: "/var/www/tabun-app/current",
      script: "server.js",
      env: { NODE_ENV: "production", PORT: "3021", HOSTNAME: "127.0.0.1", DATA_DIR: "/var/www/tabun-app/data", ...extra },
      max_memory_restart: "300M",
    },
  ],
};
