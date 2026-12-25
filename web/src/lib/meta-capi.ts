import { createHash } from "node:crypto";
import { normPhone } from "./customer";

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

/** Чистить об'єкт meta з тіла запиту: лише рядки потрібної довжини. */
export function cleanMeta(raw: unknown): MetaIn {
  const m = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  return { fbp: clip(m.fbp, 120), fbc: clip(m.fbc, 300), url: clip(m.url, 500) };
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
  const body: Record<string, unknown> = { data: [data] };
  if (TEST) body.test_event_code = TEST;
  void fetch(`https://graph.facebook.com/v23.0/${PIXEL}/events?access_token=${encodeURIComponent(TOKEN)}`, {
    method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body), signal: AbortSignal.timeout(5000),
  })
    .then(async (r) => { if (!r.ok) console.error("[meta-capi]", ev.name, r.status, (await r.text().catch(() => "")).slice(0, 300)); })
    .catch((e) => console.error("[meta-capi]", ev.name, (e as Error).message));
}
