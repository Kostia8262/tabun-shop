import "server-only";
import { createHash, randomBytes, randomInt, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { getDb, now } from "./db";
import { getProduct, SIZES, type Size } from "./catalog";
import { type Lang } from "./i18n";

// Кабінет покупця. Вхід — за номером телефону, код приходить у Telegram-бот магазину:
//  1) перший вхід: сайт дає посилання t.me/<бот>?start=<nonce>, людина тисне Start і ділиться номером
//     кнопкою Telegram (contact.user_id = from.id — номер саме її); збігся з указаним на сайті — бот шле код;
//  2) далі чат уже відомий — код іде в Telegram одразу, без посилання.
// .env: TG_BOT_TOKEN (той самий бот, що й сповіщення), TG_BOT_USERNAME, TG_WEBHOOK_SECRET.

const COOKIE = "tabun_customer";
const SESSION_DAYS = 90;
const REQUEST_MIN = 15;     // скільки живе спроба входу
const CODE_ATTEMPTS = 5;
const sha = (s: string) => createHash("sha256").update(s).digest("hex");

export class AccountError extends Error {
  constructor(message: string, public status = 400) { super(message); }
}

export const loginEnabled = () => !!(process.env.TG_BOT_TOKEN && process.env.TG_BOT_USERNAME && process.env.TG_WEBHOOK_SECRET);

// 380XXXXXXXXX або null. Приймає +380…, 380…, 0…, 9 цифр.
export function normPhone(raw: unknown) {
  const d = String(raw ?? "").replace(/\D/g, "");
  if (d.length === 12 && d.startsWith("380")) return d;
  if (d.length === 10 && d.startsWith("0")) return "38" + d;
  if (d.length === 9) return "380" + d;
  return null;
}
export const prettyPhone = (p: string) => `+${p.slice(0, 2)} (${p.slice(2, 5)}) ${p.slice(5, 8)}-${p.slice(8, 10)}-${p.slice(10)}`;

// ---------- Telegram ----------

export async function tg(method: string, body: Record<string, unknown>) {
  const token = process.env.TG_BOT_TOKEN;
  if (!token) throw new AccountError("Бот не підключено", 503);
  const base = process.env.TG_API_BASE || "https://api.telegram.org";
  const r = await fetch(`${base}/bot${token}/${method}`, {
    method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body), signal: AbortSignal.timeout(8000),
  });
  const j = (await r.json().catch(() => ({}))) as { ok?: boolean; description?: string; result?: unknown };
  if (!j.ok) throw new AccountError(`Telegram: ${j.description || r.status}`, 502);
  return j.result;
}

type Req = { id: number; nonce: string; phone: string; chat_id: string | null; code_hash: string | null; attempts: number; expires_at: string; used_at: string | null; lang?: string | null };

// Тексти бота двома мовами. Мова — тієї сторінки, з якої почали вхід (login_requests.lang);
// коли спроби входу немає — мова інтерфейсу Telegram (uk/ru → українська, решта → англійська).
const BOT = {
  uk: {
    code: (c: string) => `Код для входу на сайт TABUN: ${c}\nДіє ${REQUEST_MIN} хвилин. Нікому його не повідомляйте.`,
    hello: "Це бот магазину TABUN. Щоб увійти в кабінет, почніть вхід на сайті — посилання діє 15 хвилин.",
    share: "Щоб увійти на сайт TABUN, поділіться номером телефону кнопкою нижче — так ми переконаємося, що номер ваш.",
    button: "📱 Поділитися номером",
    own: "Надішліть, будь ласка, свій номер — кнопкою «Поділитися номером».",
    stale: "Спроба входу застаріла. Почніть вхід на сайті ще раз.",
    mismatch: (p: string) => `Номер у Telegram не збігається з указаним на сайті (${p}). Почніть вхід на сайті з номером, привʼязаним до Telegram.`,
    idle: "Я надсилаю коди для входу на сайт TABUN. Почніть вхід у кабінеті на сайті.",
  },
  en: {
    code: (c: string) => `Your TABUN sign-in code: ${c}\nValid for ${REQUEST_MIN} minutes. Don't share it with anyone.`,
    hello: "This is the TABUN shop bot. To sign in, start on the website — the link is valid for 15 minutes.",
    share: "To sign in to TABUN, share your phone number with the button below — this confirms the number is yours.",
    button: "📱 Share my number",
    own: "Please send your own number using the “Share my number” button.",
    stale: "This sign-in attempt has expired. Please start again on the website.",
    mismatch: (p: string) => `Your Telegram number doesn't match the one entered on the website (${p}). Please start again with the number linked to your Telegram.`,
    idle: "I send sign-in codes for the TABUN website. Start signing in from your account page on the site.",
  },
} satisfies Record<Lang, unknown>;
const botLang = (v: unknown): Lang => (v === "en" ? "en" : "uk");
const tgLang = (code?: string): Lang => (/^(uk|ru|be)/i.test(code || "") ? "uk" : "en");

