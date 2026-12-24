"use client";

import Link from "next/link";
import { useState } from "react";
import { formatPrice, ptext, totalStock, type Product } from "@/lib/catalog";
import { useStore } from "@/lib/store";
import { Icon } from "./Icon";
import { JacketArt } from "./JacketArt";
import { useLang } from "./LangProvider";

export function ProductImage({ product, index = 0, className = "", sizes }: { product: Product; index?: number; className?: string; sizes?: string }) {
  const { lang } = useLang();
  const src = product.images?.[index];
  if (src) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={src} alt={ptext(product, lang).name} loading="lazy" sizes={sizes} className={`h-full w-full object-cover ${className}`} />
    );
  }
  return <JacketArt product={product} lang={lang} className={`h-full w-full ${className}`} />;
}

export function FavoriteButton({ slug, className = "" }: { slug: string; className?: string }) {
  const { favorites, toggleFavorite } = useStore();
  const { t } = useLang();
  const on = favorites.includes(slug);
  const [pop, setPop] = useState(0); // «пульс» сердечка лише при додаванні
  return (
    <button
      type="button"
      onClick={(e) => {
        e.preventDefault();
        if (!on) setPop((n) => n + 1);
        toggleFavorite(slug);
      }}
      aria-pressed={on}
      aria-label={on ? t({ uk: "Прибрати з обраного", en: "Remove from favourites" }) : t({ uk: "Додати в обране", en: "Add to favourites" })}
      className={`grid h-9 w-9 place-items-center rounded-full bg-surface/90 text-fg transition duration-150 hover:bg-surface active:scale-90 ${className}`}
    >
      <svg key={pop} className={pop ? "anim-heart" : undefined} width="18" height="18" viewBox="0 0 24 24" fill={on ? "var(--ws-accent)" : "none"} stroke={on ? "var(--ws-accent)" : "currentColor"} strokeWidth="1.6" aria-hidden="true">
        <path d="M12 20s-7-4.4-9.2-9A5 5 0 0 1 12 6a5 5 0 0 1 9.2 5c-2.2 4.6-9.2 9-9.2 9Z" />
      </svg>
    </button>
  );
}

export function Badge({ children, tone = "accent" }: { children: React.ReactNode; tone?: "accent" | "sale" | "muted" }) {
  const cls =
    tone === "sale" ? "bg-accent text-surface" : tone === "muted" ? "bg-surface-alt text-fg-subtle" : "bg-accent-soft text-accent";
  return <span className={`label-s inline-block h-6 max-w-full truncate rounded-xs px-2 leading-6 ${cls}`}>{children}</span>;
}

export function ProductCard({ product }: { product: Product }) {
  useStore(); // підписка на живі залишки
  const { lang, href, t } = useLang();
  const txt = ptext(product, lang);
  const soldOut = totalStock(product) === 0;
  const discount = product.oldPrice ? Math.round((1 - product.price / product.oldPrice) * 100) : 0;
  return (
    // Обгортка .fade-up — поява при прокрутці (translate); підйом на hover — на внутрішньому блоці, щоб не сваритись за transition.
    <div className="fade-up">
    <div className="card-lift press group relative">
      <Link href={href(`/product/${product.slug}`)} className="block">
      <div className="relative aspect-[4/5] overflow-hidden rounded-s bg-surface-alt">
        <ProductImage product={product} className="transition-[scale] duration-500 ease-[var(--ease-out)] group-hover:scale-[1.04]" sizes="(min-width:1024px) 25vw, 50vw" />
        <div className="absolute left-2 right-12 top-2 flex sm:left-3 sm:top-3">
          {soldOut ? <Badge tone="muted">{t({ uk: "Немає в наявності", en: "Out of stock" })}</Badge> : discount ? <Badge tone="sale">−{discount}%</Badge> : <Badge>{t({ uk: "Вишивка гладдю", en: "Satin-stitch embroidery" })}</Badge>}
        </div>
      </div>
      <div className="mt-3 space-y-1">
        <p className="body-s font-medium text-fg">{txt.name}</p>
        <p className="caption text-fg-subtle">{t({ uk: "Вишивка", en: "Embroidery" })}: {txt.embroidery}</p>
        <p className="body-s font-semibold">
          <span className={discount ? "text-accent" : ""}>{formatPrice(product.price)}</span>
          {product.oldPrice && <s className="caption ml-2 font-normal text-fg-subtle">{formatPrice(product.oldPrice)}</s>}
        </p>
      </div>
      </Link>
      <FavoriteButton slug={product.slug} className="absolute right-2 top-2 sm:right-3 sm:top-3" />
    </div>
    </div>
  );
}

export function ProductGrid({ products, cols = 4 }: { products: Product[]; cols?: 3 | 4 }) {
  return (
    <div className={`grid grid-cols-2 gap-x-4 gap-y-8 lg:gap-x-6 lg:gap-y-10 ${cols === 4 ? "lg:grid-cols-4" : "lg:grid-cols-3"}`}>
      {products.map((p) => (
        <ProductCard key={p.slug} product={p} />
      ))}
    </div>
  );
}
