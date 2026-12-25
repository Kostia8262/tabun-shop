import "server-only";
import { PRODUCTS, getProduct } from "./catalog";
import { getDb, getSetting, now, setSetting, ymd } from "./db";
import { BADGE_DEFAULTS, LABEL_MAX, NEW_MODES, effectivePrice, isNewNow, isYmd, type BadgeSettings, type NewMode } from "./badge-rules";

// Живі мітки й ціни товарів: те, що власник ставить в адмінці («Товари»), плюс автоматичні правила
// (новинка за датою появи, хіт за продажами). Вітрина отримує це з GET /api/stock, замовлення рахуються тут же.
// PRODUCTS на сервері не змінюємо: він спільний для всіх запитів і статичних сторінок.

export type MetaRow = { slug: string; new_mode: NewMode; added_at: string; sale_price: number | null; label_uk: string | null; label_en: string | null; updated_at: string };
export type LiveMeta = { price: number; oldPrice?: number; isNew: boolean; isHit: boolean; addedAt: string; label?: { uk: string; en: string }; restocked?: boolean };

// «Знову в наявності»: розмір був на нулі й знову з'явився за останні RESTOCK_DAYS днів і досі є.
export const RESTOCK_DAYS = 14;
export function restockedSlugs(): Set<string> {
  const since = new Date(Date.now() - RESTOCK_DAYS * 86_400_000).toISOString();
  const rows = getDb().prepare("SELECT DISTINCT slug FROM variants WHERE restocked_at >= ? AND on_hand - reserved > 0").all(since) as { slug: string }[];
  return new Set(rows.map((r) => r.slug));
}

const int = (v: string, d: number) => {
  const n = Number(v);
  return v.trim() !== "" && Number.isFinite(n) ? Math.round(n) : d;
};

export function badgeSettings(): BadgeSettings {
  return {
    newDays: int(getSetting("badge_new_days", String(BADGE_DEFAULTS.newDays)), BADGE_DEFAULTS.newDays),
    hitSold: int(getSetting("badge_hit_sold", String(BADGE_DEFAULTS.hitSold)), BADGE_DEFAULTS.hitSold),
    hitDays: int(getSetting("badge_hit_days", String(BADGE_DEFAULTS.hitDays)), BADGE_DEFAULTS.hitDays),
    last: getSetting("badge_last", BADGE_DEFAULTS.last ? "on" : "off") !== "off",
  };
}

export function metaRows(): Record<string, MetaRow> {
  const rows = getDb().prepare("SELECT * FROM product_meta").all() as MetaRow[];
  return Object.fromEntries(rows.map((r) => [r.slug, { ...r }]));
}

/** Продано штук по моделях за останні `days` днів. Скасовані й повернені замовлення не рахуються. */
export function soldBySlug(days: number): Record<string, number> {
  const since = new Date(Date.now() - days * 86_400_000).toISOString();
  const rows = getDb()
    .prepare("SELECT i.slug, sum(i.qty) AS n FROM order_items i JOIN orders o ON o.id = i.order_id WHERE o.created_at >= ? AND o.status NOT IN ('cancelled','returned') GROUP BY i.slug")
    .all(since) as { slug: string; n: number }[];
  return Object.fromEntries(rows.map((r) => [r.slug, Number(r.n)]));
}

export function computeMeta(base: number, codeOldPrice: number | undefined, row: MetaRow | undefined, sold: number, st: BadgeSettings, today: string): LiveMeta {
  const { price, oldPrice } = effectivePrice(base, codeOldPrice, row?.sale_price);
  const addedAt = row?.added_at ?? today;
  const labelUk = row?.label_uk?.trim() || "", labelEn = row?.label_en?.trim() || "";
  return {
    price,
    ...(oldPrice ? { oldPrice } : {}),
    isNew: isNewNow(row?.new_mode ?? "auto", addedAt, st.newDays, today),
    isHit: st.hitSold > 0 && sold >= st.hitSold,
    addedAt,
    ...(labelUk || labelEn ? { label: { uk: labelUk || labelEn, en: labelEn || labelUk } } : {}),
  };
}

