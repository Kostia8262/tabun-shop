// Онлайн-оплата карткою: plata by mono і WayForPay — ті самі шлюзи й той самий ФОП, що в My Computer Academy
// (рішення власника 25.12.2026). Ключі — у /var/www/tabun-app/.env: MONO_TOKEN, WFP_MERCHANT, WFP_SECRET.
// Захочемо розділити рахунки — підставити інші ключі, код не змінюється.
// Логіка перенесена з sites/main/server/{mono-pay,wayforpay}.js Академії, разом із виправленнями з їхніх аудитів.
import crypto from "node:crypto";
import { getDb, now } from "./db";

export type Provider = "mono" | "wfp";
export const SITE = (process.env.SITE_URL || "https://tabun.mycomputer.education").replace(/\/$/, "");
export const MIN_UAH = 1, MAX_UAH = 100_000;

getDb().exec(`CREATE TABLE IF NOT EXISTS pay_invoices (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ref TEXT NOT NULL UNIQUE,          -- наш номер (orderReference / reference)
  provider TEXT NOT NULL,            -- mono | wfp
  invoice_id TEXT,                   -- номер рахунку в mono
  amount REAL NOT NULL,              -- ₴
  purpose TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'created', -- created | success | failure | expired | refunded | processing
  lang TEXT,
  ip TEXT,
  bank_at TEXT,                      -- час статусу з боку банку (mono modifiedDate): старіші вебхуки пропускаємо
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
)`);
// Рахунок за замовлення з кошика (25.12.2026): номер замовлення, щоб вебхук сам позначив його оплаченим.
if (!(getDb().prepare("PRAGMA table_info(pay_invoices)").all() as { name: string }[]).some((c) => c.name === "order_number"))
  getDb().exec("ALTER TABLE pay_invoices ADD COLUMN order_number TEXT");

export const newRef = () => `TB-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;

export function saveInvoice(r: { ref: string; provider: Provider; invoiceId?: string; amount: number; purpose: string; lang: string; ip: string; orderNumber?: string }) {
  getDb().prepare("INSERT INTO pay_invoices (ref, provider, invoice_id, amount, purpose, lang, ip, order_number, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)")
    .run(r.ref, r.provider, r.invoiceId ?? null, r.amount, r.purpose, r.lang, r.ip, r.orderNumber ?? null, now(), now());
}
export type InvoiceRow = { ref: string; provider: Provider; amount: number; purpose: string; status: string; order_number: string | null };
export function findInvoice(ref: string) {
  return getDb().prepare("SELECT ref, provider, amount, purpose, status, order_number FROM pay_invoices WHERE ref = ?").get(ref) as InvoiceRow | undefined;
}
// Повертає, чи статус справді змінився, — сповіщаємо лише на реальний перехід у success.
// Банки шлють вебхуки не по порядку й повторюють їх (аудит 25.12.2026, Середньо 2): оплачений рахунок
// може стати лише повернутим, повернутий — нічим; вебхук mono, старіший за записаний, пропускаємо.
export function setStatus(ref: string, status: string, bankAt?: string) {
  const prev = getDb().prepare("SELECT ref, provider, amount, purpose, status, bank_at FROM pay_invoices WHERE ref = ?").get(ref) as (InvoiceRow & { bank_at: string | null }) | undefined;
  if (!prev) return false;
  if (bankAt && prev.bank_at && Date.parse(bankAt) < Date.parse(prev.bank_at)) return false;
  const allowed = prev.status === "refunded" ? false : prev.status === "success" ? status === "refunded" : true;
  if (allowed && prev.status !== status) {
    getDb().prepare("UPDATE pay_invoices SET status = ?, bank_at = COALESCE(?, bank_at), updated_at = ? WHERE ref = ?").run(status, bankAt ?? null, now(), ref);
    return true;
  }
  if (bankAt) getDb().prepare("UPDATE pay_invoices SET bank_at = ? WHERE ref = ?").run(bankAt, ref);
  return false;
}

// ——— plata by mono
async function mono(method: "GET" | "POST", path: string, body?: unknown) {
  const token = process.env.MONO_TOKEN;
  if (!token) throw new Error("MONO_TOKEN не задано");
  const r = await fetch(`https://api.monobank.ua${path}`, {
    method,
    headers: { "X-Token": token, ...(body ? { "content-type": "application/json" } : {}) },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(15_000),
  });
  const j = (await r.json().catch(() => ({}))) as Record<string, unknown>;
  if (!r.ok) throw new Error(String(j.errText || `mono ${r.status}`));
  return j;
}

export async function monoInvoice(o: { ref: string; amount: number; purpose: string; lang: string }) {
  const back = `${SITE}${o.lang === "en" ? "/en" : ""}`;
  const j = await mono("POST", "/api/merchant/invoice/create", {
    amount: Math.round(o.amount * 100),
    ccy: 980,
    merchantPaymInfo: { reference: o.ref, destination: `TABUN: ${o.purpose}`, comment: `TABUN: ${o.purpose}` },
    redirectUrl: `${back}/pay/success?ref=${encodeURIComponent(o.ref)}`,
    webHookUrl: `${SITE}/api/pay/mono-hook`,
    validity: 3600,
  });
  return { invoiceId: String(j.invoiceId || ""), url: String(j.pageUrl || "") };
}

