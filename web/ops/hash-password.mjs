// Хеш пароля для адмінки: node web/ops/hash-password.mjs 'пароль'
// Рядок, що виведе скрипт, — у /var/www/tabun-app/.env як ADMIN_PASSWORD_HASH=...
import { randomBytes, scryptSync } from "node:crypto";
const pass = process.argv[2];
if (!pass || pass.length < 10) {
  console.error("Пароль — не коротше 10 символів");
  process.exit(1);
}
const salt = randomBytes(16);
console.log(`ADMIN_PASSWORD_HASH=scrypt:${salt.toString("hex")}:${scryptSync(pass, salt, 32).toString("hex")}`);
