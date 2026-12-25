import "server-only";
import { getDb } from "./db";
import type { GiftCard } from "./gift";
import { broadcast, sendEmailTo } from "./notify";
import { normPhone, tg } from "./customer";
import { money } from "./i18n";

// Код випущено — надсилаємо тими каналами, що вже є: лист покупцю (якщо на сервері налаштовано пошту),
// бот магазину в Telegram (якщо покупець входив у кабінет і бот знає його чат), лист одержувачу —
// якщо покупець вказав його e-mail. Адмінка — завжди (дзвіночок). Без ключів на сервері — лише адмінка;
// код видно в картці замовлення й у «Сертифікатах», менеджер пересилає вручну.

const SITE = process.env.SITE_URL || "https://tabun.mycomputer.education";
const until = (iso: string | null, en: boolean) => (iso ? new Date(iso).toLocaleDateString(en ? "en-GB" : "uk-UA", { timeZone: "Europe/Kyiv" }) : "—");

function text(c: GiftCard, en: boolean, forRecipient: boolean) {
  const lines = en
    ? [
        forRecipient ? `${c.from_name ? `${c.from_name} sent you` : "You've received"} a TABUN gift card.` : "Thank you! Here is your TABUN gift card.",
        "",
        `Code: ${c.code}`,
        `Amount: ${money(c.amount)}`,
        `Valid until: ${until(c.expires_at, true)}`,
        c.to_name ? `To: ${c.to_name}` : "",
        c.from_name ? `From: ${c.from_name}` : "",
        c.message ? `\n${c.message}\n` : "",
        `Enter the code at checkout in the "Promo code or gift card" field: ${SITE}/en/catalog`,
        "Spend it in one go or across several orders. Whatever's left stays on the code.",
      ]
    : [
        forRecipient ? `${c.from_name ? `${c.from_name} дарує вам` : "Вам подарували"} сертифікат TABUN.` : "Дякуємо! Ось ваш подарунковий сертифікат TABUN.",
        "",
        `Код: ${c.code}`,
        `Номінал: ${money(c.amount)}`,
        `Діє до: ${until(c.expires_at, false)}`,
        c.to_name ? `Кому: ${c.to_name}` : "",
        c.from_name ? `Від кого: ${c.from_name}` : "",
        c.message ? `\n${c.message}\n` : "",
        `Введіть код під час оформлення замовлення в полі «Промокод або сертифікат»: ${SITE}/catalog`,
        "Можна витратити одразу або за кілька замовлень — залишок лишається на коді.",
      ];
  return lines.filter((l, i) => l !== "" || i === 1).join("\n");
}

export async function sendIssuedGifts(issued: GiftCard[], order: { number: string; customer_phone: string; customer_email: string | null; attribution?: string }) {
  if (!issued.length) return;
  let en = false;
  try { en = JSON.parse(order.attribution || "{}").lang === "en"; } catch {}
  const subject = en ? "Your TABUN gift card" : "Ваш подарунковий сертифікат TABUN";
  const phone = normPhone(order.customer_phone);
  const chat = phone ? (getDb().prepare("SELECT tg_chat_id FROM customers WHERE phone = ?").get(phone) as { tg_chat_id: string | null } | undefined)?.tg_chat_id : null;
  const sent: string[] = [];
  for (const c of issued) {
    const body = text(c, en, false);
    if (order.customer_email && (await sendEmailTo(order.customer_email, subject, body)) === "ok") sent.push("лист покупцю");
    if (chat && process.env.TG_BOT_TOKEN) {
      try {
        await tg("sendMessage", { chat_id: chat, text: body, disable_web_page_preview: true });
        sent.push("Telegram покупцю");
      } catch {}
    }
    if (c.recipient && c.recipient.includes("@") && (await sendEmailTo(c.recipient, en ? "A TABUN gift card for you" : "Вам подарунковий сертифікат TABUN", text(c, en, true))) === "ok") sent.push("лист одержувачу");
  }
  await broadcast({
    kind: "order",
    title: `🎁 Випущено сертифікат${issued.length > 1 ? "и" : ""} · ${order.number}`,
    body: `${issued.map((c) => `${c.code} — ${money(c.amount)}`).join("\n")}\n${sent.length ? `Надіслано: ${[...new Set(sent)].join(", ")}` : "Автоматично не надіслано (немає пошти / Telegram) — перешліть код покупцю вручну"}`,
    link: `/admin/orders/${order.number}`,
  }).catch(() => {});
}