/** Мітки й ціни всіх товарів зараз — для вітрини (GET /api/stock) і розрахунку замовлень. */
export function liveMeta(): Record<string, LiveMeta> {
  const st = badgeSettings(), rows = metaRows(), sold = st.hitSold > 0 ? soldBySlug(st.hitDays) : {}, today = ymd();
  const back = restockedSlugs();
  return Object.fromEntries(PRODUCTS.map((p) => {
    const m = computeMeta(p.price, p.oldPrice, rows[p.slug], sold[p.slug] ?? 0, st, today);
    return [p.slug, back.has(p.slug) ? { ...m, restocked: true } : m];
  }));
}

/** Ціна, за якою продаємо зараз (з урахуванням акції з адмінки). */
export function livePrice(slug: string): number | null {
  const p = getProduct(slug);
  if (!p) return null;
  const row = getDb().prepare("SELECT sale_price FROM product_meta WHERE slug = ?").get(slug) as { sale_price: number | null } | undefined;
  return effectivePrice(p.price, p.oldPrice, row?.sale_price).price;
}

// ---------- Збереження з адмінки ----------

export class MetaError extends Error {}

const clean = (v: string) => v.replace(/[\u0000-\u001f\u007f<>]/g, " ").replace(/\s+/g, " ").trim();

export function saveProductMeta(slug: string, f: { newMode: string; addedAt: string; salePrice: string; labelUk: string; labelEn: string }) {
  const p = getProduct(slug);
  if (!p) throw new MetaError("Немає такого товару");
  if (!NEW_MODES.includes(f.newMode as NewMode)) throw new MetaError("Оберіть режим «Новинки»");
  const addedAt = f.addedAt.trim();
  if (!isYmd(addedAt)) throw new MetaError("Дата появи — у форматі РРРР-ММ-ДД");
  if (addedAt > ymd()) throw new MetaError("Дата появи не може бути в майбутньому");
  if (addedAt < "2000-01-01") throw new MetaError("Перевірте дату появи");
  let sale: number | null = null;
  const raw = f.salePrice.replace(/[\s ₴]/g, "").replace(",", ".");
  if (raw !== "") {
    const n = Number(raw);
    if (!Number.isInteger(n)) throw new MetaError("Акційна ціна — ціле число гривень");
    if (n < 1 || n >= p.price) throw new MetaError(`Акційна ціна — від 1 до ${p.price - 1} ₴ (менше базової ${p.price} ₴). Без знижки — залиште поле порожнім.`);
    sale = n;
  }
  const uk = clean(f.labelUk), en = clean(f.labelEn);
  if (uk.length > LABEL_MAX || en.length > LABEL_MAX) throw new MetaError(`Своя мітка — до ${LABEL_MAX} символів`);
  getDb()
    .prepare(`INSERT INTO product_meta (slug, new_mode, added_at, sale_price, label_uk, label_en, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(slug) DO UPDATE SET new_mode = excluded.new_mode, added_at = excluded.added_at, sale_price = excluded.sale_price,
      label_uk = excluded.label_uk, label_en = excluded.label_en, updated_at = excluded.updated_at`)
    .run(slug, f.newMode, addedAt, sale, uk || null, en || null, now());
}

export function saveBadgeSettings(f: { newDays: string; hitSold: string; hitDays: string; last: boolean }) {
  const num = (v: string, min: number, max: number, what: string) => {
    const n = Number(v.trim());
    if (!Number.isInteger(n) || n < min || n > max) throw new MetaError(`${what} — ціле число від ${min} до ${max}`);
    return n;
  };
  const newDays = num(f.newDays, 1, 365, "Дні новинки");
  const hitSold = num(f.hitSold, 0, 999, "Поріг хіта, штук");
  const hitDays = num(f.hitDays, 1, 365, "Поріг хіта, днів");
  setSetting("badge_new_days", String(newDays));
  setSetting("badge_hit_sold", String(hitSold));
  setSetting("badge_hit_days", String(hitDays));
  setSetting("badge_last", f.last ? "on" : "off");
}
