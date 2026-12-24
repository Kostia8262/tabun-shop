import "server-only";
import { createHash, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { getDb, now } from "./db";

// Вхід в адмінку: один пароль власника.
// Хеш — у .env сервера: ADMIN_PASSWORD_HASH=scrypt:<salt hex>:<hash hex> (створити: node web/ops/hash-password.mjs 'пароль').
// Локально без хешу пускає з паролем "admin" — тільки коли NODE_ENV не production.
const COOKIE = "tabun_admin";
const DAYS = 30;

export function checkPassword(pass: string) {
  const h = process.env.ADMIN_PASSWORD_HASH;
  if (!h) return process.env.NODE_ENV !== "production" && pass === "admin";
  const [algo, salt, hash] = h.split(":");
  if (algo !== "scrypt" || !salt || !hash) return false;
  const want = Buffer.from(hash, "hex");
  const got = scryptSync(pass, Buffer.from(salt, "hex"), want.length);
  return want.length === got.length && timingSafeEqual(want, got);
}
export const loginConfigured = () => !!process.env.ADMIN_PASSWORD_HASH || process.env.NODE_ENV !== "production";

const sha = (s: string) => createHash("sha256").update(s).digest("hex");

export async function startSession(ip: string, ua: string) {
  const token = randomBytes(32).toString("base64url");
  const exp = new Date(Date.now() + DAYS * 864e5);
  const d = getDb();
  d.prepare("DELETE FROM sessions WHERE expires_at < ?").run(now());
  d.prepare("INSERT INTO sessions (token_hash, created_at, expires_at, ip, ua) VALUES (?, ?, ?, ?, ?)").run(sha(token), now(), exp.toISOString(), ip, ua.slice(0, 200));
  (await cookies()).set(COOKIE, token, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "strict", path: "/", expires: exp });
}

export async function endSession(all = false) {
  const jar = await cookies();
  const t = jar.get(COOKIE)?.value;
  if (all) getDb().prepare("DELETE FROM sessions").run();
  else if (t) getDb().prepare("DELETE FROM sessions WHERE token_hash = ?").run(sha(t));
  jar.delete(COOKIE);
}

export async function isAdmin() {
  const t = (await cookies()).get(COOKIE)?.value;
  if (!t) return false;
  const r = getDb().prepare("SELECT expires_at FROM sessions WHERE token_hash = ?").get(sha(t)) as { expires_at: string } | undefined;
  return !!r && r.expires_at > now();
}

// Для сторінок і server actions: без сесії — на сторінку входу.
export async function requireAdmin() {
  if (!(await isAdmin())) redirect("/admin/login");
  return "owner";
}

// Для API-маршрутів адмінки: сесія + перевірка Origin на запитах, що змінюють дані.
export async function adminApiGuard(req: Request) {
  if (!(await isAdmin())) return Response.json({ error: "Потрібен вхід" }, { status: 401 });
  if (req.method !== "GET" && req.method !== "HEAD") {
    if (!(await sameOrigin(req))) return Response.json({ error: "Чужий запит" }, { status: 403 });
  }
  return null;
}

// Запит зі своєї сторінки: Origin = справжній Host або домен зі списку. X-Forwarded-Host не враховуємо — його підставить будь-хто.
export async function sameOrigin(req: Request) {
  const origin = req.headers.get("origin");
  if (!origin) return false;
  let o: string;
  try { o = new URL(origin).host; } catch { return false; }
  return o === (await headers()).get("host") || allowedOrigins().includes(o);
}
export const allowedOrigins = () => (process.env.ALLOWED_ORIGINS || "tabun.mycomputer.education").split(",").map((s) => s.trim());
