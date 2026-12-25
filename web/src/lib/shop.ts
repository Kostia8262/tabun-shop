import "server-only";
import type { DatabaseSync } from "node:sqlite";
import { randomBytes } from "node:crypto";
import { getProduct, SIZES, type Size } from "./catalog";
import { getDb, now, skuOf, tx } from "./db";
import { NEXT_STATUS, stockState, statusLabel } from "./shop-meta";
import { livePrice } from "./productMeta";
import { GiftError, createPendingGifts, giftsOnCancel, giftsOnRestore, issueGiftsForOrder, redeemGift, type GiftCard } from "./gift";
import { GIFT_MAX_PER_ORDER, GIFT_SLUG, giftSku, isGiftAmount, isGiftSku, type GiftLine } from "./gift-meta";

export class ShopError extends Error {
  constructor(message: string, public status = 409) {
    super(message);
  }
}

export type Variant = { sku: string; slug: string; size: Size; on_hand: number; reserved: number; unit_cost: number; updated_at: string };

// ---------- Склад ----------

export function availability(): Record<string, number> {
  const rows = getDb().prepare("SELECT sku, on_hand - reserved AS a FROM variants").all() as { sku: string; a: number }[];
  return Object.fromEntries(rows.map((r) => [r.sku, r.a]));
}

export function listVariants(): Variant[] {
  return getDb().prepare("SELECT * FROM variants ORDER BY slug, size").all() as Variant[];
}

function variant(d: DatabaseSync, sku: string) {
  const v = d.prepare("SELECT * FROM variants WHERE sku = ?").get(sku) as Variant | undefined;
  if (!v) throw new ShopError(`Немає такого товару на складі: ${sku}`, 404);
  return v;
}

function applyMove(d: DatabaseSync, sku: string, kind: string, dOnHand: number, dReserved: number, o: { orderId?: number; note?: string; by?: string; unitCost?: number } = {}) {
  const v = variant(d, sku);
  const onHand = v.on_hand + dOnHand, reserved = v.reserved + dReserved;
  if (reserved < 0 || onHand < reserved) {
    const left = v.on_hand - v.reserved;
    throw new ShopError(left > 0 ? `${sku}: доступно лише ${left} шт.` : `${sku}: немає в наявності`);
  }
  d.prepare("UPDATE variants SET on_hand = ?, reserved = ?, updated_at = ? WHERE sku = ?").run(onHand, reserved, now(), sku);
  // Розмір був на нулі й знову з'явився після приходу, інвентаризації чи повернення — мітка «Знову в наявності».
  // Скасоване замовлення (release) мітку не ставить: куртка нікуди не зникала.
  if (v.on_hand - v.reserved <= 0 && onHand - reserved > 0 && (kind === "receive" || kind === "adjust" || kind === "return"))
    d.prepare("UPDATE variants SET restocked_at = ? WHERE sku = ?").run(now(), sku);
  d.prepare("INSERT INTO stock_moves (at, sku, kind, d_on_hand, d_reserved, unit_cost, order_id, note, by) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)")
    .run(now(), sku, kind, dOnHand, dReserved, o.unitCost ?? null, o.orderId ?? null, o.note ?? null, o.by ?? null);
  return { ...v, on_hand: onHand, reserved };
}

// Прихід: +qty, собівартість — середня зважена (якщо попередня невідома — береться нова).
export function receiveStock(sku: string, qty: number, unitCost: number | null, note: string, by: string) {
  if (!(qty >= 1 && qty <= 1000)) throw new ShopError("Кількість — від 1 до 1000", 422);
  return tx((d) => {
    const v = variant(d, sku);
    if (unitCost != null && unitCost >= 0) {
      const avg = v.on_hand > 0 && v.unit_cost > 0 ? Math.round((v.unit_cost * v.on_hand + unitCost * qty) / (v.on_hand + qty)) : unitCost;
      d.prepare("UPDATE variants SET unit_cost = ? WHERE sku = ?").run(avg, sku);
    }
    return applyMove(d, sku, "receive", qty, 0, { note, by, unitCost: unitCost ?? undefined });
  });
}

