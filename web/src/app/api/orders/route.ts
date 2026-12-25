import { SIZES, type Size } from "@/lib/catalog";
import { cleanAttribution, clientIp, json, promoPercent, rateLimited, readBody, str } from "@/lib/server";
import { createOrder, findByEvent, getOrder, ShopError } from "@/lib/shop";
import { cleanMeta, sendMetaEvent } from "@/lib/meta-capi";
import { normPhone } from "@/lib/customer";
import { isPersonName, isUaMobile } from "@/lib/phone";
import { orderDue, payToken } from "@/lib/order-pay";
import { broadcast, lowStockEvents } from "@/lib/notify";
import { carrierLabel, paymentLabel } from "@/lib/shop-meta";
import { langFromPath, type Lang } from "@/lib/i18n";
import { GIFT_LIMITS, GIFT_MAX_PER_ORDER, GIFTS_ON, isGiftAmount, type GiftLine } from "@/lib/gift-meta";

// Помилки, які бачить покупець, — мовою сторінки оформлення (lang у тілі; до розбору тіла — з Referer).
const ERR = {
  uk: { tooMany: "Забагато спроб, зачекайте хвилину", bad: "Неправильний запит", fill: "Заповніть контакти й доставку", phone: "Перевірте номер: український мобільний, +380 XX XXX XX XX", recipient: "Вкажіть прізвище, імʼя й телефон отримувача", email: "Перевірте e-mail", empty: "Кошик порожній", unavailable: "У кошику є недоступний товар — оновіть сторінку", max5: "Не більше 5 однакових курток в одному замовленні", gift: "Перевірте сертифікат у кошику — номінал недоступний", giftPay: "Сертифікат оплачується лише карткою онлайн", giftOff: "Подарункові сертифікати зараз не продаються — оновіть сторінку" },
  en: { tooMany: "Too many attempts, please wait a minute", bad: "Invalid request", fill: "Please fill in your contact and delivery details", phone: "Please check the number: a Ukrainian mobile, +380 XX XXX XX XX", recipient: "Please enter the recipient’s name and phone", email: "Please check your email", empty: "Your bag is empty", unavailable: "Something in your bag is no longer available. Please refresh the page", max5: "No more than 5 identical jackets per order", gift: "Please check the gift card in your bag: this amount isn't available", giftPay: "Gift cards can only be paid by card online", giftOff: "Gift cards aren't available right now. Please refresh the page" },
};

const DELIVERY: Record<string, { carrier: string; type: string }> = {
  "np-branch": { carrier: "np", type: "branch" },
  "np-courier": { carrier: "np", type: "courier" },
  "up-branch": { carrier: "ukrposhta", type: "branch" },
};
const DIGITAL = { carrier: "digital", type: "none" }; // лише сертифікати — посилки немає

// Токен оплати й сума до сплати онлайн — щоб оформлення одразу відкрило банк (ціну рахує сервер).
function payInfo(number: string) {
  const g = getOrder(number);
  const due = g ? orderDue(g.order) : null;
  return due ? { t: payToken(number), due: due.amount, dueKind: due.kind } : {};
}

function samePhone(number: string, phone: string) {
  const own = (getOrder(number)?.order.customer_phone || "").replace(/\D/g, ""), p = phone.replace(/\D/g, "");
  return own.length >= 9 && own.slice(-9) === p.slice(-9);
}