// Відкритий ключ mono для перевірки X-Sign. Віддається як base64 від готового PEM (грабля Академії 21.11.2026).
let pem = "", pemAt = 0, forcedAt = 0;
async function monoKey(force = false) {
  if (pem && !force && Date.now() - pemAt < 86_400_000) return pem;
  const j = await mono("GET", "/api/merchant/pubkey");
  const dec = Buffer.from(String(j.key || ""), "base64").toString("utf8");
  pem = dec.startsWith("-----BEGIN") ? dec : `-----BEGIN PUBLIC KEY-----\n${j.key}\n-----END PUBLIC KEY-----`;
  pemAt = Date.now();
  return pem;
}
function verifyWith(key: string, raw: Buffer, sign: string) {
  const sig = Buffer.from(sign, "base64");
  for (const dsaEncoding of ["der", "ieee-p1363"] as const) {
    try { if (crypto.verify("sha256", raw, { key, dsaEncoding }, sig)) return true; } catch { /* наступний формат */ }
  }
  return false;
}
// Ключ міг змінитися — при невдачі пробуємо ще раз зі свіжим.
// Примусово — не частіше разу на 10 хвилин: інакше підроблені вебхуки ганяли б запити з токеном (аудит 25.12.2026, Середньо 1).
export async function monoVerify(raw: Buffer, sign: string | null) {
  if (!sign || sign.length > 400) return false;
  if (verifyWith(await monoKey(), raw, sign)) return true;
  if (Date.now() - forcedAt < 600_000) return false;
  forcedAt = Date.now();
  return verifyWith(await monoKey(true), raw, sign);
}

// ——— WayForPay (HMAC-MD5 полів через «;»)
const hmac = (...f: (string | number)[]) => crypto.createHmac("md5", process.env.WFP_SECRET || "").update(f.join(";")).digest("hex");

export async function wfpInvoice(o: { ref: string; amount: number; purpose: string; lang: string }) {
  const merchant = process.env.WFP_MERCHANT;
  if (!merchant || !process.env.WFP_SECRET) throw new Error("WFP_MERCHANT або WFP_SECRET не задано");
  const domain = SITE.replace(/^https?:\/\//, "");
  const orderDate = Math.floor(Date.now() / 1000);
  const amount = o.amount.toFixed(2), name = `TABUN: ${o.purpose}`;
  const body = {
    transactionType: "CREATE_INVOICE",
    merchantAccount: merchant,
    merchantDomainName: domain,
    merchantSignature: hmac(merchant, domain, o.ref, orderDate, amount, "UAH", name, 1, amount),
    apiVersion: 1,
    language: o.lang === "en" ? "EN" : "UA",
    returnUrl: `${SITE}/api/pay/wfp-return?lang=${o.lang === "en" ? "en" : "uk"}`,
    serviceUrl: `${SITE}/api/pay/wfp-hook`,
    orderReference: o.ref,
    orderDate,
    amount,
    currency: "UAH",
    productName: [name],
    productCount: [1],
    productPrice: [amount],
  };
  const r = await fetch("https://api.wayforpay.com/api", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body), signal: AbortSignal.timeout(15_000) });
  const j = (await r.json().catch(() => ({}))) as Record<string, unknown>;
  if (!j.invoiceUrl) throw new Error(String(j.reason || j.reasonCode || "WayForPay error"));
  return { url: String(j.invoiceUrl) };
}

// WayForPay шле тіло то JSON-ом, то формою, де весь JSON — у ключі (грабля Академії 21.11.2026).
export function wfpParse(raw: string): Record<string, unknown> {
  const t = raw.trim();
  if (t.startsWith("{")) { try { return JSON.parse(t); } catch { return {}; } }
  const form = new URLSearchParams(t);
  const keys = [...form.keys()];
  if (keys.length === 1 && keys[0].trim().startsWith("{")) {
    try { return JSON.parse(keys[0] + (form.get(keys[0]) ? `=${form.get(keys[0])}` : "")); } catch { return {}; }
  }
  return Object.fromEntries(form);
}
export function wfpVerify(b: Record<string, unknown>) {
  if (!process.env.WFP_SECRET || typeof b.merchantSignature !== "string") return false;
  const s = (k: string) => String(b[k] ?? "");
  const expected = Buffer.from(hmac(s("merchantAccount"), s("orderReference"), s("amount"), s("currency"), s("authCode"), s("cardPan"), s("transactionStatus"), s("reasonCode")));
  const got = Buffer.from(b.merchantSignature);
  return expected.length === got.length && crypto.timingSafeEqual(expected, got); // сталий час (аудит Академії 11.12.2026)
}
export function wfpAnswer(ref: string) {
  const time = Math.floor(Date.now() / 1000);
  return { orderReference: ref, status: "accept", time, signature: hmac(ref, "accept", time) };
}
export const WFP_FAILED = ["Declined", "Expired", "Refunded", "Voided", "RefundInProcessing"];
export function wfpStatus(s: string) {
  if (s === "Approved") return "success";
  if (s === "Expired") return "expired";
  if (s === "Refunded" || s === "Voided" || s === "RefundInProcessing") return "refunded";
  if (WFP_FAILED.includes(s)) return "failure";
  return "processing";
}
export function monoStatus(s: string) {
  if (s === "success") return "success";
  if (s === "failure") return "failure";
  if (s === "expired") return "expired";
  if (s === "reversed") return "refunded";
  return "processing";
}
