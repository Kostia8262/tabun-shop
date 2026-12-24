import "server-only";
import { appendFile, mkdir } from "node:fs/promises";
import path from "node:path";

// Дані тестового стенду — JSONL-файли поза кодом (DATA_DIR), щоб викатка їх не затирала.
const DATA_DIR = process.env.DATA_DIR || path.join(process.cwd(), "data");

export async function appendRecord(file: "orders" | "custom-orders" | "subscribers", rec: Record<string, unknown>) {
  await mkdir(DATA_DIR, { recursive: true });
  await appendFile(path.join(DATA_DIR, `${file}.jsonl`), JSON.stringify(rec) + "\n", { encoding: "utf8", mode: 0o600 });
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
  const allowed = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "gclid", "gbraid", "wbraid", "fbclid", "referrer", "landing", "first_seen", "lang"];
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

export function json(data: unknown, status = 200) {
  return Response.json(data, { status, headers: { "cache-control": "no-store" } });
}

// Тіло запиту: лише справжній application/json (не «text/plain; charset=application/json», який браузер шле
// з чужого сайту без preflight), не з чужого сайту (Sec-Fetch-Site) і не більше maxBytes — читаємо потоком і обриваємо.
export async function readBody(req: Request, maxBytes = 20_000): Promise<Record<string, unknown> | null> {
  const ct = (req.headers.get("content-type") || "").split(";")[0].trim().toLowerCase();
  if (ct !== "application/json") return null;
  if (req.headers.get("sec-fetch-site") === "cross-site") return null;
  const len = Number(req.headers.get("content-length") || 0);
  if (len > maxBytes) return null;
  const text = await readLimited(req, maxBytes);
  if (text == null) return null;
  try {
    const v = JSON.parse(text);
    return v && typeof v === "object" && !Array.isArray(v) ? v : null;
  } catch {
    return null;
  }
}

export async function readLimited(req: Request, maxBytes: number): Promise<string | null> {
  if (!req.body) return "";
  const reader = req.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > maxBytes) {
      await reader.cancel().catch(() => {});
      return null;
    }
    chunks.push(value);
  }
  return Buffer.concat(chunks).toString("utf8");
}