export async function POST(req: Request) {
  const ip = clientIp(req);
  let lang: Lang = "uk";
  try { lang = langFromPath(new URL(req.headers.get("referer") || "").pathname); } catch {}
  if (rateLimited(`order:${ip}`, 5)) return json({ error: ERR[lang].tooMany }, 429);
  const b = await readBody(req);
  if (!b) return json({ error: ERR[lang].bad }, 400);
  if (b.lang === "en" || b.lang === "uk") lang = b.lang;
  const E = ERR[lang];
  if (str(b.website)) return json({ ok: true, number: "T-0", total: 0 }); // бот заповнив пастку

  const c = (b.customer || {}) as Record<string, unknown>;
  const d = (b.delivery || {}) as Record<string, unknown>;
  // Телефон — лише український мобільний, зберігаємо в одному вигляді +380XXXXXXXXX (накладна НП, дзвінок менеджера).
  const name = str(c.name, 80), phoneN = normPhone(str(c.phone, 20)), phone = phoneN ? `+${phoneN}` : "", email = str(c.email, 120);
  // Отримувач — інша людина (подарунок): на нього оформлюємо ТТН, покупець лишається замовником.
  const rc = (d.recipient || {}) as Record<string, unknown>;
  const recName = str(rc.name, 80), recPhoneN = normPhone(str(rc.phone, 20)), wantsRec = !!(str(rc.name, 80) || str(rc.phone, 20));
  const city = str(d.city, 80), branch = str(d.branch, 160);
  // Ref-и з довідника НП (якщо клієнт обрав зі списку). Лише формат UUID — інше відкидаємо.
  const uuid = (v: unknown) => { const x = str(v, 40); return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(x) ? x : ""; };
  const npCityRef = uuid(d.npCityRef), npWhRef = uuid(d.npWhRef);
  const payment = b.payment === "cod" ? "cod" : "card";
  // Подарункові сертифікати — окремим масивом: без розміру й складу.
  const gifts: GiftLine[] = [];
  // Сертифікати вимкнено (gift-meta.ts): старий кошик із сертифікатом — відмова, код у полі — ігноруємо.
  if (!GIFTS_ON && Array.isArray(b.gifts) && b.gifts.length) return json({ error: E.giftOff }, 422);
  if (Array.isArray(b.gifts)) {
    if (b.gifts.length > GIFT_MAX_PER_ORDER) return json({ error: E.gift }, 422);
    for (const raw of b.gifts as Record<string, unknown>[]) {
      const amount = Math.floor(Number(raw?.amount));
      if (!isGiftAmount(amount)) return json({ error: E.gift }, 422);
      gifts.push({ id: "", amount, toName: str(raw?.toName, GIFT_LIMITS.name), fromName: str(raw?.fromName, GIFT_LIMITS.name), message: str(raw?.message, GIFT_LIMITS.message), recipient: str(raw?.recipient, GIFT_LIMITS.recipient) });
    }
  }
  const rawItems = Array.isArray(b.items) ? b.items : [];
  const giftsOnly = gifts.length > 0 && rawItems.length === 0;
  const delivery = giftsOnly ? DIGITAL : DELIVERY[str(d.type, 20)] || DELIVERY["np-branch"];
  if (gifts.length && payment !== "card") return json({ error: E.giftPay }, 422);
  if (name.length < 2 || !isPersonName(name) || (!giftsOnly && (!city || !branch))) return json({ error: E.fill }, 422);
  if (!phone || !isUaMobile(phoneN)) return json({ error: E.phone }, 422);
  if (wantsRec && (recName.length < 3 || !isPersonName(recName) || !isUaMobile(recPhoneN))) return json({ error: E.recipient }, 422);
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json({ error: E.email }, 422);
  if ((rawItems.length === 0 && !gifts.length) || rawItems.length > 20) return json({ error: E.empty }, 422);

  const eventId = str(b.eventId, 64);
  const prev = findByEvent(eventId);
  // Повтор того самого запиту (подвійний клік) — токен оплати лише тому самому телефону: eventId бачить Meta (аудит, Гігієна 3).
  if (prev) return json({ ok: true, number: prev.number, total: prev.total, ...(samePhone(prev.number, phone) ? payInfo(prev.number) : {}) });

  const items: { slug: string; size: Size; qty: number }[] = [];
  for (const raw of rawItems as Record<string, unknown>[]) {
    const size = str(raw?.size, 4) as Size, qty = Math.floor(Number(raw?.qty));
    if (!SIZES.includes(size) || !(qty >= 1 && qty <= 5)) return json({ error: E.unavailable }, 422);
    items.push({ slug: str(raw?.slug, 60), size, qty });
  }
  // Більше 5 однакових — навіть якщо рядки розбиті
  const perSku = new Map<string, number>();
  for (const i of items) perSku.set(`${i.slug}-${i.size}`, (perSku.get(`${i.slug}-${i.size}`) || 0) + i.qty);
  if ([...perSku.values()].some((q) => q > 5)) return json({ error: E.max5 }, 409);

  const promo = str(b.promo, 30).toUpperCase();
  const giftCode = GIFTS_ON ? str(b.giftCode, 30) : "";
  try {
    const r = createOrder({
      eventId, channel: "site", payment, customer: { name, phone, email },
      delivery: giftsOnly ? { ...delivery, city: "—", branch: "—" } : { ...delivery, city, branch, ...(delivery.carrier === "np" ? { npCityRef, npWhRef } : {}), ...(wantsRec && recPhoneN ? { recipientName: recName, recipientPhone: `+${recPhoneN}` } : {}) },
      items, gifts, giftCode: giftCode || undefined, promo, discountPercent: giftCode ? 0 : promoPercent(promo),
      comment: str(b.comment, 1000), attribution: cleanAttribution(b.attribution), ip, ua: str(req.headers.get("user-agent"), 200), by: "site",
    });
    if (!r.duplicate && r.items) {
      const lines = [...r.items.map((i) => `${i.name} ${i.size} × ${i.qty}`), ...(r.gifts || []).map((g) => `🎁 Сертифікат ${g.amount} ₴`)];
      const body = `${lines.join("\n")}\n${r.total} ₴ · ${paymentLabel(payment)}${r.giftUsed ? ` (сертифікат −${r.giftUsed} ₴)` : ""}\n${name}, ${phone}${wantsRec && recPhoneN ? `\n🎁 Отримувач: ${recName}, +${recPhoneN}` : ""}\n${giftsOnly ? "Без доставки" : `${carrierLabel(delivery.carrier)}: ${city}, ${branch}`}`;
      void (async () => {
        await broadcast({ kind: "order", title: `🛒 Нове замовлення ${r.number}`, body, link: `/admin/orders/${r.number}` });
        for (const e of lowStockEvents(r.items.map((i) => `${i.slug}-${i.size}`))) await broadcast(e);
      })().catch(() => {});
    }
    if (!r.duplicate) sendMetaEvent({ name: "Purchase", eventId, meta: cleanMeta(b.meta), phone, email, ip, ua: str(req.headers.get("user-agent"), 200), custom: { value: r.total, currency: "UAH" } });
    return json({ ok: true, number: r.number, total: r.total, ...payInfo(r.number) });
  } catch (e) {
    if (e instanceof ShopError) return json({ error: lang === "en" ? shopErrorEn(e.message) : e.message }, e.status);
    throw e;
  }
}

