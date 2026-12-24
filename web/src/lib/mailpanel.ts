import "server-only";

// Розсилки — у SMM-панелі власника (smm-autopost), як у мережі My Computer: там листи, відправка через Gmail,
// бази, відписка, стоп-лист і статистика. Магазин — проєкт `tabun` у панелі:
//  • підписку з форми пересилаємо на панель зі свого сервера (вона довіряє адресі сервера: signup_proxy_ips);
//  • адмінка читає підписників і розсилки мостом /api/integration/crm/* за ключем лише на проєкт tabun.
// .env: MAIL_PANEL_URL (за замовчуванням панель на цьому ж сервері), MAIL_PANEL_KEY (ключ «тільки TABUN»).

export const PANEL_PROJECT = "tabun";
export const PANEL_PUBLIC = "https://smm.mycomputer.education";
const base = () => (process.env.MAIL_PANEL_URL || "http://127.0.0.1:3210").replace(/\/$/, "");

import { CONSENT } from "./consent";
import type { Lang } from "./i18n";

export type SubscribeResult = { ok: boolean; code: string; message: string; suggestion?: string };

export async function forwardSignup(input: { email: string; ip: string; page: string; honeypot: string; utm: Record<string, string>; referrer: string; landing: string; lang: Lang }) {
  const site = process.env.SITE_URL || "https://tabun.mycomputer.education";
  const body = new URLSearchParams({
    email: input.email, school: PANEL_PROJECT, consent_version: CONSENT[input.lang].version, lang: input.lang, page: input.page, website: input.honeypot,
    utm_source: input.utm.utm_source || "", utm_medium: input.utm.utm_medium || "", utm_campaign: input.utm.utm_campaign || "",
    utm_content: input.utm.utm_content || "", utm_term: input.utm.utm_term || "",
    referrer: input.referrer, landing_path: input.landing,
  });
  try {
    const r = await fetch(`${base()}/s/subscribe`, {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded", accept: "application/json", "x-subscribe-client-ip": input.ip, "x-subscribe-origin": site },
      body, signal: AbortSignal.timeout(10_000),
    });
    const j = (await r.json().catch(() => null)) as SubscribeResult | null;
    return j ?? { ok: false, code: "error", message: "Сервіс розсилки не відповів" };
  } catch {
    return { ok: false, code: "unreachable", message: "Сервіс розсилки недоступний" };
  }
}

export const panelConfigured = () => !!process.env.MAIL_PANEL_KEY;

export class PanelError extends Error {
  constructor(message: string, public status = 502) { super(message); }
}

export async function panel<T>(path: string): Promise<T> {
  const key = process.env.MAIL_PANEL_KEY;
  if (!key) throw new PanelError("Немає ключа панелі: MAIL_PANEL_KEY у .env сервера", 503);
  let r: Response;
  try {
    r = await fetch(`${base()}/api/integration/crm/${path}`, { headers: { accept: "application/json", "x-integration-key": key }, signal: AbortSignal.timeout(8000), cache: "no-store" });
  } catch {
    throw new PanelError("Панель розсилок не відповідає");
  }
  const j = await r.json().catch(() => ({}));
  if (r.status === 401) throw new PanelError("Панель не впізнала ключ — випустіть новий «тільки TABUN»", 401);
  if (r.status === 403) throw new PanelError("Ключ відкликано або він не дає доступу до проєкту tabun", 403);
  if (r.status === 400) throw new PanelError("У панелі ще немає проєкту tabun — заведіть його в «Проєкти»", 400);
  if (!r.ok) throw new PanelError((j as { error?: string }).error || `Панель відповіла ${r.status}`);
  return j as T;
}

export type Summary = {
  totals: { contacts: number; active: number; unsubscribed: number; bounced: number; invalid: number };
  sources: Record<string, { active: number; total: number }>;
  signupsBySite: { site: string; total: number; last30: number }[];
  updatedAt: string;
};
export type Contact = { email: string; status: string; statusAt: string | null; createdAt: string; lists: { id: number; name: string; addedAt: string; source: string }[]; site: string | null; lastSentAt: string | null; sentCount: number };
export type Campaign = {
  id: number; title: string; subject: string; status: string; scheduledAt: string | null; startedAt: string | null; finishedAt: string | null; utmCampaign: string | null;
  audience: number; sent: number; failed: number; skipped: number; unknown: number; unsubscribed: number; clicks: number; links?: { label: string; clicks: number }[];
};
