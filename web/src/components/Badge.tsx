import { totalStock, type Product } from "@/lib/catalog";
import type { Lang } from "@/lib/i18n";

export type BadgeTone = "new" | "sale" | "last" | "soldout" | "instock";

const TONE: Record<BadgeTone, string> = {
  new: "bg-primary-soft text-primary",
  sale: "bg-accent text-on-accent",
  last: "bg-accent-soft text-accent",
  soldout: "bg-surface-alt text-fg-subtle",
  instock: "bg-success-soft text-success",
};

/** Плашка на фото товару й у картці. Лише те, що відрізняє куртку від сусідніх, — не загальні властивості асортименту. */
export function Badge({ tone, children, className = "" }: { tone: BadgeTone; children: React.ReactNode; className?: string }) {
  return <span className={`label-s inline-block h-6 max-w-full truncate rounded-xs px-2 leading-6 ${TONE[tone]} ${className}`}>{children}</span>;
}

const LABEL: Record<Exclude<BadgeTone, "sale">, Record<Lang, string>> = {
  new: { uk: "Новинка", en: "New" },
  last: { uk: "Остання", en: "Last one" },
  soldout: { uk: "Немає в наявності", en: "Out of stock" },
  instock: { uk: "В наявності", en: "In stock" },
};

export const badgeLabel = (tone: Exclude<BadgeTone, "sale">, lang: Lang) => LABEL[tone][lang];

/**
 * Плашки товару за пріоритетом: «Немає в наявності» — одна; інакше знижка (−N %), «Остання» (усього 1 шт.), новинка.
 * Залишки — живі (applyLiveStock), тому компонент, що викликає, має бути підписаний на useStore().
 */
export function productBadges(p: Product, lang: Lang): { tone: BadgeTone; label: string }[] {
  const total = totalStock(p);
  if (total === 0) return [{ tone: "soldout", label: LABEL.soldout[lang] }];
  const out: { tone: BadgeTone; label: string }[] = [];
  if (p.oldPrice && p.oldPrice > p.price) out.push({ tone: "sale", label: `−${Math.round((1 - p.price / p.oldPrice) * 100)}%` });
  if (total === 1) out.push({ tone: "last", label: LABEL.last[lang] });
  if (p.isNew) out.push({ tone: "new", label: LABEL.new[lang] });
  return out;
}