async function sendCode(r: Req, chatId: string) {
  const code = String(randomInt(0, 1_000_000)).padStart(6, "0");
  getDb().prepare("UPDATE login_requests SET chat_id = ?, code_hash = ?, attempts = 0 WHERE id = ?").run(chatId, sha(r.nonce + code), r.id);
  await tg("sendMessage", {
    chat_id: chatId,
    text: BOT[botLang(r.lang)].code(code),
    reply_markup: { remove_keyboard: true },
  });
}

export async function startLogin(phoneRaw: unknown, ip: string, lang: Lang = "uk") {
  if (!loginEnabled()) throw new AccountError("Вхід тимчасово недоступний. Замовлення можна оформити без кабінету.", 503);
  const phone = normPhone(phoneRaw);
  if (!phone) throw new AccountError("Вкажіть український номер: +38 0XX XXX XX XX");
  const d = getDb();
  const hourAgo = new Date(Date.now() - 3600_000).toISOString();
  const byPhone = (d.prepare("SELECT COUNT(*) n FROM login_requests WHERE phone = ? AND created_at > ?").get(phone, hourAgo) as { n: number }).n;
  const byIp = (d.prepare("SELECT COUNT(*) n FROM login_requests WHERE ip = ? AND created_at > ?").get(ip, hourAgo) as { n: number }).n;
  if (byPhone >= 5 || byIp >= 15) throw new AccountError("Забагато спроб. Спробуйте за годину.", 429);
  d.prepare("DELETE FROM login_requests WHERE expires_at < ?").run(new Date(Date.now() - 86400_000).toISOString());

  const nonce = randomBytes(16).toString("base64url");
  const exp = new Date(Date.now() + REQUEST_MIN * 60_000).toISOString();
  const id = Number(d.prepare("INSERT INTO login_requests (nonce, phone, ip, created_at, expires_at, lang) VALUES (?, ?, ?, ?, ?, ?)").run(nonce, phone, ip, now(), exp, lang).lastInsertRowid);
  const link = `https://t.me/${process.env.TG_BOT_USERNAME}?start=${nonce}`;

  const known = d.prepare("SELECT tg_chat_id FROM customers WHERE phone = ? AND tg_chat_id IS NOT NULL").get(phone) as { tg_chat_id: string } | undefined;
  if (known) {
    try {
      await sendCode({ id, nonce, phone, chat_id: null, code_hash: null, attempts: 0, expires_at: exp, used_at: null, lang }, known.tg_chat_id);
      return { mode: "code" as const, rid: nonce, link };
    } catch {
      // бота заблокували або чат зник — підтверджуємо номер заново через посилання
    }
  }
  return { mode: "link" as const, rid: nonce, link };
}

const liveReq = (where: string, arg: string) =>
  getDb().prepare(`SELECT * FROM login_requests WHERE ${where} AND used_at IS NULL AND expires_at > ? ORDER BY id DESC LIMIT 1`).get(arg, now()) as Req | undefined;

type TgUpdate = { message?: { chat: { id: number; type: string }; from?: { id: number; language_code?: string }; text?: string; contact?: { phone_number: string; user_id?: number } } };

// Вебхук бота. Нічого не кидає назовні: Telegram повторює запит, якщо відповідь не 200.
export async function handleUpdate(u: TgUpdate) {
  const m = u.message;
  if (!m || m.chat.type !== "private") return;
  const chat = String(m.chat.id);
  const say = (text: string, extra: Record<string, unknown> = {}) => tg("sendMessage", { chat_id: chat, text, ...extra }).catch(() => {});

  const start = /^\/start(?:\s+([A-Za-z0-9_-]{10,64}))?$/.exec(m.text?.trim() || "");
  if (start) {
    const r = start[1] ? liveReq("nonce = ?", start[1]) : undefined;
    if (!r) return say(BOT[tgLang(m.from?.language_code)].hello);
    const t = BOT[botLang(r.lang)];
    getDb().prepare("UPDATE login_requests SET chat_id = ? WHERE id = ?").run(chat, r.id);
    return say(t.share, {
      reply_markup: { keyboard: [[{ text: t.button, request_contact: true }]], one_time_keyboard: true, resize_keyboard: true },
    });
  }

  const r = liveReq("chat_id = ?", chat);
  const t = BOT[r ? botLang(r.lang) : tgLang(m.from?.language_code)];
  if (m.contact) {
    if (!m.from || m.contact.user_id !== m.from.id) return say(t.own);
    if (!r) return say(t.stale, { reply_markup: { remove_keyboard: true } });
    if (normPhone(m.contact.phone_number) !== r.phone)
      return say(t.mismatch(prettyPhone(r.phone)), { reply_markup: { remove_keyboard: true } });
    await sendCode(r, chat).catch(() => {});
    return;
  }
  return say(t.idle);
}

