import "server-only";
import type { DatabaseSync } from "node:sqlite";
import { randomInt } from "node:crypto";
import { getDb, now, tx } from "./db";
import { GIFT_ALPHABET, GIFT_CODE_RE, GIFT_VALID_MONTHS, normalizeGiftCode, type GiftLine } from "./gift-meta";

// Подарункові сертифікати: випуск після оплати, списання в замовленні, повернення при скасуванні.
// Усе, що міняє баланс, кличеться всередині tx() з lib/shop.ts — разом із самим замовленням.

export class GiftError extends Error {
  constructor(message: string, public status = 409, public reason: "notFound" | "pending" | "used" | "expired" | "void" | "rule" = "rule") {
    super(message);
  }
}

export type GiftCard = {
  id: number; code: string | null; amount: number; balance: number; order_id: number;
  buyer_name: string | null; buyer_phone: string | null; buyer_email: string | null;
  to_name: string | null; from_name: string | null; message: string | null; recipient: string | null;
  status: string; void_reason: string | null; issued_at: string | null; expires_at: string | null; created_at: string; updated_at: string;
};

function newCode(d: DatabaseSync) {
  const exists = d.prepare("SELECT 1 FROM gift_cards WHERE code = ?");
  for (;;) {
    let s = "";
    for (let i = 0; i < 8; i++) s += GIFT_ALPHABET[randomInt(GIFT_ALPHABET.length)];
    const code = `TABUN-${s.slice(0, 4)}-${s.slice(4)}`;
    if (!exists.get(code)) return code;
  }
}

function addMonths(iso: string, m: number) {
  const d = new Date(iso);
  d.setMonth(d.getMonth() + m);
  return d.toISOString();
}

function move(d: DatabaseSync, cardId: number, orderId: number | null, amount: number, kind: string, by: string, note?: string) {
  d.prepare("INSERT INTO gift_card_moves (card_id, order_id, amount, kind, at, by, note) VALUES (?, ?, ?, ?, ?, ?, ?)").run(cardId, orderId, amount, kind, now(), by, note ?? null);
}

// Строк минув — статус оновлюється при першому ж зверненні до коду.
function expireIfDue(d: DatabaseSync, c: GiftCard) {
  if (c.status === "active" && c.expires_at && c.expires_at < now()) {
    d.prepare("UPDATE gift_cards SET status = 'expired', updated_at = ? WHERE id = ?").run(now(), c.id);
    return { ...c, status: "expired" };
  }
  return c;
}

const REASON_TEXT: Record<string, string> = {
  notFound: "Такого сертифіката немає — перевірте код",
  pending: "Сертифікат ще не оплачено",
  used: "Сертифікат уже використано повністю",
  expired: "Строк дії сертифіката минув",
  void: "Сертифікат анульовано",
};

/** Знайти чинний сертифікат за кодом або кинути GiftError з причиною. */
function activeCard(d: DatabaseSync, raw: string) {
  const code = normalizeGiftCode(raw);
  if (!GIFT_CODE_RE.test(code)) throw new GiftError(REASON_TEXT.notFound, 404, "notFound");
  let c = d.prepare("SELECT * FROM gift_cards WHERE code = ?").get(code) as GiftCard | undefined;
  if (!c) throw new GiftError(REASON_TEXT.notFound, 404, "notFound");
  c = expireIfDue(d, c);
  if (c.status !== "active") throw new GiftError(REASON_TEXT[c.status] || REASON_TEXT.void, 409, (c.status as GiftError["reason"]) || "void");
  return c;
}

/** Перевірка коду з вітрини: лише залишок і строк, без даних покупця. */
export function checkGift(raw: string) {
  const c = activeCard(getDb(), raw);
  return { code: c.code!, balance: c.balance, expiresAt: c.expires_at };
}

export const looksLikeGift = (raw: string) => GIFT_CODE_RE.test(normalizeGiftCode(raw));

// ---------- Усередині транзакції замовлення ----------

/** Сертифікати, куплені цим замовленням: рядки без коду, чекають оплати. */
export function createPendingGifts(d: DatabaseSync, orderId: number, lines: GiftLine[], buyer: { name: string; phone: string; email?: string }) {
  const t = now();
  const ins = d.prepare(`INSERT INTO gift_cards (amount, balance, order_id, buyer_name, buyer_phone, buyer_email, to_name, from_name, message, recipient, status, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?, ?)`);
  for (const g of lines) ins.run(g.amount, g.amount, orderId, buyer.name, buyer.phone, buyer.email || null, g.toName || null, g.fromName || null, g.message || null, g.recipient || null, t, t);
}

/** Списати з сертифіката не більше max. Повертає код і списану суму. */
export function redeemGift(d: DatabaseSync, raw: string, max: number, orderId: number, by: string) {
  const c = activeCard(d, raw);
  const use = Math.min(c.balance, Math.max(0, max));
  if (use <= 0) return { code: c.code!, amount: 0 };
  const left = c.balance - use;
  d.prepare("UPDATE gift_cards SET balance = ?, status = ?, updated_at = ? WHERE id = ?").run(left, left === 0 ? "used" : "active", now(), c.id);
  move(d, c.id, orderId, -use, "redeem", by);
  return { code: c.code!, amount: use };
}

