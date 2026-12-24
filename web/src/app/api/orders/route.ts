import { SIZES, type Size } from "@/lib/catalog";
import { cleanAttribution, clientIp, json, promoPercent, rateLimited, readBody, str } from "@/lib/server";
import { createOrder, findByEvent, ShopError } from "@/lib/shop";
import { broadcast, lowStockEvents } from "@/lib/notify";
import { carrierLabel, paymentLabel } from "@/lib/shop-meta";

const DELIVERY: Record<string, { carrier: string; type: string }> = {
  "np-branch": { carrier: "np", type: "branch" },
  "np-courier": { carrier: "np", type: "courier" },
  "up-branch": { carrier: "ukrposhta", type: "branch" },
};

export async function POST(req: Request) {
  const ip = clientIp(req);
  if (rateLimited(`order:${ip}`, 5)) return json({ error: "Забагато спроб, зачекайте хвилину" }, 429);
  const b = await readBody(req);
  if (!b) return json({ error: "Неправильний запит" }, 400);
  if (str(b.website)) return json({ ok: true, number: "T-0", total: 0 }); // бот заповнив пастку

  const c = (b.customer || {}) as Record<string, unknown>;
  const d = (b.delivery || {}) as Record<string, unknown>;
  const name = str(c.name, 80), phone = str(c.phone, 20), email = str(c.email, 120);
  const city = str(d.city, 80), branch = str(d.branch, 160);
  // Ref-и з довідника НП (якщо клієнт обрав зі списку). Лише формат UUID — інше відкидаємо.
  const uuid = (v: unknown) => { const x = str(v, 40); return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(x) ? x : ""; };
  const npCityRef = uuid(d.npCityRef), npWhRef = uuid(d.npWhRef);
  const delivery = DELIVERY[str(d.type, 20)] || DELIVERY["np-branch"];
  const payment = b.payment === "cod" ? "cod" : "card";
  if (name.length < 2 || phone.replace(/\D/g, "").length < 10 || !city || !branch) return json({ error: "Заповніть контакти й доставку" }, 422);
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json({ error: "Перевірте e-mail" }, 422);
  if (!Array.isArray(b.items) || b.items.length === 0 || b.items.length > 20) return json({ error: "Кошик порожній" }, 422);

  const eventId = str(b.eventId, 64);
  const prev = findByEvent(eventId);
  if (prev) return json({ ok: true, number: prev.number, total: prev.total });

  const items: { slug: string; size: Size; qty: number }[] = [];
  for (const raw of b.items as Record<string, unknown>[]) {
    const size = str(raw?.size, 4) as Size, qty = Math.floor(Number(raw?.qty));
    if (!SIZES.includes(size) || !(qty >= 1 && qty <= 5)) return json({ error: "У кошику є недоступний товар — оновіть сторінку" }, 422);
    items.push({ slug: str(raw?.slug, 60), size, qty });
  }
  // Більше 5 однакових — навіть якщо рядки розбиті
  const perSku = new Map<string, number>();
  for (const i of items) perSku.set(`${i.slug}-${i.size}`, (perSku.get(`${i.slug}-${i.size}`) || 0) + i.qty);
  if ([...perSku.values()].some((q) => q > 5)) return json({ error: "Не більше 5 однакових курток в одному замовленні" }, 409);

  const promo = str(b.promo, 30).toUpperCase();
  try {
    const r = createOrder({
      eventId, channel: "site", payment, customer: { name, phone, email },
      delivery: { ...delivery, city, branch, ...(delivery.carrier === "np" ? { npCityRef, npWhRef } : {}) }, items, promo, discountPercent: promoPercent(promo),
      comment: str(b.comment, 1000), attribution: cleanAttribution(b.attribution), ip, ua: str(req.headers.get("user-agent"), 200), by: "site",
    });
    if (!r.duplicate && r.items) {
      const body = `${r.items.map((i) => `${i.name} ${i.size} × ${i.qty}`).join("\n")}\n${r.total} ₴ · ${paymentLabel(payment)}\n${name}, ${phone}\n${carrierLabel(delivery.carrier)}: ${city}, ${branch}`;
      void (async () => {
        await broadcast({ kind: "order", title: `🛒 Нове замовлення ${r.number}`, body, link: `/admin/orders/${r.number}` });
        for (const e of lowStockEvents(r.items.map((i) => `${i.slug}-${i.size}`))) await broadcast(e);
      })().catch(() => {});
    }
    return json({ ok: true, number: r.number, total: r.total });
  } catch (e) {
    if (e instanceof ShopError) return json({ error: e.message }, e.status);
    throw e;
  }
}
