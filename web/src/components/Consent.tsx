"use client";

import Link from "next/link";
import { useLang } from "./LangProvider";
import { useEffect, useState } from "react";
import { captureFirstTouch } from "@/lib/attribution";
import { useStore } from "@/lib/store";

// Банер cookie. Рішення власника 24.12.2026: поки налагоджується статистика, піксель Meta вантажиться ВСІМ
// (якщо задано NEXT_PUBLIC_META_PIXEL_ID), банер лише повідомляє. Повернути згоду — умова в useEffect нижче.
// Події: Purchase (оформлення) і Lead (вишивка на замовлення) з event_id — trackPixel нижче.
// Серверної половини (Conversions API) ще НЕМАЄ: потрібні ID пікселя й токен — додати в api/orders і api/custom перед рекламою.
const KEY = "tabun_consent_v1";
const PIXEL_ID = process.env.NEXT_PUBLIC_META_PIXEL_ID;

declare global {
  interface Window {
    fbq?: ((...args: unknown[]) => void) & { q?: unknown[] };
  }
}

function loadPixel() {
  if (!PIXEL_ID || window.fbq) return;
  const f = function (...args: unknown[]) {
    (f.q = f.q || []).push(args);
  } as ((...args: unknown[]) => void) & { q?: unknown[] };
  window.fbq = f;
  const s = document.createElement("script");
  s.async = true;
  s.src = "https://connect.facebook.net/en_US/fbevents.js";
  document.head.appendChild(s);
  window.fbq("init", PIXEL_ID);
  window.fbq("track", "PageView");
}

export function Consent() {
  const { t, href } = useLang();
  const [state, setState] = useState<"unknown" | "yes" | "no" | "loading">("loading");
  const [leaving, setLeaving] = useState(false);
  const { cartOpen } = useStore();

  useEffect(() => {
    captureFirstTouch();
    const v = localStorage.getItem(KEY);
    setState(v ? "yes" : "unknown");
    loadPixel();
  }, []);

  if (state !== "unknown") return null;
  const close = () => {
    localStorage.setItem(KEY, "seen");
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
    <div data-state={leaving ? "closing" : "open"} className={`anim-cookie fixed inset-x-3 bottom-[calc(var(--ws-buybar-h,0px)_+_12px)] z-[calc(var(--z-header)-1)] mx-auto max-w-[640px] rounded-m border border-line bg-surface p-4 shadow-(--ws-shadow-m) sm:p-5 ${cartOpen ? "invisible" : ""}`} role="region" aria-label={t({ uk: "Згода на cookie", en: "Cookie notice" })}>
      <p className="body-s">
        {t({ uk: "Ми використовуємо cookie, щоб працював кошик і щоб рахувати, яка реклама приводить покупців.", en: "We use cookies to keep your bag working and to see which ads bring us customers." })}{" "}
        <Link href={href("/legal/cookies")} className="underline">{t({ uk: "Детальніше", en: "Learn more" })}</Link>
      </p>
      <div className="mt-3 flex gap-2">
        <button className="btn btn-primary btn-s" onClick={close}>{t({ uk: "Зрозуміло", en: "Got it" })}</button>
      </div>
    </div>
  );
}

export function trackPixel(event: string, data: Record<string, unknown>, eventId: string) {
  if (typeof window !== "undefined" && window.fbq && localStorage.getItem(KEY) === "yes") {
    window.fbq("track", event, data, { eventID: eventId });
  }
}
