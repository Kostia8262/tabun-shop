import "server-only";
import path from "node:path";
import { DATA_DIR, getDb, now } from "./db";
import { getProduct } from "./catalog";
import type { Lang } from "./i18n";
import type { HeroSlideData } from "@/components/HeroSlider";

// Слайди головного блоку з адмінки. Файли — DATA_DIR/hero (поза кодом, у нічному архіві разом із базою).
export const HERO_DIR = path.join(DATA_DIR, "hero");
export const HERO_FILE_RE = /^[a-f0-9-]{36}(-m)?\.webp$/;
export const HERO_MAX_BYTES = 10 * 1024 * 1024;
export const HERO_BIG = 2000; // довга сторона великого варіанта, px
export const HERO_SMALL = 900; // телефонний варіант

export type HeroRow = {
  id: number; file: string; w: number; h: number;
  product_slug: string | null; href: string | null;
  title_uk: string | null; title_en: string | null;
  alt_uk: string; alt_en: string | null;
  sort: number; active: number; created_at: string;
};

export class HeroError extends Error {}

export const mobileName = (file: string) => file.replace(/\.webp$/, "-m.webp");

// Адмінка: усі не видалені, у порядку показу.
export function heroRows(): HeroRow[] {
  return getDb().prepare("SELECT * FROM hero_slides WHERE deleted = 0 ORDER BY sort, id").all() as HeroRow[];
}

// Вітрина: увімкнені слайди для мови. Порожній список — головна показує товари за замовчуванням.
export function activeHeroSlides(lang: Lang): HeroSlideData[] {
  let rows: HeroRow[];
  try {
    rows = getDb().prepare("SELECT * FROM hero_slides WHERE deleted = 0 AND active = 1 ORDER BY sort, id").all() as HeroRow[];
  } catch (e) {
    console.error("hero slides", e);
    return [];
  }
  return rows.map((r) => {
    const p = r.product_slug ? getProduct(r.product_slug) : undefined;
    const long = Math.max(r.w, r.h), k = Math.min(1, HERO_SMALL / long);
    const title = lang === "en" ? r.title_en || r.title_uk : r.title_uk;
    return {
      key: `h${r.id}`,
      src: `/media/hero/${r.file}`,
      srcMobile: `/media/hero/${mobileName(r.file)}`,
      mw: Math.round(r.w * k),
      w: r.w,
      h: r.h,
      alt: (lang === "en" ? r.alt_en || r.alt_uk : r.alt_uk) || "",
      slug: p?.slug,
      href: p ? undefined : r.href || undefined,
      title: p ? undefined : title || undefined,
    };
  });
}

export function addHeroSlide(file: string, w: number, h: number) {
  const d = getDb();
  const max = (d.prepare("SELECT COALESCE(MAX(sort), 0) AS m FROM hero_slides WHERE deleted = 0").get() as { m: number }).m;
  // Новий слайд вимкнений: на сайт іде, коли власник заповнить опис і ввімкне.
  const r = d.prepare("INSERT INTO hero_slides (file, w, h, alt_uk, sort, active, created_at, updated_at) VALUES (?, ?, ?, '', ?, 0, ?, ?)").run(file, w, h, max + 1, now(), now());
  return Number(r.lastInsertRowid);
}

// Посилання: лише свій шлях (/…, не //…) або https://…
export function cleanHref(v: string): string | null {
  const s = v.trim();
  if (!s) return null;
  if (s.startsWith("/") && !s.startsWith("//") && !s.includes("\\") && !/\s/.test(s)) return s.slice(0, 300);
  try {
    const u = new URL(s);
    if (u.protocol === "https:" && !u.username && !u.password) return u.toString().slice(0, 300);
  } catch {}
  throw new HeroError("Посилання — тільки адреса сайту, що починається з «/», або повна https://…");
}

function row(id: number) {
  const r = getDb().prepare("SELECT * FROM hero_slides WHERE id = ? AND deleted = 0").get(id) as HeroRow | undefined;
  if (!r) throw new HeroError("Слайд не знайдено — оновіть сторінку");
  return r;
}

export function saveHeroSlide(id: number, f: { slug: string; href: string; titleUk: string; titleEn: string; altUk: string; altEn: string }) {
  row(id);
  const slug = f.slug || null;
  if (slug && !getProduct(slug)) throw new HeroError("Такого товару немає в каталозі");
  const href = slug ? null : cleanHref(f.href);
  if (!f.altUk) throw new HeroError("Опишіть, що на фото (українською) — це бачать незрячі покупці й пошуковики");
  getDb().prepare(
    "UPDATE hero_slides SET product_slug = ?, href = ?, title_uk = ?, title_en = ?, alt_uk = ?, alt_en = ?, updated_at = ? WHERE id = ?",
  ).run(slug, href, slug ? null : f.titleUk || null, slug ? null : f.titleEn || null, f.altUk, f.altEn || null, now(), id);
}

export function setHeroActive(id: number, on: boolean) {
  const r = row(id);
  if (on && !r.alt_uk) throw new HeroError("Спершу заповніть опис фото (українською) і збережіть");
  getDb().prepare("UPDATE hero_slides SET active = ?, updated_at = ? WHERE id = ?").run(on ? 1 : 0, now(), id);
}

// Новий порядок: ids — усі не видалені слайди, як їх розставив власник.
export function reorderHero(ids: number[]) {
  const d = getDb();
  const have = (d.prepare("SELECT id FROM hero_slides WHERE deleted = 0").all() as { id: number }[]).map((r) => r.id);
  if (ids.length !== have.length || new Set(ids).size !== ids.length || !ids.every((x) => have.includes(x)))
    throw new HeroError("Список слайдів змінився — оновіть сторінку");
  const up = d.prepare("UPDATE hero_slides SET sort = ?, updated_at = ? WHERE id = ?");
  d.exec("BEGIN IMMEDIATE");
  try {
    ids.forEach((id, k) => up.run(k + 1, now(), id));
    d.exec("COMMIT");
  } catch (e) {
    d.exec("ROLLBACK");
    throw e;
  }
}

export function deleteHero(id: number) {
  row(id);
  getDb().prepare("UPDATE hero_slides SET deleted = 1, active = 0, updated_at = ? WHERE id = ?").run(now(), id);
}
