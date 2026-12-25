"use client";

import Link from "next/link";
import { useLang } from "./LangProvider";
import { useEffect, useState } from "react";
import { captureFirstTouch, getAttribution } from "@/lib/attribution";
import { useStore } from "@/lib/store";

// Банер cookie. Рішення власника 24.12.2026: поки налагоджується статистика, піксель Meta вантажиться ВСІМ
// (якщо задано NEXT_PUBLIC_META_PIXEL_ID), банер лише повідомляє. Повернути згоду — умова в useEffect нижче.
// Події: Purchase (оформлення) і Lead (вишивка на замовлення) з event_id — trackPixel нижче.
// Серверна половина (Conversions API) — lib/meta-capi.ts: api/orders шле Purchase, api/custom — Lead з тим самим event_id.
// Вмикається, коли на сервері є META_PIXEL_ID і META_CAPI_TOKEN.
const KEY = "tabun_consent_v1";
const PIXEL_ID = process.env.NEXT_PUBLIC_META_PIXEL_ID;

declare global {
  interface Window {
    fbq?: (...args: unknown[]) => void;
  }
}

function loadPixel() {
  if (!PIXEL_ID || window.fbq) return;
  // Офіційний сніпет Meta: fbevents.js чекає на fbq поля queue/callMethod/loaded/version.
  // Самописна заглушка без них давала «conflicting versions» і жодного запиту /tr (QA 25.12.2026).
  type Fbq = ((...a: unknown[]) => void) & { callMethod?: (...a: unknown[]) => void; queue: unknown[]; push: unknown; loaded: boolean; version: string };
  const n = function (...args: unknown[]) {
    if (n.callMethod) n.callMethod(...args); else n.queue.push(args);
  } as Fbq;
  n.push = n; n.loaded = true; n.version = "2.0"; n.queue = [];
  window.fbq = n as unknown as typeof window.fbq;
  (window as unknown as { _fbq?: unknown })._fbq ??= n;
  const s = document.createElement("script");
  s.async = true;
  s.src = "https://connect.facebook.net/en_US/fbevents.js";
  document.head.appendChild(s);
  window.fbq!("init", PIXEL_ID);
  window.fbq!("track", "PageView");
}

export function Consent() {
  const { t, href } = useLang();
  const [state, setState] = useState<"unknown" | "yes" | "no" | "loading">("loading");
  const [leaving, setLeaving] = useState(false);
  const { cartOpen } = useStore();

  useEffect(() => {
    captureFirstTouch();
    let v: string | null = null;
    try { v = localStorage.getItem(KEY); } catch { /* приватний режим — банер покажемо, сайт працює */ }
    setState(v ? "yes" : "unknown");
    loadPixel();
  }, []);

  if (state !== "unknown") return null;
  const close = () => {
    try { localStorage.setItem(KEY, "seen"); } catch {}
    // Спершу плашка йде вниз (як cookie-banner у MCA), потім зникає з DOM.
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setLeaving(true);
    window.setTimeout(() => {
      setState("yes");
      window.dispatchEvent(new Event("tabun:consent-seen")); // MessengerWidget чекає, поки банер зникне
    }, reduce ? 0 : 250);
  };
  // Шар — під шапкою (--z-header − 1): плашка не лягає ні на шухляди й модалки, ні на мобільне меню всередині шапки.
  // Поки відкрито кошик — схована зовсім (стан зберігається, без повторної анімації появи).
  return (
    <div data-state={leaving ? "closing" : "open"} className={`anim-cookie fixed inset-x-3 bottom-[calc(var(--ws-buybar-h,0px)_+_12px)] z-[calc(var(--z-header)-1)] mx-auto flex max-w-[640px] items-center gap-3 rounded-m border border-line bg-surface px-3 py-2.5 shadow-(--ws-shadow-m) sm:gap-4 sm:p-5 ${cartOpen ? "invisible" : ""}`} role="region" aria-label={t({ uk: "Згода на cookie", en: "Cookie notice" })}>
      <p className="caption min-w-0 flex-1 sm:text-sm">
        <span className="sm:hidden">{t({ uk: "Ми використовуємо cookie для кошика й статистики реклами.", en: "We use cookies for your bag and ad statistics." })}</span>
        <span className="hidden sm:inline">{t({ uk: "Ми використовуємо cookie, щоб працював кошик і щоб рахувати, яка реклама приводить покупців.", en: "We use cookies to keep your bag working and to see which ads bring us customers." })}</span>{" "}
        <Link href={href("/legal/cookies")} className="link-quiet">{t({ uk: "Детальніше", en: "Learn more" })}</Link>
      </p>
      <button className="btn btn-primary btn-s shrink-0" onClick={close}>{t({ uk: "Зрозуміло", en: "Got it" })}</button>
    </div>
  );
}

// Подія йде, коли піксель завантажено. Раніше чекали localStorage === "yes", а банер пише "seen" —
// і Purchase/Lead не відправлялись ніколи (UX-аудит 25.12.2026). Піксель вантажиться всім — рішення власника 24.12.
export function trackPixel(event: string, data: Record<string, unknown>, eventId: string) {
  if (typeof window !== "undefined" && window.fbq) window.fbq("track", event, data, { eventID: eventId });
}

/** Те, що сервер передасть у Conversions API разом із подією: cookie _fbp/_fbc і адреса сторінки. */
export function metaPayload() {
  const cookie = (n: string) => document.cookie.split("; ").find((c) => c.startsWith(n + "="))?.slice(n.length + 1) || "";
  let fbc = cookie("_fbc");
  if (!fbc) {
    const a = getAttribution();
    if (a.fbclid) fbc = `fb.1.${a.first_seen ? Date.parse(a.first_seen) || Date.now() : Date.now()}.${a.fbclid}`;
  }
  return { fbp: cookie("_fbp"), fbc, url: location.href.split("#")[0] };
}
