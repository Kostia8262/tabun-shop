import "server-only";
import nodemailer from "nodemailer";
import { getDb, getSetting, now } from "./db";

// Сповіщення про події магазину. Три канали:
//  1. адмінка — запис у notifications (дзвіночок і спливне вікно в панелі);
//  2. Telegram — якщо в .env є TG_BOT_TOKEN і TG_CHAT_ID;
//  3. пошта — на адреси з Налаштувань адмінки, якщо в .env є SMTP_USER і SMTP_PASS (як на my computer: Gmail + пароль застосунку).
// Помилка Telegram чи пошти не ламає замовлення — воно вже в базі.

export type Event = { kind: "order" | "custom" | "stock" | "system"; title: string; body: string; link?: string };

export function addAdminNotification(e: Event) {
  getDb().prepare("INSERT INTO notifications (at, kind, title, body, link) VALUES (?, ?, ?, ?, ?)").run(now(), e.kind, e.title, e.body, e.link ?? null);
}

export async function sendTelegram(text: string) {
  const token = process.env.TG_BOT_TOKEN, chat = process.env.TG_CHAT_ID;
  if (!token || !chat) return "off";
  try {
    const r = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ chat_id: chat, text, disable_web_page_preview: true }),
      signal: AbortSignal.timeout(5000),
    });
    return r.ok ? "ok" : `error ${r.status}`;
  } catch {
    return "error";
  }
}

let transporter: ReturnType<typeof nodemailer.createTransport> | null = null;
function mailer() {
  if (!process.env.SMTP_USER || !process.env.SMTP_PASS) return null;
  transporter ??= nodemailer.createTransport({
    host: process.env.SMTP_HOST || "smtp.gmail.com",
    port: Number(process.env.SMTP_PORT || 587),
    secure: process.env.SMTP_PORT === "465",
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
  });
  return transporter;
}

export function notifyEmails() {
  return getSetting("notify_emails")
    .split(/[\s,;]+/)
    .map((s) => s.trim())
    .filter((s) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s));
}

export async function sendEmail(subject: string, text: string) {
  const m = mailer(), to = notifyEmails();
  if (!m) return "off";
  if (!to.length) return "no-recipients";
  try {
    await m.sendMail({ from: `TABUN <${process.env.SMTP_USER}>`, to: to.join(", "), subject, text });
    return "ok";
  } catch {
    return "error";
  }
}

// Лист покупцю (код сертифіката тощо) — той самий поштовий акаунт, що й сповіщення адмінці.
export async function sendEmailTo(to: string, subject: string, text: string) {
  const m = mailer();
  if (!m) return "off";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) return "no-recipients";
  try {
    await m.sendMail({ from: `TABUN <${process.env.SMTP_USER}>`, to, subject, text });
    return "ok";
  } catch {
    return "error";
  }
}

const SITE = process.env.SITE_URL || "https://tabun.mycomputer.education";

// Головна точка: записати в адмінку й розіслати. Не чекає на Telegram і пошту довше 5–10 с.
export async function broadcast(e: Event) {
  addAdminNotification(e);
  const link = e.link ? `\n${SITE}${e.link}` : "";
  const kinds = getSetting("email_kinds", "order,custom,stock").split(",");
  await Promise.all([sendTelegram(`${e.title}\n${e.body}${link}`), kinds.includes(e.kind) ? sendEmail(e.title, `${e.body}${link}`) : Promise.resolve("skip")]);
}

// Після продажу: якщо розмір закінчився або лишилась остання одиниця — попередити.
export function lowStockEvents(skus: string[]): Event[] {
  const d = getDb();
  const out: Event[] = [];
  for (const sku of new Set(skus)) {
    const v = d.prepare("SELECT on_hand - reserved AS a FROM variants WHERE sku = ?").get(sku) as { a: number } | undefined;
    if (v && v.a <= 1) out.push({ kind: "stock", title: v.a === 0 ? `Закінчився: ${sku}` : `Остання одиниця: ${sku}`, body: "Час дошити або зняти з реклами.", link: "/admin/stock" });
  }
  return out;
}
