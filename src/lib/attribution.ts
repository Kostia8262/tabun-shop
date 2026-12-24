"use client";

// Перше касання: звідки прийшла людина. Зберігається один раз і йде в кожне замовлення/заявку.
// Правило власника (21.11.2026): utm_*, referrer, сторінка входу, gclid/gbraid/wbraid, fbclid.

export type Attribution = Partial<
  Record<
    | "utm_source"
    | "utm_medium"
    | "utm_campaign"
    | "utm_content"
    | "utm_term"
    | "gclid"
    | "gbraid"
    | "wbraid"
    | "fbclid"
    | "referrer"
    | "landing"
    | "first_seen",
    string
  >
>;

const KEY = "tabun_first_touch_v1";
const PARAMS = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "gclid", "gbraid", "wbraid", "fbclid"] as const;

export function captureFirstTouch() {
  try {
    if (localStorage.getItem(KEY)) return;
    const url = new URL(window.location.href);
    const data: Attribution = { landing: url.pathname + url.search, first_seen: new Date().toISOString() };
    for (const p of PARAMS) {
      const v = url.searchParams.get(p);
      if (v) data[p] = v.slice(0, 200);
    }
    if (document.referrer && !document.referrer.startsWith(window.location.origin)) data.referrer = document.referrer.slice(0, 300);
    localStorage.setItem(KEY, JSON.stringify(data));
  } catch {
    /* приватний режим — не критично */
  }
}

export function getAttribution(): Attribution {
  try {
    return JSON.parse(localStorage.getItem(KEY) || "{}");
  } catch {
    return {};
  }
}
