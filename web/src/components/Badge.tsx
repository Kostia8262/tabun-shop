import { BADGE_FLAGS, totalStock, type Product } from "@/lib/catalog";
import type { Lang } from "@/lib/i18n";

export type BadgeTone = "new" | "sale" | "last" | "soldout" | "instock" | "hit" | "custom" | "restock";

const TONE: Record<BadgeTone, string> = {
  new: "bg-primary-soft text-primary",
  sale: "bg-accent text-on-accent",
  last: "bg-accent-soft text-accent",
  soldout: "bg-surface-alt text-fg-subtle",
  instock: "bg-success-soft text-success",
  hit: "bg-primary text-on-primary",
  custom: "bg-fg text-bg",
  restock: "bg-success-soft text-success",
};

/** Плашка на фото товару й у картці. Лише те, що відрізняє куртку від сусідніх, — не загальні властивості асортименту. */
export function Badge({ tone, children, className = "" }: { tone: BadgeTone; children: React.ReactNode; className?: string }) {
  return <span className={`label-s inline-block h-6 max-w-full truncate rounded-xs px-2 leading-6 ${TONE[tone]} ${className}`}>{children}</span>;
}

const LABEL: Record<Exclude<BadgeTone, "sale" | "custom">, Record<Lang, string>> = {
  new: { uk: "Новинка", en: "New" },
  last: { uk: "Остання", en: "Last one" },
  soldout: { uk: "Немає в наявності", en: "Out of stock" },
  instock: { uk: "В наявності", en: "In stock" },
  hit: { uk: "Хіт", en: "Bestseller" },
  restock: { uk: "Знову в наявності", en: "Back in stock" },
};

export const badgeLabel = (tone: Exclude<BadgeTone, "sale" | "custom">, lang: Lang) => LABEL[tone][lang];

/**
 * Плашки товару за пріоритетом: «Немає в наявності» — одна; інакше знижка (−N %), своя мітка з адмінки,
 * «Остання» (усього 1 шт., якщо не вимкнено в адмінці), «Хіт», «Новинка». На фото картка показує перші дві.
 * Залишки й мітки — живі (applyLiveStock / applyLiveMeta), тому компонент, що викликає, має бути підписаний на useStore().
 * `opts.last` — для превʼю в адмінці; на вітрині береться BADGE_FLAGS.
 */
export function productBadges(p: Product, lang: Lang, opts: { last?: boolean } = {}): { tone: BadgeTone; label: string }[] {
  const total = totalStock(p);
  if (total === 0) return [{ tone: "soldout", label: LABEL.soldout[lang] }];
  const out: { tone: BadgeTone; label: string }[] = [];
  if (p.oldPrice && p.oldPrice > p.price) out.push({ tone: "sale", label: `−${Math.round((1 - p.price / p.oldPrice) * 100)}%` });
  const custom = p.label?.[lang] || p.label?.uk;
  if (custom) out.push({ tone: "custom", label: custom });
  if (p.restocked) out.push({ tone: "restock", label: LABEL.restock[lang] });
  if (total === 1 && (opts.last ?? BADGE_FLAGS.last)) out.push({ tone: "last", label: LABEL.last[lang] });
  if (p.isHit) out.push({ tone: "hit", label: LABEL.hit[lang] });
  if (p.isNew) out.push({ tone: "new", label: LABEL.new[lang] });
  return out;
}
