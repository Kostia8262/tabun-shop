import "server-only";
import { appendFile, mkdir } from "node:fs/promises";
import path from "node:path";
import { randomBytes } from "node:crypto";

// Дані тестового стенду — JSONL-файли поза кодом (DATA_DIR), щоб викатка їх не затирала.
const DATA_DIR = process.env.DATA_DIR || path.join(process.cwd(), "data");

export async function appendRecord(file: "orders" | "custom-orders" | "subscribers", rec: Record<string, unknown>) {
  await mkdir(DATA_DIR, { recursive: true });
  await appendFile(path.join(DATA_DIR, `${file}.jsonl`), JSON.stringify(rec) + "\n", { encoding: "utf8", mode: 0o600 });
}

export function newNumber(prefix: string) {
  const d = new Date();
  const ymd = `${String(d.getFullYear()).slice(2)}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}`;
  return `${prefix}-${ymd}-${randomBytes(2).toString("hex").toUpperCase()}`;
}

// Простий ліміт запитів на процес: N за хвилину з однієї адреси.
const hits = new Map<string, number[]>();
export function rateLimited(key: string, max = 5, windowMs = 60_000) {
  const now = Date.now();
  const arr = (hits.get(key) || []).filter((t) => now - t < windowMs);
  arr.push(now);
  hits.set(key, arr);
  if (hits.size > 5000) hits.clear();
  return arr.length > max;
}

// LiteSpeed дописує справжню адресу клієнта В КІНЕЦЬ X-Forwarded-For; перші значення може підставити сам клієнт.
export function clientIp(req: Request) {
  const parts = (req.headers.get("x-forwarded-for") || "").split(",").map((s) => s.trim()).filter(Boolean);
  return parts[parts.length - 1] || "local";
}

// Захист від повторної відправки: той самий eventId протягом 10 хвилин повертає вже створене замовлення.
const seen = new Map<string, { at: number; result: Record<string, unknown> }>();
export function dedupe(eventId: string) {
  const now = Date.now();
  for (const [k, v] of seen) if (now - v.at > 600_000) seen.delete(k);
  return eventId ? seen.get(eventId)?.result : undefined;
}
export function remember(eventId: string, result: Record<string, unknown>) {
  if (eventId) seen.set(eventId, { at: Date.now(), result });
}

export function safeUrl(v: unknown) {
  const s = str(v, 400);
  return /^https?:\/\/[^\s]+$/i.test(s) ? s : "";
}

export function str(v: unknown, max = 200) {
  return typeof v === "string" ? v.replace(/[\u0000-\u001f\u007f]/g, " ").trim().slice(0, max) : "";
}

export function cleanAttribution(a: unknown) {
  const out: Record<string, string> = {};
  if (!a || typeof a !== "object") return out;
  const allowed = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "gclid", "gbraid", "wbraid", "fbclid", "referrer", "landing", "first_seen"];
  for (const k of allowed) {
    const v = str((a as Record<string, unknown>)[k], 300);
    if (v) out[k] = v;
  }
  return out;
}

// Промокоди тільки на сервері, щоб їх не було видно в коді сторінки.
const PROMOS: Record<string, number> = { TABUN10: 10, PERSHA5: 5 };
export function promoPercent(code: string) {
  return PROMOS[code.trim().toUpperCase()] || 0;
}

// Сповіщення в Telegram — якщо задано TG_BOT_TOKEN і TG_CHAT_ID у .env сервера.
export async function notify(text: string) {
  const token = process.env.TG_BOT_TOKEN, chat = process.env.TG_CHAT_ID;
  if (!token || !chat) return;
  try {
    await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ chat_id: chat, text, disable_web_page_preview: true }),
      signal: AbortSignal.timeout(5000),
    });
  } catch {
    /* заявка вже збережена у файл — сповіщення не критичне */
  }
}

export function json(data: unknown, status = 200) {
  return Response.json(data, { status, headers: { "cache-control": "no-store" } });
}

export async function readBody(req: Request, maxBytes = 20_000): Promise<Record<string, unknown> | null> {
  const ct = req.headers.get("content-type") || "";
  if (!ct.includes("application/json")) return null;
  const text = await req.text();
  if (text.length > maxBytes) return null;
  try {
    const v = JSON.parse(text);
    return v && typeof v === "object" ? v : null;
  } catch {
    return null;
  }
}
