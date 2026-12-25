// Рахунок на оплату замовлення з кошика: сума — з замовлення на сервері (orderDue), а не з запиту.
// Доступ — за токеном замовлення (payToken): його віддають /api/orders після оформлення й /api/track після номера + телефону.
import { sameOrigin } from "@/lib/auth";
import { checkPayToken, orderDue } from "@/lib/order-pay";
import { monoInvoice, newRef, saveInvoice, wfpInvoice, type Provider } from "@/lib/pay";
import { clientIp, json, rateLimited, readBody, str } from "@/lib/server";
import { getOrder } from "@/lib/shop";

const ERR = {
  uk: { foreign: "Чужий запит", tooMany: "Забагато спроб, зачекайте хвилину", bad: "Неправильний запит", nothing: "Це замовлення вже оплачене або не потребує оплати онлайн", down: "Платіжний сервіс зараз не відповідає. Спробуйте інший спосіб або за хвилину" },
  en: { foreign: "Request rejected", tooMany: "Too many attempts, please wait a minute", bad: "Invalid request", nothing: "This order is already paid or doesn't need online payment", down: "The payment service isn't responding. Try the other option or wait a minute" },
};

export async function POST(req: Request) {
  const ip = clientIp(req);
  const b = await readBody(req, 2_000);
  const lang = b?.lang === "en" ? "en" : "uk";
  const E = ERR[lang];
  if (!(await sameOrigin(req))) return json({ error: E.foreign }, 403);
  if (rateLimited(`payorder:${ip}`, 8)) return json({ error: E.tooMany }, 429);
  if (!b) return json({ error: E.bad }, 400);
  const provider: Provider | null = b.provider === "mono" ? "mono" : b.provider === "wfp" ? "wfp" : null;
  const number = str(b.number, 40).replace(/\s/g, "").toUpperCase();
  // Невідомий номер і невірний токен — одна відповідь, щоб не підказувати, які номери існують.
  if ((!provider && b.check !== true) || !number || !checkPayToken(number, b.t)) return json({ error: E.bad }, 400);
  const g = getOrder(number);
  if (!g) return json({ error: E.bad }, 400);
  const due = orderDue(g.order);
  if (!due) return json({ error: E.nothing }, 409);
  if (b.check === true) return json({ ok: true, due: due.amount, kind: due.kind }); // лише показати кнопку, рахунок не створюємо

  const ref = newRef();
  const purpose = due.kind === "prepay" ? `передоплата за замовлення ${number}` : `замовлення ${number}`;
  try {
    if (!provider) return json({ error: E.bad }, 400);
    const r: { url: string; invoiceId?: string } = provider === "mono" ? await monoInvoice({ ref, amount: due.amount, purpose, lang }) : await wfpInvoice({ ref, amount: due.amount, purpose, lang });
    if (!/^https:\/\//.test(r.url)) throw new Error("no url");
    saveInvoice({ ref, provider, invoiceId: r.invoiceId, amount: due.amount, purpose, lang, ip, orderNumber: number });
    return json({ ok: true, url: r.url });
  } catch (e) {
    console.error(`[pay] ${provider} order ${number} failed:`, (e as Error).message);
    return json({ error: E.down }, 502);
  }
}
