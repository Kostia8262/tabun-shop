// Створити рахунок на оплату (кнопки «Онлайн-оплата карткою» у футері) і віддати адресу сторінки банку.
import { clientIp, json, rateLimited, readBody, str } from "@/lib/server";
import { MAX_UAH, MIN_UAH, monoInvoice, newRef, saveInvoice, wfpInvoice, type Provider } from "@/lib/pay";

const ERR = {
  uk: { tooMany: "Забагато спроб, зачекайте хвилину", bad: "Неправильний запит", amount: `Сума — від ${MIN_UAH} до ${MAX_UAH.toLocaleString("uk-UA")} грн`, purpose: "Напишіть, за що оплата", down: "Платіжний сервіс зараз не відповідає. Спробуйте інший спосіб або за хвилину" },
  en: { tooMany: "Too many attempts, please wait a minute", bad: "Invalid request", amount: `Amount from ${MIN_UAH} to ${MAX_UAH} UAH`, purpose: "Please say what the payment is for", down: "The payment service isn't responding. Try the other option or wait a minute" },
};

export async function POST(req: Request) {
  const ip = clientIp(req);
  const b = await readBody(req, 4_000);
  const lang = b?.lang === "en" ? "en" : "uk";
  const E = ERR[lang];
  if (rateLimited(`pay:${ip}`, 6)) return json({ error: E.tooMany }, 429);
  if (!b) return json({ error: E.bad }, 400);
  const provider: Provider | null = b.provider === "mono" ? "mono" : b.provider === "wfp" ? "wfp" : null;
  if (!provider) return json({ error: E.bad }, 400);
  // Лише звичайне число з копійками: «0x10», «1e3» та інше — відмова.
  const rawAmount = typeof b.amount === "number" ? String(b.amount) : str(b.amount, 12);
  const amount = /^\d{1,6}(\.\d{1,2})?$/.test(rawAmount) ? Math.round(Number(rawAmount) * 100) / 100 : NaN;
  if (!(amount >= MIN_UAH && amount <= MAX_UAH)) return json({ error: E.amount }, 422);
  // Призначення йде в банк і в сповіщення: без керівних символів і кутових дужок.
  const purpose = str(b.purpose, 120).replace(/[\u0000-\u001f\u007f<>\u200b-\u200f\u202a-\u202e\u2060-\u206f\ufeff]/g, " ").replace(/\s+/g, " ").trim();
  if (purpose.length < 2) return json({ error: E.purpose }, 422);

  const ref = newRef();
  try {
    const r: { url: string; invoiceId?: string } = provider === "mono" ? await monoInvoice({ ref, amount, purpose, lang }) : await wfpInvoice({ ref, amount, purpose, lang });
    if (!/^https:\/\//.test(r.url)) throw new Error("no url");
    saveInvoice({ ref, provider, invoiceId: r.invoiceId, amount, purpose, lang, ip });
    return json({ ok: true, url: r.url });
  } catch (e) {
    console.error(`[pay] ${provider} create failed:`, (e as Error).message);
    return json({ error: E.down }, 502);
  }
}