// Коригування до точного числа (інвентаризація) або списання (брак, подарунок).
export function setStock(sku: string, onHand: number, kind: "adjust" | "writeoff", note: string, by: string) {
  if (!(onHand >= 0 && onHand <= 10000)) throw new ShopError("Невірна кількість", 422);
  if (note.length < 3) throw new ShopError("Вкажіть причину", 422);
  return tx((d) => {
    const v = variant(d, sku);
    if (onHand < v.reserved) throw new ShopError(`У резерві ${v.reserved} шт. — менше поставити не можна, спершу скасуйте замовлення`, 409);
    if (onHand === v.on_hand) return v;
    return applyMove(d, sku, kind, onHand - v.on_hand, 0, { note, by });
  });
}

export function stockHistory(sku: string, limit = 50) {
  return getDb().prepare("SELECT m.*, o.number AS order_number FROM stock_moves m LEFT JOIN orders o ON o.id = m.order_id WHERE m.sku = ? ORDER BY m.id DESC LIMIT ?").all(sku, limit) as {
    id: number; at: string; kind: string; d_on_hand: number; d_reserved: number; unit_cost: number | null; note: string | null; by: string | null; order_number: string | null;
  }[];
}

// ---------- Замовлення ----------

export type OrderInput = {
  eventId?: string;
  channel: string;
  externalId?: string;
  status?: string;
  payment: string;
  paid?: boolean;
  customer: { name: string; phone: string; email?: string };
  delivery: { carrier: string; type: string; city: string; branch: string; npCityRef?: string; npWhRef?: string; recipientName?: string; recipientPhone?: string };
  items: { slug: string; size: Size; qty: number; price?: number }[];
  gifts?: GiftLine[];           // подарункові сертифікати, які купують цим замовленням
  giftCode?: string;            // сертифікат, яким оплачують частину замовлення
  promo?: string;
  discountPercent?: number;
  comment?: string;
  attribution?: Record<string, string>;
  ip?: string;
  ua?: string;
  by: string;
};

export function newNumber(prefix: string) {
  const d = new Date();
  const ymd = `${String(d.getFullYear()).slice(2)}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}`;
  return `${prefix}-${ymd}-${randomBytes(2).toString("hex").toUpperCase()}`;
}

export function findByEvent(eventId: string) {
  if (!eventId) return undefined;
  return getDb().prepare("SELECT number, total FROM orders WHERE event_id = ?").get(eventId) as { number: string; total: number } | undefined;
}

