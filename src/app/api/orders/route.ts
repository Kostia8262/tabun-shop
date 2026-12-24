import { SIZES, getProduct, type Size, FREE_SHIPPING_FROM } from "@/lib/catalog";
import { appendRecord, cleanAttribution, clientIp, json, newNumber, notify, promoPercent, rateLimited, readBody, str } from "@/lib/server";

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
  const deliveryType = d.type === "np-courier" ? "np-courier" : "np-branch";
  const payment = b.payment === "cod" ? "cod" : "card";
  if (name.length < 2 || phone.replace(/\D/g, "").length < 10 || !city || !branch) return json({ error: "Заповніть контакти й доставку" }, 422);
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json({ error: "Перевірте e-mail" }, 422);

  // Позиції перераховуємо з каталогу: ціни й залишки з браузера не беремо.
  if (!Array.isArray(b.items) || b.items.length === 0 || b.items.length > 20) return json({ error: "Кошик порожній" }, 422);
  const items: { slug: string; name: string; size: Size; qty: number; price: number }[] = [];
  for (const raw of b.items as Record<string, unknown>[]) {
    const p = getProduct(str(raw?.slug, 60));
    const size = str(raw?.size, 4) as Size;
    const qty = Math.floor(Number(raw?.qty));
    if (!p || !SIZES.includes(size) || !(qty >= 1 && qty <= 5)) return json({ error: "У кошику є недоступний товар" }, 422);
    if (p.stock[size] < qty) return json({ error: `«${p.name}» розміру ${size} лишилось ${p.stock[size]} шт.` }, 409);
    items.push({ slug: p.slug, name: p.name, size, qty, price: p.price });
  }
  const subtotal = items.reduce((n, i) => n + i.price * i.qty, 0);
  const promo = str(b.promo, 30).toUpperCase();
  const percent = promoPercent(promo);
  const discount = Math.round((subtotal * percent) / 100);
  const total = subtotal - discount;
  const number = newNumber("T");

  await appendRecord("orders", {
    number,
    created_at: new Date().toISOString(),
    status: "new",
    items,
    subtotal,
    promo: percent ? promo : "",
    discount,
    total,
    free_shipping: subtotal >= FREE_SHIPPING_FROM,
    customer: { name, phone, email },
    delivery: { type: deliveryType, city, branch },
    payment,
    comment: str(b.comment, 1000),
    attribution: cleanAttribution(b.attribution),
    event_id: str(b.eventId, 64),
    ip,
    ua: str(req.headers.get("user-agent"), 200),
  });
  await notify(`🛒 TABUN ${number}: ${total} ₴\n${items.map((i) => `${i.name} ${i.size}×${i.qty}`).join("\n")}\n${name}, ${phone}\n${city}, ${branch}`);
  return json({ ok: true, number, total });
}
