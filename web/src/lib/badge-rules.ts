// Правила міток товару — чисті функції без бази: ними користуються і сервер (lib/productMeta.ts),
// і адмінка в браузері (превʼю плашок, поки власник редагує форму).

export type NewMode = "auto" | "on" | "off";
export const NEW_MODES: NewMode[] = ["auto", "on", "off"];
export const LABEL_MAX = 20;

export type BadgeSettings = {
  newDays: number; // скільки днів після появи товар — «Новинка» (режим «Авто»)
  hitSold: number; // «Хіт»: продано не менше N штук… (0 — мітку вимкнено)
  hitDays: number; // …за останні M днів
  last: boolean; // «Остання», коли всього лишилась 1 шт.
};
export const BADGE_DEFAULTS: BadgeSettings = { newDays: 30, hitSold: 3, hitDays: 30, last: true };

const DAY = 86_400_000;
const dayNum = (ymd: string) => Math.floor(Date.parse(`${ymd}T00:00:00Z`) / DAY);
export const isYmd = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(`${s}T00:00:00Z`)) && new Date(`${s}T00:00:00Z`).toISOString().startsWith(s);

/** Скільки днів товар ще буде новинкою в режимі «Авто» (0 — вже не новинка). День появи рахується першим. */
export function newDaysLeft(addedAt: string, newDays: number, today: string) {
  if (!isYmd(addedAt) || !isYmd(today)) return 0;
  return Math.max(0, newDays - (dayNum(today) - dayNum(addedAt)));
}

export function isNewNow(mode: NewMode, addedAt: string, newDays: number, today: string) {
  if (mode === "on") return true;
  if (mode === "off") return false;
  return newDaysLeft(addedAt, newDays, today) > 0;
}

/** Ціна для покупця: акційна, якщо задана й менша за базову (тоді стара ціна — базова); інакше базова й oldPrice з каталогу. */
export function effectivePrice(base: number, codeOldPrice: number | undefined, salePrice: number | null | undefined) {
  if (salePrice != null && salePrice >= 1 && salePrice < base) return { price: salePrice, oldPrice: base };
  return { price: base, oldPrice: codeOldPrice && codeOldPrice > base ? codeOldPrice : undefined };
}

export const discountPct = (price: number, oldPrice?: number) => (oldPrice && oldPrice > price ? Math.round((1 - price / oldPrice) * 100) : 0);
