import { sameOrigin } from "@/lib/auth";
import { getProduct, ptext } from "@/lib/catalog";
import { getDb } from "@/lib/db";
import { orderDue, payToken } from "@/lib/order-pay";
import { langFromPath, type Lang } from "@/lib/i18n";
import { clientIp, json, rateLimited, readBody, str } from "@/lib/server";
import { carrierLabel, paymentLabel, statusLabel, trackingUrl } from "@/lib/shop-meta";

// Відстеження замовлення гостем: номер + телефон. Віддаємо лише статус і склад — без імені, адреси, відділення, e-mail і телефону.
// Немає замовлення чи не збігся телефон — однакова відповідь «не знайдено», щоб не підказувати, що саме не так.

const ERR = {
  uk: { foreign: "Чужий запит", tooMany: "Забагато спроб, зачекайте хвилину", bad: "Неправильний запит", fill: "Вкажіть номер замовлення й телефон", notFound: "Замовлення з таким номером і телефоном не знайдено. Перевірте дані або напишіть нам." },
  en: { foreign: "Request rejected", tooMany: "Too many attempts, please wait a minute", bad: "Invalid request", fill: "Enter your order number and phone number", notFound: "We couldn’t find an order with this number and phone. Please check the details or message us." },
};

const digits = (s: string) => s.replace(/\D/g, "");

export async function POST(req: Request) {
  let lang: Lang = "uk";
  try { lang = langFromPath(new URL(req.headers.get("referer") || "").pathname); } catch {}
  if (!(await sameOrigin(req))) return json({ error: ERR[lang].foreign }, 403);
  if (rateLimited(`track:${clientIp(req)}`, 8)) return json({ error: ERR[lang].tooMany }, 429);
  const b = await readBody(req, 2_000);
  if (!b) return json({ error: ERR[lang].bad }, 400);
  if (b.lang === "en" || b.lang === "uk") lang = b.lang;
  const E = ERR[lang];

  const number = str(b.number, 40).replace(/\s/g, "").toUpperCase();
  const phone = digits(str(b.phone, 30));
  if (!number || phone.length < 9) return json({ error: E.fill }, 400);

  const d = getDb();
  const o = d.prepare(`SELECT id, number, status, payment, paid, prepaid, carrier, ttn, total, np_status, customer_phone, created_at
    FROM orders WHERE number = ?`).get(number) as {
    id: number; number: string; status: string; payment: string; paid: number; prepaid: number | null; carrier: string | null;
    ttn: string | null; total: number; np_status: string | null; customer_phone: string | null; created_at: string;
  } | undefined;
  // Як у customerOrders: звіряємо останні 9 цифр, щоб +380… і 0… вважалися одним номером.
  const own = digits(o?.customer_phone || "");
  if (!o || own.length < 9 || own.slice(-9) !== phone.slice(-9)) return json({ error: E.notFound }, 404);

  const items = d.prepare("SELECT slug, size, name, qty FROM order_items WHERE order_id = ? ORDER BY id").all(o.id) as { slug: string; size: string; name: string; qty: number }[];
  const carrier = o.carrier || "";
  const prepaid = o.prepaid || 0;
  const payDue = orderDue(o); // покупець довів номер + телефон — можна дати оплатити звідси ж
  return json({
    ...(payDue ? { t: payToken(o.number), payDue: payDue.amount, payKind: payDue.kind } : {}),
    number: o.number,
    createdAt: o.created_at,
    status: o.status,
    statusLabel: statusLabel(o.status, lang),
    carrier,
    carrierLabel: carrier ? carrierLabel(carrier, lang) : "",
    ttn: o.ttn || "",
    trackUrl: o.ttn ? trackingUrl(carrier, o.ttn) : "",
    npStatus: o.np_status || "",
    payment: paymentLabel(o.payment, lang),
    paid: !!o.paid,
    prepaid,
    due: o.payment === "cod" && !o.paid ? Math.max(0, o.total - prepaid) : 0,
    total: o.total,
    // Назва в замовленні збережена українською; на /en — поточна англійська назва товару.
    items: items.map((i) => {
      const p = lang === "en" ? getProduct(i.slug) : undefined;
      return { name: p ? ptext(p, "en").name : i.name, size: i.size, qty: i.qty };
    }),
  });
}