/** Замовлення оплачено: кожному сертифікату «чекає оплати» — код і строк. Повертає випущені. */
export function issueGiftsForOrder(d: DatabaseSync, orderId: number, by: string) {
  const pending = d.prepare("SELECT * FROM gift_cards WHERE order_id = ? AND status = 'pending' AND code IS NULL").all(orderId) as GiftCard[];
  const out: GiftCard[] = [];
  for (const c of pending) {
    const t = now(), code = newCode(d), exp = addMonths(t, GIFT_VALID_MONTHS);
    d.prepare("UPDATE gift_cards SET code = ?, status = 'active', issued_at = ?, expires_at = ?, updated_at = ? WHERE id = ?").run(code, t, exp, t, c.id);
    move(d, c.id, orderId, c.amount, "issue", by);
    out.push({ ...c, code, status: "active", issued_at: t, expires_at: exp });
  }
  return out;
}

/**
 * Замовлення скасовано або повернуто:
 *  — списане з сертифіката повертається на баланс (і код знову діє, якщо був «використано»);
 *  — куплені цим замовленням сертифікати: не оплачені або ще не витрачені — анулюються;
 *    частково витрачений лишається як є — рішення за менеджером (повертається текстом для історії).
 */
export function giftsOnCancel(d: DatabaseSync, orderId: number, by: string) {
  const notes: string[] = [];
  const spent = d.prepare("SELECT card_id, sum(amount) AS s FROM gift_card_moves WHERE order_id = ? AND kind IN ('redeem','refund') GROUP BY card_id").all(orderId) as { card_id: number; s: number }[];
  for (const r of spent) {
    if (r.s >= 0) continue;
    const c = d.prepare("SELECT * FROM gift_cards WHERE id = ?").get(r.card_id) as GiftCard;
    const back = Math.min(-r.s, c.amount - c.balance);
    if (back <= 0) continue;
    const status = c.status === "used" ? "active" : c.status;
    d.prepare("UPDATE gift_cards SET balance = balance + ?, status = ?, updated_at = ? WHERE id = ?").run(back, status, now(), c.id);
    move(d, c.id, orderId, back, "refund", by);
    notes.push(`Сертифікат ${c.code}: повернуто ${back} ₴ на баланс`);
  }
  const bought = d.prepare("SELECT * FROM gift_cards WHERE order_id = ? AND status IN ('pending','active')").all(orderId) as GiftCard[];
  for (const c of bought) {
    if (c.status === "active" && c.balance < c.amount) {
      notes.push(`Сертифікат ${c.code} уже частково витрачено (залишок ${c.balance} ₴) — не анульовано, вирішіть вручну`);
      continue;
    }
    d.prepare("UPDATE gift_cards SET status = 'void', void_reason = 'order_cancelled', updated_at = ? WHERE id = ?").run(now(), c.id);
    move(d, c.id, orderId, 0, "void", by, "замовлення скасовано");
    notes.push(c.code ? `Сертифікат ${c.code} анульовано` : `Сертифікат на ${c.amount} ₴ не буде випущено`);
  }
  return notes;
}

/**
 * Банк повернув оплату замовлення (вебхук, 25.12.2026, аудит Середньо 1): куплені ним сертифікати, ще не витрачені, — анулюються,
 * щоб не можна було купити, витратити код і оскаржити платіж. Частково витрачений — лише попередження менеджеру.
 */
export function giftsOnRefund(d: DatabaseSync, orderId: number, by: string) {
  const notes: string[] = [];
  const bought = d.prepare("SELECT * FROM gift_cards WHERE order_id = ? AND status IN ('pending','active')").all(orderId) as GiftCard[];
  for (const c of bought) {
    if (c.status === "active" && c.balance < c.amount) {
      notes.push(`⚠️ Сертифікат ${c.code} уже витрачено частково (залишок ${c.balance} ₴), а оплату повернено — вирішіть вручну`);
      continue;
    }
    d.prepare("UPDATE gift_cards SET status = 'void', void_reason = 'payment_refunded', updated_at = ? WHERE id = ?").run(now(), c.id);
    move(d, c.id, orderId, 0, "void", by, "банк повернув оплату");
    notes.push(c.code ? `Сертифікат ${c.code} анульовано — оплату повернено` : `Сертифікат на ${c.amount} ₴ не буде випущено`);
  }
  return notes;
}

