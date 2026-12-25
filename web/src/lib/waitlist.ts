import "server-only";
import { getProduct, ptext, SIZES, type Size } from "./catalog";
import { getDb, now, skuOf } from "./db";
import { broadcast } from "./notify";
import { tg } from "./customer";
import type { Lang } from "./i18n";

// «Повідомити про надходження»: покупець лишає телефон або email на розмір, якого немає.
// Коли розмір знову з'являється (прихід, інвентаризація, повернення), тим, хто входив у кабінет через Telegram-бот,
// бот пише сам; решту власник бачить у сповіщенні й на «Складі» і пише вручну.

export type WaitRow = { id: number; sku: string; contact: string; kind: "phone" | "email"; lang: string; customer_id: number | null; created_at: string; notified_at: string | null; channel: string | null };

export class WaitlistError extends Error {
  constructor(message: string, public status = 422) {
    super(message);
  }
}

const EMAIL = /^[^\s@]{1,64}@[^\s@]+\.[^\s@]{2,}$/;

/** Телефон України (+380…) → 380XXXXXXXXX; email — як є, малими. Інакше null. */
export function cleanContact(raw: unknown): { contact: string; kind: "phone" | "email" } | null {
  const v = String(raw ?? "").trim().slice(0, 120);
  if (EMAIL.test(v)) return { contact: v.toLowerCase(), kind: "email" };
  const d = v.replace(/\D/g, "");
  const phone = d.length === 12 && d.startsWith("380") ? d : d.length === 10 && d.startsWith("0") ? `38${d}` : "";
  return phone ? { contact: phone, kind: "phone" } : null;
}

export function addToWaitlist(slug: string, size: string, rawContact: unknown, lang: Lang, ip: string, customerId: number | null) {
  const p = getProduct(slug);
  if (!p || !SIZES.includes(size as Size)) throw new WaitlistError("Немає такого товару", 404);
  const c = cleanContact(rawContact);
  if (!c) throw new WaitlistError(lang === "en" ? "Enter a phone number (+380…) or an email" : "Вкажіть телефон (+380…) або email");
  const d = getDb();
  const sku = skuOf(slug, size);
  // Повторна заявка на той самий розмір — не дублюємо.
  const dup = d.prepare("SELECT id FROM stock_waitlist WHERE sku = ? AND contact = ? AND notified_at IS NULL").get(sku, c.contact);
  if (!dup) {
    const open = d.prepare("SELECT count(*) AS n FROM stock_waitlist WHERE ip = ? AND created_at > ?").get(ip, new Date(Date.now() - 86_400_000).toISOString()) as { n: number };
    if (open.n >= 20) throw new WaitlistError(lang === "en" ? "Too many requests" : "Забагато заявок", 429);
    d.prepare("INSERT INTO stock_waitlist (sku, contact, kind, lang, customer_id, ip, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)")
      .run(sku, c.contact, c.kind, lang, customerId, ip, now());
  }
  return { sku, kind: c.kind };
}

/** Хто чекає, по розмірах: { sku: кількість } — для «Складу». */
export function waitingCounts(): Record<string, number> {
  const rows = getDb().prepare("SELECT sku, count(*) AS n FROM stock_waitlist WHERE notified_at IS NULL GROUP BY sku").all() as { sku: string; n: number }[];
  return Object.fromEntries(rows.map((r) => [r.sku, Number(r.n)]));
}

/** Усі, хто чекає, по розмірах — для «Складу». */
export function waitingAll(): Record<string, WaitRow[]> {
  const rows = getDb().prepare("SELECT * FROM stock_waitlist WHERE notified_at IS NULL ORDER BY id").all() as WaitRow[];
  const out: Record<string, WaitRow[]> = {};
  for (const r of rows) (out[r.sku] ??= []).push({ ...r });
  return out;
}

export function waitingFor(sku: string): WaitRow[] {
  return getDb().prepare("SELECT * FROM stock_waitlist WHERE sku = ? AND notified_at IS NULL ORDER BY id").all(sku) as WaitRow[];
}

export function markNotified(sku: string, channel: "manual" | "telegram", ids?: number[]) {
  const d = getDb();
  if (ids) for (const id of ids) d.prepare("UPDATE stock_waitlist SET notified_at = ?, channel = ? WHERE id = ? AND sku = ? AND notified_at IS NULL").run(now(), channel, id, sku);
  else d.prepare("UPDATE stock_waitlist SET notified_at = ?, channel = ? WHERE sku = ? AND notified_at IS NULL").run(now(), channel, sku);
}

const SITE = process.env.SITE_URL || "https://tabun.mycomputer.education";

/**
 * Після зміни залишку: для кожного розміру, що став доступним і має чергу, — бот пише тим, у кого є чат,
 * а власнику — одне сповіщення зі списком решти контактів. Помилки бота не ламають збереження складу.
 */
export async function restockFollowUp(skus: string[]) {
  const d = getDb();
  for (const sku of new Set(skus)) {
    const v = d.prepare("SELECT slug, size, on_hand - reserved AS a FROM variants WHERE sku = ?").get(sku) as { slug: string; size: string; a: number } | undefined;
    if (!v || v.a <= 0) continue;
    const rows = waitingFor(sku);
    if (!rows.length) continue;
    const p = getProduct(v.slug);
    if (!p) continue;
    const manual: WaitRow[] = [];
    for (const r of rows) {
      const lang: Lang = r.lang === "en" ? "en" : "uk";
      const chat = r.kind === "phone"
        ? (d.prepare("SELECT tg_chat_id FROM customers WHERE phone = ? AND tg_chat_id IS NOT NULL").get(r.contact) as { tg_chat_id: string } | undefined)?.tg_chat_id
        : undefined;
      if (!chat) { manual.push(r); continue; }
      const name = ptext(p, lang).name;
      const url = `${SITE}${lang === "en" ? "/en" : ""}/product/${v.slug}`;
      const text = lang === "en"
        ? `Good news: ${name} is back in size ${v.size}.\n${url}`
        : `${name} знову є в розмірі ${v.size}.\n${url}`;
      try {
        await tg("sendMessage", { chat_id: chat, text });
        markNotified(sku, "telegram", [r.id]);
      } catch {
        manual.push(r);
      }
    }
    if (manual.length) {
      const list = manual.map((r) => (r.kind === "phone" ? `+${r.contact}` : r.contact)).join(", ");
      await broadcast({
        kind: "stock",
        title: `Знову є: ${p.name}, ${v.size} — чекають ${manual.length}`,
        body: `Напишіть їм: ${list}. Після цього позначте «Повідомлено» на «Складі».`,
        link: "/admin/stock",
      }).catch(() => {});
    }
  }
}