// Створення замовлення: перевірка залишку і резерв — в одній транзакції.
export function createOrder(input: OrderInput) {
  const merged: { slug: string; size: Size; qty: number; price: number; name: string; sale: boolean }[] = [];
  for (const it of input.items) {
    const p = getProduct(it.slug);
    if (!p || !SIZES.includes(it.size) || !(it.qty >= 1 && it.qty <= 20)) throw new ShopError("У кошику є недоступний товар — оновіть сторінку", 422);
    // Ціна з рядка — лише для ручних замовлень з адмінки; сайт ціну не передає: беремо живу (акція з адмінки), не p.price з коду.
    const price = it.price != null && it.price >= 0 ? Math.round(it.price) : (livePrice(p.slug) ?? p.price);
    const same = merged.find((m) => m.slug === p.slug && m.size === it.size);
    if (same) same.qty += it.qty;
    else merged.push({ slug: p.slug, size: it.size, qty: it.qty, price, name: p.name, sale: price < p.price });
  }
  const gifts = input.gifts || [];
  if (gifts.length > GIFT_MAX_PER_ORDER || gifts.some((g) => !isGiftAmount(g.amount))) throw new ShopError("Невірний номінал сертифіката", 422);
  if (!merged.length && !gifts.length) throw new ShopError("Кошик порожній", 422);
  // Сертифікат: лише онлайн-оплата (посилки немає — накладений платіж неможливий); не купує інший сертифікат; не разом із промокодом.
  if (gifts.length && input.channel === "site" && input.payment !== "card") throw new ShopError("Сертифікат оплачується лише карткою онлайн", 422);
  if (input.giftCode && gifts.length) throw new ShopError("Сертифікатом не можна оплатити інший сертифікат", 422);
  if (input.giftCode && (input.discountPercent || 0) > 0) throw new ShopError("Сертифікат не поєднується з промокодом", 422);
  const giftsSum = gifts.reduce((n, g) => n + g.amount, 0);
  const subtotal = merged.reduce((n, i) => n + i.price * i.qty, 0) + giftsSum;
  // Промокод не діє на товари зі знижкою (рішення власника 24.12): відсоток — лише від рядків за повною ціною.
  const promoBase = merged.reduce((n, i) => n + (i.sale ? 0 : i.price * i.qty), 0);
  const discount = Math.round((promoBase * (input.discountPercent || 0)) / 100);
  const status = input.status && stockState(input.status) !== "none" ? input.status : "new";
  const state = stockState(status);

  return tx((d) => {
    if (input.eventId) {
      const prev = d.prepare("SELECT number, total FROM orders WHERE event_id = ?").get(input.eventId) as { number: string; total: number } | undefined;
      if (prev) return { ...prev, duplicate: true };
    }
    const t = now();
    const number = newNumber(input.channel === "site" ? "T" : "M");
    const res = d.prepare(`INSERT INTO orders (number, event_id, channel, external_id, status, payment, paid, customer_name, customer_phone, customer_email,
      carrier, delivery_type, city, branch, np_city_ref, np_wh_ref, recipient_name, recipient_phone, subtotal, discount, promo, total, comment, attribution, ip, ua, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`).run(
      number, input.eventId || null, input.channel, input.externalId || null, status, input.payment, input.paid ? 1 : 0,
      input.customer.name, input.customer.phone, input.customer.email || null,
      input.delivery.carrier, input.delivery.type, input.delivery.city, input.delivery.branch,
      input.delivery.npCityRef || null, input.delivery.npWhRef || null,
      input.delivery.recipientName || null, input.delivery.recipientPhone || null,
      subtotal, discount, discount ? input.promo || null : null, subtotal - discount, input.comment || null,
      JSON.stringify(input.attribution || {}), input.ip || null, input.ua || null, t, t,
    );
    const orderId = Number(res.lastInsertRowid);
    let cogs = 0;
    for (const i of merged) {
      const sku = skuOf(i.slug, i.size);
      const v = variant(d, sku);
      cogs += v.unit_cost * i.qty;
      d.prepare("INSERT INTO order_items (order_id, sku, slug, size, name, qty, price, unit_cost) VALUES (?, ?, ?, ?, ?, ?, ?, ?)").run(orderId, sku, i.slug, i.size, i.name, i.qty, i.price, v.unit_cost);
      try {
        if (state === "reserved") applyMove(d, sku, "reserve", 0, i.qty, { orderId, by: input.by });
        else applyMove(d, sku, "sale", -i.qty, 0, { orderId, by: input.by });
      } catch (e) {
        if (e instanceof ShopError) {
          const left = v.on_hand - v.reserved;
          throw new ShopError(left > 0 ? `«${i.name}» розміру ${i.size} лишилось ${left} шт.` : `«${i.name}» розміру ${i.size} вже немає`);
        }
        throw e;
      }
    }
    for (const g of gifts)
      d.prepare("INSERT INTO order_items (order_id, sku, slug, size, name, qty, price, unit_cost) VALUES (?, ?, ?, '—', ?, 1, ?, 0)").run(orderId, giftSku(g.amount), GIFT_SLUG, `Подарунковий сертифікат ${g.amount} ₴`, g.amount);
    if (gifts.length) createPendingGifts(d, orderId, gifts, input.customer);
    let total = subtotal - discount, giftUsed = 0, giftCode: string | null = null;
    if (input.giftCode) {
      try {
        const r = redeemGift(d, input.giftCode, total, orderId, input.by);
        giftUsed = r.amount;
        giftCode = r.code;
      } catch (e) {
        if (e instanceof GiftError) throw new ShopError(e.message, e.status);
        throw e;
      }
      total -= giftUsed;
      // Сертифікат покрив усю суму — платити нічого.
      d.prepare("UPDATE orders SET gift_code = ?, gift_amount = ?, total = ?, paid = CASE WHEN ? = 0 THEN 1 ELSE paid END WHERE id = ?").run(giftCode, giftUsed, total, total, orderId);
    }
    d.prepare("UPDATE orders SET cogs = ? WHERE id = ?").run(cogs, orderId);
    d.prepare("INSERT INTO order_events (order_id, at, kind, note, by) VALUES (?, ?, 'created', ?, ?)").run(orderId, t, statusLabel(status), input.by);
    if (giftUsed) d.prepare("INSERT INTO order_events (order_id, at, kind, note, by) VALUES (?, ?, 'gift', ?, ?)").run(orderId, t, `Сертифікат ${giftCode}: списано ${giftUsed} ₴`, input.by);
    return { number, total, duplicate: false, orderId, items: merged, gifts, giftUsed, giftCode };
  });
}

