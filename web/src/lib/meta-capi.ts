import { createHash } from "node:crypto";
import { normPhone } from "./customer";
import { COMPANY } from "./company";

// Серверна половина пікселя Meta (Conversions API) — контракт ~/claude-memory/toolkit/rules/meta-tracking.md.
// Та сама подія, що й пікселем у браузері, з тим самим event_id — Meta склеює їх в одну.
// Ключі лише з оточення сервера: META_PIXEL_ID (або NEXT_PUBLIC_META_PIXEL_ID), META_CAPI_TOKEN, необов'язково META_TEST_EVENT_CODE.
// Немає токена — модуль мовчки вимкнений, замовлення від Meta не залежить ніколи (fire-and-forget, таймаут 5 с).
const PIXEL = process.env.META_PIXEL_ID || process.env.NEXT_PUBLIC_META_PIXEL_ID || "";
const TOKEN = process.env.META_CAPI_TOKEN || "";
const TEST = process.env.META_TEST_EVENT_CODE || "";
if (!PIXEL || !TOKEN) console.log("[meta-capi] вимкнено: немає META_PIXEL_ID або META_CAPI_TOKEN");

export type MetaIn = { fbp?: string; fbc?: string; url?: string };

const sha = (s: string) => createHash("sha256").update(s).digest("hex");
const clip = (v: unknown, n: number) => (typeof v === "string" ? v.slice(0, n) : "");

// Формат cookie Meta: fb.<субдомен>.<мс>.<значення>. Інше — не наше, у Meta не шлемо (аудит безпеки 25.12, Г-2).
const FB_COOKIE = /^fb\.\d\.\d{10,13}\.[\w.-]{1,250}$/;
// Адреса сторінки — лише свого сайту (домен з lib/company.ts), інакше в Meta піде будь-що з тіла запиту.
function ownUrl(v: string) {
  try {
    const u = new URL(v);
    return u.protocol === "https:" && (u.hostname === COMPANY.site || u.hostname.endsWith("." + COMPANY.site)) ? u.href.slice(0, 500) : "";
  } catch { return ""; }
}

/** Чистить об'єкт meta з тіла запиту: лише рядки свого формату. */
export function cleanMeta(raw: unknown): MetaIn {
  const m = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const fbp = clip(m.fbp, 120), fbc = clip(m.fbc, 300);
  return { fbp: FB_COOKIE.test(fbp) ? fbp : "", fbc: FB_COOKIE.test(fbc) ? fbc : "", url: ownUrl(clip(m.url, 2000)) };
}

export function sendMetaEvent(ev: {
  name: "Purchase" | "Lead";
  eventId: string;
  meta: MetaIn;
  phone: string;
  email?: string;
  ip?: string;
  ua?: string;
  custom?: Record<string, unknown>;
}) {
  if (!PIXEL || !TOKEN || !ev.eventId) return;
  const ph = normPhone(ev.phone);
  const user: Record<string, unknown> = {};
  if (ph) user.ph = [sha(ph)];
  if (ev.email) user.em = [sha(ev.email.trim().toLowerCase())];
  if (ev.ip) user.client_ip_address = ev.ip;
  if (ev.ua) user.client_user_agent = ev.ua;
  if (ev.meta.fbp) user.fbp = ev.meta.fbp;
  if (ev.meta.fbc) user.fbc = ev.meta.fbc;
  const data: Record<string, unknown> = {
    event_name: ev.name, event_time: Math.floor(Date.now() / 1000), event_id: ev.eventId, action_source: "website", user_data: user,
  };
  if (ev.meta.url) data.event_source_url = ev.meta.url;
  if (ev.custom) data.custom_data = ev.custom;
  // Токен — у тілі, а не в адресі: адреси пишуть проксі й логи (аудит безпеки 25.12, Г-1).
  const body: Record<string, unknown> = { data: [data], access_token: TOKEN };
  if (TEST) body.test_event_code = TEST;
  void fetch(`https://graph.facebook.com/v23.0/${PIXEL}/events`, {
    method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body), signal: AbortSignal.timeout(5000),
  })
    .then(async (r) => { if (!r.ok) console.error("[meta-capi]", ev.name, r.status, (await r.text().catch(() => "")).slice(0, 300)); })
    .catch((e) => console.error("[meta-capi]", ev.name, (e as Error).message));
}