export async function verifyCode(rid: unknown, codeRaw: unknown) {
  const nonce = String(rid ?? "").slice(0, 64), code = String(codeRaw ?? "").replace(/\D/g, "");
  const d = getDb();
  const r = liveReq("nonce = ?", nonce);
  if (!r || !r.code_hash) throw new AccountError("Код ще не надіслано або спроба застаріла. Почніть вхід ще раз.");
  if (r.attempts >= CODE_ATTEMPTS) throw new AccountError("Забагато невірних спроб. Почніть вхід ще раз.", 429);
  d.prepare("UPDATE login_requests SET attempts = attempts + 1 WHERE id = ?").run(r.id);
  const a = Buffer.from(sha(r.nonce + code)), b = Buffer.from(r.code_hash);
  if (code.length !== 6 || !timingSafeEqual(a, b)) throw new AccountError("Невірний код");
  d.prepare("UPDATE login_requests SET used_at = ? WHERE id = ?").run(now(), r.id);
  d.prepare(`INSERT INTO customers (phone, tg_chat_id, created_at, updated_at, last_login_at) VALUES (?, ?, ?, ?, ?)
    ON CONFLICT(phone) DO UPDATE SET tg_chat_id = excluded.tg_chat_id, last_login_at = excluded.last_login_at`).run(r.phone, r.chat_id, now(), now(), now());
  const c = d.prepare("SELECT id FROM customers WHERE phone = ?").get(r.phone) as { id: number };
  const token = randomBytes(32).toString("base64url");
  const exp = new Date(Date.now() + SESSION_DAYS * 864e5);
  d.prepare("DELETE FROM customer_sessions WHERE expires_at < ?").run(now());
  d.prepare("INSERT INTO customer_sessions (token_hash, customer_id, created_at, expires_at) VALUES (?, ?, ?, ?)").run(sha(token), c.id, now(), exp.toISOString());
  (await cookies()).set(COOKIE, token, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", expires: exp });
}

export type Customer = {
  id: number; phone: string; name: string | null; email: string | null; city: string | null; branch: string | null;
  np_city_ref: string | null; np_wh_ref: string | null; favorites: string; cart: string;
};

export async function currentCustomer() {
  const t = (await cookies()).get(COOKIE)?.value;
  if (!t) return null;
  return (getDb().prepare(`SELECT c.* FROM customer_sessions s JOIN customers c ON c.id = s.customer_id WHERE s.token_hash = ? AND s.expires_at > ?`).get(sha(t), now()) as Customer | undefined) ?? null;
}

export async function logoutCustomer() {
  const jar = await cookies();
  const t = jar.get(COOKIE)?.value;
  if (t) getDb().prepare("DELETE FROM customer_sessions WHERE token_hash = ?").run(sha(t));
  jar.delete(COOKIE);
}

// Кошик і обране: перевіряємо проти каталогу, щоб у базу не потрапило сміття.
export function cleanCart(v: unknown) {
  if (!Array.isArray(v)) return [];
  const out: { slug: string; size: Size; qty: number }[] = [];
  for (const l of v.slice(0, 30)) {
    const slug = String(l?.slug ?? ""), size = String(l?.size ?? "") as Size, qty = Math.floor(Number(l?.qty));
    if (getProduct(slug) && (SIZES as readonly string[]).includes(size) && qty >= 1 && !out.some((x) => x.slug === slug && x.size === size))
      out.push({ slug, size, qty: Math.min(qty, 5) });
  }
  return out;
}
export const cleanFavorites = (v: unknown) => (Array.isArray(v) ? [...new Set(v.map(String).filter((s) => getProduct(s)))].slice(0, 100) : []);

export function saveSync(id: number, cart: unknown, favorites: unknown) {
  getDb().prepare("UPDATE customers SET cart = ?, favorites = ?, updated_at = ? WHERE id = ?").run(JSON.stringify(cleanCart(cart)), JSON.stringify(cleanFavorites(favorites)), now(), id);
}

export function saveProfile(id: number, f: { name: string; email: string; city: string; branch: string; npCityRef: string | null; npWhRef: string | null }) {
  getDb().prepare("UPDATE customers SET name = ?, email = ?, city = ?, branch = ?, np_city_ref = ?, np_wh_ref = ?, updated_at = ? WHERE id = ?")
    .run(f.name || null, f.email || null, f.city || null, f.branch || null, f.npCityRef, f.npWhRef, now(), id);
}

// Замовлення покупця: телефон у замовленнях записаний по-різному (+380…, 067 …) — звіряємо останні 9 цифр.
export function customerOrders(phone: string) {
  const d = getDb();
  const digits = "replace(replace(replace(replace(replace(customer_phone, ' ', ''), '-', ''), '(', ''), ')', ''), '+', '')";
  const orders = d.prepare(`SELECT id, number, status, payment, paid, prepaid, carrier, city, branch, ttn, total, np_status, created_at
    FROM orders WHERE ${digits} LIKE ? ORDER BY id DESC LIMIT 50`).all("%" + phone.slice(-9)) as {
    id: number; number: string; status: string; payment: string; paid: number; prepaid: number; carrier: string; city: string; branch: string; ttn: string | null; total: number; np_status: string | null; created_at: string;
  }[];
  const items = d.prepare("SELECT slug, size, name, qty, price FROM order_items WHERE order_id = ?");
  return orders.map((o) => ({ ...o, items: (items.all(o.id) as { slug: string; size: string; name: string; qty: number; price: number }[]).map((i) => ({ ...i })) }));
}