export type OrderRow = {
  id: number; number: string; channel: string; external_id: string | null; status: string; payment: string; paid: number;
  customer_name: string; customer_phone: string; customer_email: string | null; recipient_name: string | null; recipient_phone: string | null; carrier: string; delivery_type: string; city: string; branch: string; ttn: string | null;
  np_city_ref: string | null; np_wh_ref: string | null; np_doc_ref: string | null; np_status: string | null; np_status_code: string | null; np_checked_at: string | null; prepaid: number;
  subtotal: number; discount: number; promo: string | null; gift_code: string | null; gift_amount: number; total: number; currency: string; shipping_cost: number; fees: number; cogs: number;
  comment: string | null; manager_note: string | null; attribution: string; created_at: string; updated_at: string;
};
export type OrderItem = { sku: string; slug: string; size: string; name: string; qty: number; price: number; unit_cost: number };

export function getOrder(number: string) {
  const d = getDb();
  const o = d.prepare("SELECT * FROM orders WHERE number = ?").get(number) as OrderRow | undefined;
  if (!o) return null;
  const items = d.prepare("SELECT sku, slug, size, name, qty, price, unit_cost FROM order_items WHERE order_id = ? ORDER BY id").all(o.id) as OrderItem[];
  const events = d.prepare("SELECT at, kind, note, by FROM order_events WHERE order_id = ? ORDER BY id DESC").all(o.id) as { at: string; kind: string; note: string | null; by: string | null }[];
  return { order: { ...o }, items: items.map((i) => ({ ...i })), events: events.map((e) => ({ ...e })) }; // звичайні обʼєкти для клієнтських компонентів
}

export function listOrders(f: { status?: string; channel?: string; q?: string; limit?: number }) {
  const where: string[] = [], args: (string | number)[] = [];
  if (f.status === "active") where.push("status IN ('new','confirmed','packed')");
  else if (f.status) { where.push("status = ?"); args.push(f.status); }
  if (f.channel) { where.push("channel = ?"); args.push(f.channel); }
  if (f.q) {
    where.push("(number LIKE ? OR customer_name LIKE ? OR customer_phone LIKE ? OR ttn LIKE ? OR external_id LIKE ?)");
    const like = `%${f.q}%`;
    args.push(like, like, like, like, like);
  }
  const sql = `SELECT o.*, (SELECT group_concat(name || ' ' || size || '×' || qty, ', ') FROM order_items WHERE order_id = o.id) AS items_text
    FROM orders o ${where.length ? "WHERE " + where.join(" AND ") : ""} ORDER BY id DESC LIMIT ?`;
  return getDb().prepare(sql).all(...args, f.limit ?? 200) as (OrderRow & { items_text: string })[];
}