// ShopError з lib/shop.ts пише українською (його бачить і адмінка) — для /en перекладаємо ті, що доходять до покупця.
function shopErrorEn(m: string) {
  let x: RegExpMatchArray | null;
  if ((x = m.match(/^(.+): доступно лише (\d+) шт\.$/))) return `${x[1]}: only ${x[2]} left`;
  if ((x = m.match(/^(.+): немає в наявності$/))) return `${x[1]}: out of stock`;
  if ((x = m.match(/^Немає такого товару на складі: (.+)$/))) return `This item is not in stock: ${x[1]}`;
  if (m.startsWith("У кошику є недоступний товар")) return ERR.en.unavailable;
  if (m === "Кошик порожній") return ERR.en.empty;
  const GIFT_EN: Record<string, string> = {
    "Такого сертифіката немає — перевірте код": "We can't find this gift card. Please check the code",
    "Сертифікат ще не оплачено": "This gift card hasn't been paid for yet",
    "Сертифікат уже використано повністю": "This gift card has been fully used",
    "Строк дії сертифіката минув": "This gift card has expired",
    "Сертифікат анульовано": "This gift card has been cancelled",
    "Сертифікатом не можна оплатити інший сертифікат": "A gift card can't be used to buy another gift card",
    "Сертифікат не поєднується з промокодом": "A gift card can't be combined with a promo code",
    "Сертифікат оплачується лише карткою онлайн": ERR.en.giftPay,
    "Невірний номінал сертифіката": ERR.en.gift,
  };
  if (GIFT_EN[m]) return GIFT_EN[m];
  return m;
}
