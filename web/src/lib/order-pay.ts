// Оплата замовлення з кошика (25.12.2026): суму рахує сайт за замовленням, а не покупець.
// Карткою онлайн — уся сума замовлення; накладений платіж — передоплата COD_PREPAY. Ті самі шлюзи й ФОП, що у футері (lib/pay.ts).
// Хто може платити: той, у кого є токен замовлення (отримує після оформлення і на сторінці відстеження після номера + телефону).
// Без токена за номером не дізнатися ні суми, ні складу замовлення.
import crypto from "node:crypto";
import { COD_PREPAY } from "./catalog";
import { getDb, now, tx } from "./db";
import { giftsOnRefund } from "./gift";
import { sendIssuedGifts } from "./gift-send";
import { broadcast } from "./notify";
import type { InvoiceRow } from "./pay";
import { getOrder, updateOrderFields, type OrderRow } from "./shop";

// Ключ — окремий PAY_LINK_SECRET, а поки його немає — секрет WayForPay (є лише на сервері). Без ключа в проді токенів немає взагалі.
const key = () => process.env.PAY_LINK_SECRET || process.env.WFP_SECRET || (process.env.NODE_ENV !== "production" ? "dev-only" : "");

export function payToken(number: string) {
  const k = key();
  return k ? crypto.createHmac("sha256", k).update(`order-pay:${number}`).digest("base64url").slice(0, 22) : "";
}
export function checkPayToken(number: string, token: unknown) {
  const want = payToken(number);
  if (!want || typeof token !== "string" || token.length !== want.length) return false;
  return crypto.timingSafeEqual(Buffer.from(want), Buffer.from(token));
}

const CLOSED = ["cancelled", "returned"];
export type Due = { amount: number; kind: "full" | "prepay" };
// Скільки ще можна сплатити онлайн. null — платити нічого (оплачено, скасовано, інший спосіб оплати).
export function orderDue(o: Pick<OrderRow, "status" | "payment" | "paid" | "total"> & { prepaid: number | null }): Due | null {
  if (CLOSED.includes(o.status) || o.paid) return null;
  if (o.payment === "card") return o.total > 0 ? { amount: o.total, kind: "full" } : null;
  if (o.payment === "cod") return (o.prepaid || 0) > 0 ? null : { amount: Math.min(COD_PREPAY, o.total), kind: "prepay" };
  return null;
}

const GATEWAY = { mono: "plata by mono", wfp: "WayForPay" } as const;

// Після вебхука, який справді змінив статус рахунку. Сповіщення — лише на успіх; заказ позначаємо сам, без менеджера.
export async function afterInvoiceStatus(inv: InvoiceRow, status: string) {
  const gw = GATEWAY[inv.provider];
  if (!inv.order_number) {
    if (status === "success") await broadcast({ kind: "order", title: `💳 Оплата ${inv.amount} ₴ — ${gw}`, body: `${inv.purpose}\nРахунок ${inv.ref}` }).catch(() => {});
    return;
  }
  const g = getOrder(inv.order_number);
  if (!g) return;
  const o = g.order, by = `оплата ${gw}`;
  if (status === "refunded") {
    // Гроші повернулись: знімаємо оплату/передоплату на цю суму й анулюємо невитрачені сертифікати замовлення (аудит 25.12.2026, Середньо 1).
    const notes = tx((d) => {
      const n = giftsOnRefund(d, o.id, by);
      d.prepare("INSERT INTO order_events (order_id, at, kind, note, by) VALUES (?, ?, 'edit', ?, ?)").run(o.id, now(), [`Банк повернув оплату ${inv.amount} ₴ (рахунок ${inv.ref})`, ...n].join("; "), by);
      return n;
    });
    if (o.payment === "cod" && (o.prepaid || 0) > 0) updateOrderFields(o.number, { prepaid: Math.max(0, (o.prepaid || 0) - Math.round(inv.amount)) }, by);
    else if (o.paid && inv.amount >= o.total) updateOrderFields(o.number, { paid: false }, by);
    await broadcast({ kind: "order", title: `↩️ ${o.number}: повернення ${inv.amount} ₴ — ${gw}`, body: [`Рахунок ${inv.ref}`, ...notes].join("\n"), link: `/admin/orders/${o.number}` }).catch(() => {});
    return;
  }
  if (status !== "success") return;
  let note = "";
  if (o.paid || CLOSED.includes(o.status)) {
    // Друга оплата того самого замовлення або оплата скасованого — гроші прийшли, рішення за менеджером.
    note = o.paid ? "⚠️ Замовлення вже було оплачене — повторна оплата, можливо, треба повернути" : "⚠️ Замовлення скасоване — оплату, можливо, треба повернути";
    getDb().prepare("INSERT INTO order_events (order_id, at, kind, note, by) VALUES (?, ?, 'edit', ?, ?)").run(o.id, now(), `Надійшла оплата ${inv.amount} ₴ (рахунок ${inv.ref}). ${note}`, by);
  } else if (o.payment === "cod") {
    // Друга передоплата — гроші зараховуємо, але менеджер має знати (аудит, Гігієна 1).
    if ((o.prepaid || 0) > 0) note = `⚠️ Передоплату вже вносили (${o.prepaid} ₴) — повторна, можливо, треба повернути`;
    updateOrderFields(o.number, { prepaid: (o.prepaid || 0) + Math.round(inv.amount) }, by);
  } else if (inv.amount >= o.total) {
    // Суму замовлення могли зменшити після виставлення рахунку — переплату показуємо (аудит, Гігієна 2).
    if (inv.amount > o.total) note = `⚠️ Переплата ${Math.round((inv.amount - o.total) * 100) / 100} ₴ — сума замовлення ${o.total} ₴`;
    const r = updateOrderFields(o.number, { paid: true }, by);
    if (r?.issued.length) void sendIssuedGifts(r.issued, r.order).catch(() => {});
  } else {
    note = `⚠️ Сума ${inv.amount} ₴ менша за замовлення ${o.total} ₴ — перевірте`;
    getDb().prepare("INSERT INTO order_events (order_id, at, kind, note, by) VALUES (?, ?, 'edit', ?, ?)").run(o.id, now(), `Надійшла оплата ${inv.amount} ₴ (рахунок ${inv.ref}). ${note}`, by);
  }
  if (note && !o.paid && !CLOSED.includes(o.status) && (o.payment === "cod" || inv.amount >= o.total))
    getDb().prepare("INSERT INTO order_events (order_id, at, kind, note, by) VALUES (?, ?, 'edit', ?, ?)").run(o.id, now(), note, by);
  const what = o.payment === "cod" ? "передоплата" : "оплата";
  await broadcast({ kind: "order", title: `💳 ${o.number}: ${what} ${inv.amount} ₴ — ${gw}`, body: `${o.customer_name}, ${o.customer_phone}${note ? `\n${note}` : ""}`, link: `/admin/orders/${o.number}` }).catch(() => {});
}