// Зміна статусу з відповідними рухами складу.
export function setOrderStatus(number: string, to: string, by: string) {
  return tx((d) => {
    const o = d.prepare("SELECT id, status FROM orders WHERE number = ?").get(number) as { id: number; status: string } | undefined;
    if (!o) throw new ShopError("Замовлення не знайдено", 404);
    if (o.status === to) return o;
    const from = stockState(o.status), next = stockState(to);
    const items = d.prepare("SELECT sku, qty FROM order_items WHERE order_id = ?").all(o.id) as { sku: string; qty: number }[];
    const m = { orderId: o.id, by };
    for (const i of items) {
      if (isGiftSku(i.sku)) continue; // сертифікат — не товар складу
      if (from === "reserved" && next === "sold") applyMove(d, i.sku, "ship", -i.qty, -i.qty, m);
      else if (from === "reserved" && next === "none") applyMove(d, i.sku, "release", 0, -i.qty, m);
      else if (from === "sold" && next === "none") applyMove(d, i.sku, "return", i.qty, 0, m);
      else if (from === "sold" && next === "reserved") applyMove(d, i.sku, "unship", i.qty, i.qty, m);
      else if (from === "none" && next === "reserved") applyMove(d, i.sku, "reserve", 0, i.qty, m);
      else if (from === "none" && next === "sold") applyMove(d, i.sku, "sale", -i.qty, 0, m);
    }
    let giftNotes: string[] = [];
    try {
      if (from !== "none" && next === "none") giftNotes = giftsOnCancel(d, o.id, by);
      else if (from === "none" && next !== "none") giftNotes = giftsOnRestore(d, o.id, by);
    } catch (e) {
      if (e instanceof GiftError) throw new ShopError(e.message, e.status);
      throw e;
    }
    d.prepare("UPDATE orders SET status = ?, updated_at = ? WHERE id = ?").run(to, now(), o.id);
    d.prepare("INSERT INTO order_events (order_id, at, kind, note, by) VALUES (?, ?, 'status', ?, ?)").run(o.id, now(), `${statusLabel(o.status)} → ${statusLabel(to)}`, by);
    for (const n of giftNotes) d.prepare("INSERT INTO order_events (order_id, at, kind, note, by) VALUES (?, ?, 'gift', ?, ?)").run(o.id, now(), n, by);
    return { id: o.id, status: to };
  });
}

export function updateOrderFields(number: string, f: Partial<Pick<OrderRow, "ttn" | "carrier" | "delivery_type" | "city" | "branch" | "np_city_ref" | "np_wh_ref" | "np_doc_ref" | "np_status" | "np_status_code" | "np_checked_at" | "shipping_cost" | "fees" | "prepaid" | "manager_note" | "customer_name" | "customer_phone" | "customer_email" | "external_id">> & { paid?: boolean }, by: string) {
  return tx((d) => {
    const o = d.prepare("SELECT * FROM orders WHERE number = ?").get(number) as OrderRow | undefined;
    if (!o) throw new ShopError("Замовлення не знайдено", 404);
    const sets: string[] = [], args: (string | number | null)[] = [], notes: string[] = [];
    for (const [k, v] of Object.entries(f)) {
      if (v === undefined) continue;
      const val = k === "paid" ? (v ? 1 : 0) : (v as string | number | null);
      if ((o as Record<string, unknown>)[k] === val) continue;
      sets.push(`${k} = ?`);
      args.push(val);
      if (k === "ttn") notes.push(`ТТН: ${val || "—"}`);
      else if (k === "paid") notes.push(val ? "Оплачено" : "Оплату знято");
      else if (k === "prepaid") notes.push(`Передоплата: ${val} ₴`);
      else if (k !== "manager_note" && !k.startsWith("np_")) notes.push(`${k}: ${val ?? "—"}`);
    }
    if (!sets.length) return { issued: [] as GiftCard[], order: o };
    d.prepare(`UPDATE orders SET ${sets.join(", ")}, updated_at = ? WHERE id = ?`).run(...args, now(), o.id);
    if (notes.length) d.prepare("INSERT INTO order_events (order_id, at, kind, note, by) VALUES (?, ?, 'edit', ?, ?)").run(o.id, now(), notes.join("; "), by);
    // Оплату отримано — випускаємо коди куплених сертифікатів (якщо замовлення не скасоване).
    let issued: GiftCard[] = [];
    if (f.paid === true && !o.paid && stockState(o.status) !== "none") {
      issued = issueGiftsForOrder(d, o.id, by);
      for (const c of issued) d.prepare("INSERT INTO order_events (order_id, at, kind, note, by) VALUES (?, ?, 'gift', ?, ?)").run(o.id, now(), `Випущено сертифікат ${c.code} на ${c.amount} ₴`, by);
    }
    return { issued, order: { ...o, customer_email: (f.customer_email !== undefined ? f.customer_email : o.customer_email) as string | null } };
  });
}

