// Дві мови вітрини: українська — без префікса (/catalog), англійська — /en/catalog.
// Middleware переписує адреси без префікса на /uk/… усередині, тож сторінки лежать у app/[lang]/.
export const LANGS = ["uk", "en"] as const;
export type Lang = (typeof LANGS)[number];
export type L10n<T = string> = { uk: T; en: T };

export const isLang = (v: unknown): v is Lang => v === "uk" || v === "en";
export const asLang = (v: unknown): Lang => (isLang(v) ? v : "uk");
export const LOCALE: Record<Lang, string> = { uk: "uk-UA", en: "en-GB" };

/** Внутрішнє посилання з урахуванням мови. Зовнішні, tel:, mailto:, якорі — як є. */
export function lhref(lang: Lang, path: string) {
  if (lang === "uk" || !path.startsWith("/") || path.startsWith("//") || path.startsWith("/api/") || path.startsWith("/admin")) return path;
  if (path === "/en" || path.startsWith("/en/") || path.startsWith("/en?")) return path;
  return path === "/" ? "/en" : path.startsWith("/?") ? `/en${path.slice(1)}` : `/en${path}`;
}

/** Та сама сторінка іншою мовою (для перемикача UA | EN і hreflang). */
export function switchPath(pathname: string, to: Lang) {
  // На українських сторінках usePathname під час серверного рендеру дає внутрішній шлях /uk/… (після rewrite) — знімаємо обидва префікси.
  const bare = /^\/(en|uk)(\/|$)/.test(pathname) ? pathname.slice(3) || "/" : pathname;
  return lhref(to, bare || "/");
}

/** Мова з адреси сторінки (для серверних обробників, що відповідають редиректом). */
export const langFromPath = (p: string): Lang => (p === "/en" || p.startsWith("/en/") ? "en" : "uk");

export const money = (n: number) => `${Math.round(n).toLocaleString("uk-UA").replace(/\u00a0|,/g, " ")} ₴`;