/** Скасування відкотили (замовлення знову в роботі): списати з сертифіката ще раз і повернути анульовані скасуванням. */
export function giftsOnRestore(d: DatabaseSync, orderId: number, by: string) {
  const notes: string[] = [];
  const net = d.prepare("SELECT card_id, sum(amount) AS s, sum(CASE WHEN amount < 0 THEN -amount ELSE 0 END) AS spent FROM gift_card_moves WHERE order_id = ? AND kind IN ('redeem','refund') GROUP BY card_id").all(orderId) as { card_id: number; s: number; spent: number }[];
  for (const r of net) {
    if (r.s < 0) continue; // ще списано — нічого не робимо
    const o = d.prepare("SELECT gift_amount FROM orders WHERE id = ?").get(orderId) as { gift_amount: number };
    const c = d.prepare("SELECT * FROM gift_cards WHERE id = ?").get(r.card_id) as GiftCard;
    const need = o.gift_amount;
    if (need <= 0) continue;
    if (!(c.status === "active" || c.status === "used") || c.balance < need)
      throw new GiftError(`Сертифікат ${c.code}: залишок ${c.balance} ₴, а замовлення списувало ${need} ₴ — повернути його в роботу не можна. Змініть суму вручну або оформіть нове.`);
    const left = c.balance - need;
    d.prepare("UPDATE gift_cards SET balance = ?, status = ?, updated_at = ? WHERE id = ?").run(left, left === 0 ? "used" : "active", now(), c.id);
    move(d, c.id, orderId, -need, "redeem", by, "скасування відкликано");
    notes.push(`Сертифікат ${c.code}: знову списано ${need} ₴`);
  }
  const voided = d.prepare("SELECT * FROM gift_cards WHERE order_id = ? AND status = 'void' AND void_reason = 'order_cancelled'").all(orderId) as GiftCard[];
  for (const c of voided) {
    d.prepare("UPDATE gift_cards SET status = ?, void_reason = NULL, updated_at = ? WHERE id = ?").run(c.code ? "active" : "pending", now(), c.id);
    notes.push(c.code ? `Сертифікат ${c.code} знову діє` : `Сертифікат на ${c.amount} ₴ знову чекає оплати`);
  }
  return notes;
}

// ---------- Адмінка ----------

export function giftsOfOrder(orderId: number) {
  return (getDb().prepare("SELECT * FROM gift_cards WHERE order_id = ? ORDER BY id").all(orderId) as GiftCard[]).map((c) => ({ ...c }));
}

export function listGifts(f: { q?: string; status?: string; limit?: number }) {
  const d = getDb();
  // Строки дії: протерміновані позначаємо перед показом списку.
  d.prepare("UPDATE gift_cards SET status = 'expired', updated_at = ? WHERE status = 'active' AND expires_at < ?").run(now(), now());
  const where: string[] = [], args: (string | number)[] = [];
  if (f.status) { where.push("g.status = ?"); args.push(f.status); }
  if (f.q) {
    const q = f.q.trim();
    const code = normalizeGiftCode(q);
    where.push("(g.code LIKE ? OR g.code = ? OR g.buyer_name LIKE ? OR g.buyer_phone LIKE ? OR g.buyer_email LIKE ? OR g.to_name LIKE ? OR g.recipient LIKE ? OR o.number LIKE ?)");
    const like = `%${q.toUpperCase()}%`;
    args.push(like, code, `%${q}%`, `%${q}%`, `%${q}%`, `%${q}%`, `%${q}%`, like);
  }
  const sql = `SELECT g.*, o.number AS order_number, o.paid AS order_paid FROM gift_cards g LEFT JOIN orders o ON o.id = g.order_id
    ${where.length ? "WHERE " + where.join(" AND ") : ""} ORDER BY g.id DESC LIMIT ?`;
  return (d.prepare(sql).all(...args, f.limit ?? 300) as (GiftCard & { order_number: string | null; order_paid: number | null })[]).map((r) => ({ ...r }));
}

export function giftMoves(cardId: number) {
  return (getDb().prepare("SELECT m.*, o.number AS order_number FROM gift_card_moves m LEFT JOIN orders o ON o.id = m.order_id WHERE m.card_id = ? ORDER BY m.id DESC").all(cardId) as { id: number; amount: number; kind: string; at: string; by: string | null; note: string | null; order_number: string | null }[]).map((r) => ({ ...r }));
}

export function giftTotals() {
  return { ...(getDb().prepare("SELECT count(*) AS n, coalesce(sum(CASE WHEN status = 'active' THEN balance END), 0) AS open FROM gift_cards WHERE status != 'pending'").get() as { n: number; open: number }) };
}

/** Ручне анулювання (втрачено, шахрайство). Рядок лишається, баланс — як був, для історії. */
export function voidGift(id: number, note: string, by: string) {
  return tx((d) => {
    const c = d.prepare("SELECT * FROM gift_cards WHERE id = ?").get(id) as GiftCard | undefined;
    if (!c) throw new GiftError("Сертифікат не знайдено", 404);
    if (c.status === "void") return c;
    d.prepare("UPDATE gift_cards SET status = 'void', void_reason = 'manual', updated_at = ? WHERE id = ?").run(now(), id);
    move(d, id, null, 0, "void", by, note || "анульовано вручну");
    return c;
  });
}