export { NEXT_STATUS };

// ---------- Заявки на вишивку ----------

export function createCustomRequest(r: { eventId: string; name: string; phone: string; contact: string; size: string; base: string; motif: string; idea: string; photoLink: string; ref: string; attribution: Record<string, string>; ip: string }) {
  return tx((d) => {
    if (r.eventId) {
      const prev = d.prepare("SELECT number FROM custom_requests WHERE event_id = ?").get(r.eventId) as { number: string } | undefined;
      if (prev) return { number: prev.number, duplicate: true };
    }
    const number = newNumber("C"), t = now();
    d.prepare(`INSERT INTO custom_requests (number, event_id, name, phone, contact, size, base, motif, idea, photo_link, ref, attribution, ip, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`).run(number, r.eventId || null, r.name, r.phone, r.contact, r.size, r.base, r.motif, r.idea, r.photoLink, r.ref, JSON.stringify(r.attribution), r.ip, t, t);
    return { number, duplicate: false };
  });
}

// ---------- Звіти ----------

export function salesSummary(sinceIso: string) {
  const d = getDb();
  const sold = "status NOT IN ('cancelled','returned')";
  const total = d.prepare(`SELECT count(*) AS orders, coalesce(sum(total),0) AS revenue, coalesce(sum(cogs),0) AS cogs, coalesce(sum(fees),0) AS fees, coalesce(sum(shipping_cost),0) AS shipping FROM orders WHERE created_at >= ? AND ${sold}`).get(sinceIso) as { orders: number; revenue: number; cogs: number; fees: number; shipping: number };
  const byChannel = d.prepare(`SELECT channel, count(*) AS orders, coalesce(sum(total),0) AS revenue, coalesce(sum(total - cogs - fees - shipping_cost),0) AS margin FROM orders WHERE created_at >= ? AND ${sold} GROUP BY channel ORDER BY revenue DESC`).all(sinceIso) as { channel: string; orders: number; revenue: number; margin: number }[];
  const bySource = d.prepare(`SELECT coalesce(nullif(json_extract(attribution,'$.utm_source'),''), CASE WHEN json_extract(attribution,'$.fbclid') IS NOT NULL THEN 'facebook (без utm)' WHEN json_extract(attribution,'$.gclid') IS NOT NULL THEN 'google (без utm)' ELSE '— без міток' END) AS source,
      count(*) AS orders, coalesce(sum(total),0) AS revenue FROM orders WHERE created_at >= ? AND ${sold} AND channel = 'site' GROUP BY source ORDER BY revenue DESC LIMIT 10`).all(sinceIso) as { source: string; orders: number; revenue: number }[];
  const cancelled = (d.prepare("SELECT count(*) AS n FROM orders WHERE created_at >= ? AND status IN ('cancelled','returned')").get(sinceIso) as { n: number }).n;
  return { ...total, byChannel, bySource, cancelled };
}

export function statusCounts() {
  const rows = getDb().prepare("SELECT status, count(*) AS n FROM orders GROUP BY status").all() as { status: string; n: number }[];
  return Object.fromEntries(rows.map((r) => [r.status, r.n])) as Record<string, number>;
}

export function yearRevenue() {
  const y = `${new Date().getFullYear()}-01-01`;
  return (getDb().prepare("SELECT coalesce(sum(total),0) AS s FROM orders WHERE created_at >= ? AND status NOT IN ('cancelled','returned')").get(y) as { s: number }).s;
}
