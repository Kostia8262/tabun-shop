"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { usePresence } from "@/lib/usePresence";
import { SIZES, formatPrice, ptext, type Product, type Size } from "@/lib/catalog";
import { useStore } from "@/lib/store";
import { Icon } from "./Icon";
import { JacketArt } from "./JacketArt";
import { Badge, productBadges } from "./Badge";
import { useLang } from "./LangProvider";

export function ProductImage({ product, index = 0, className = "", sizes, priority = false }: { product: Product; index?: number; className?: string; sizes?: string; priority?: boolean }) {
  const { lang } = useLang();
  const src = product.images?.[index];
  if (src) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={src} alt={ptext(product, lang).name} loading={priority ? "eager" : "lazy"} fetchPriority={priority ? "high" : undefined} sizes={sizes} className={`h-full w-full object-cover ${className}`} />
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
      className={`fav-btn grid h-10 w-10 place-items-center rounded-s bg-surface/90 text-fg ${className}`}
    >
      <svg key={pop} className={pop ? "anim-heart" : undefined} width="18" height="18" viewBox="0 0 24 24" fill={on ? "var(--ws-accent)" : "none"} stroke={on ? "var(--ws-accent)" : "currentColor"} strokeWidth="1.6" aria-hidden="true">
        <path d="M12 20s-7-4.4-9.2-9A5 5 0 0 1 12 6a5 5 0 0 1 9.2 5c-2.2 4.6-9.2 9-9.2 9Z" />
      </svg>
    </button>
  );
}

// Швидка покупка з картки: розмір обов'язковий, тож кнопка відкриває вибір розміру (лише доступні активні).
// Один розмір у наявності — кладемо одразу. Немає жодного — кнопки немає. Кошик відкривається сам (store.add).
export function QuickBuy({ product, className = "" }: { product: Product; className?: string }) {
  const { add } = useStore();
  const { t, href } = useLang();
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const pr = usePresence(open, 200);
  const avail = SIZES.filter((s) => product.stock[s] > 0);
  const name = ptext(product, useLang().lang).name;

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    const onDown = (e: PointerEvent) => { if (box.current && !box.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown);
    return () => { document.removeEventListener("keydown", onKey); document.removeEventListener("pointerdown", onDown); };
  }, [open]);

  if (!avail.length) return null;
  const pick = (size: Size) => { setOpen(false); add(product.slug, size); };

  return (
    <div ref={box} className={className || "relative"}>
      <button
        type="button"
        className="quick-buy grid h-10 w-10 place-items-center rounded-s border border-line bg-surface text-fg"
        aria-label={t({ uk: `Швидка покупка: ${name}`, en: `Quick buy: ${name}` })}
        aria-expanded={avail.length > 1 ? open : undefined}
        aria-haspopup={avail.length > 1 ? "dialog" : undefined}
        onClick={(e) => { e.preventDefault(); if (avail.length === 1) pick(avail[0]); else setOpen((v) => !v); }}
      >
        <Icon name="bag" size={18} />
      </button>
      {pr.mounted && (
        <div
          role="dialog"
          aria-label={t({ uk: "Оберіть розмір", en: "Choose a size" })}
          data-state={pr.state}
          className="anim-fade absolute bottom-12 right-0 z-10 w-[min(15rem,calc(100vw-2rem))] rounded-m border border-line bg-surface p-3 shadow-(--ws-shadow-m)"
        >
          <p className="label-s mb-2 text-fg-subtle">{t({ uk: "Оберіть розмір", en: "Choose a size" })}</p>
          <div className="flex flex-wrap gap-2">
            {SIZES.map((s) => (
              <button key={s} type="button" className="chip" disabled={product.stock[s] <= 0} onClick={() => pick(s)}
                aria-label={product.stock[s] <= 0 ? t({ uk: `${s} — немає`, en: `${s} — sold out` }) : t({ uk: `Додати в кошик, розмір ${s}`, en: `Add to bag, size ${s}` })}>
                {s}
              </button>
            ))}
          </div>
          <Link href={href("/sizes")} className="caption mt-3 inline-block text-fg-muted underline underline-offset-2 hover:text-fg">
            {t({ uk: "Таблиця розмірів", en: "Size guide" })}
          </Link>
        </div>
      )}
    </div>
  );
}

export function ProductCard({ product, reveal = true }: { product: Product; reveal?: boolean }) {
  useStore(); // підписка на живі залишки
  const { lang, href, t } = useLang();
  const txt = ptext(product, lang);
  const discount = product.oldPrice && product.oldPrice > product.price;
  // Лише плашки, що відрізняють куртку: немає / знижка / остання / новинка. На фото — не більше двох.
  const badges = productBadges(product, lang).slice(0, 2);
  const inStock = SIZES.filter((s) => product.stock[s] > 0);
  return (
    // Обгортка .fade-up — поява при прокрутці (translate); підйом на hover — на внутрішньому блоці, щоб не сваритись за transition.
    <div className={reveal ? "fade-up" : undefined}>
    <div className="card-lift press group relative">
      <Link href={href(`/product/${product.slug}`)} className="block">
      <div className="relative aspect-[8/9] overflow-hidden rounded-s bg-surface-alt">
        <ProductImage product={product} className="object-top transition-[scale] duration-500 ease-[var(--ease-out)] group-hover:scale-[1.04]" sizes="(min-width:1024px) 25vw, 50vw" />
        {badges.length > 0 && (
          <div className="absolute left-2 right-12 top-2 flex flex-wrap gap-1 sm:left-3 sm:top-3">
            {badges.map((b) => <Badge key={b.tone} tone={b.tone}>{b.label}</Badge>)}
          </div>
        )}
      </div>
      {/* Висота текстового блоку фіксована: назва — рівно 2 рядки, вишивка — 1, розміри з ціною — 1. Картки в ряду не «скачуть». */}
      <div className="mt-3 space-y-1">
        <p className="body-s line-clamp-2 min-h-[3em] font-medium text-fg" title={txt.name}>{txt.name}</p>
        <p className="caption truncate text-fg-subtle" title={txt.embroidery}>{t({ uk: "Вишивка", en: "Embroidery" })}: {txt.embroidery}</p>
        <div className="flex items-baseline justify-between gap-2">
          <p className="body-s shrink-0 whitespace-nowrap font-bold">
            <span className={discount ? "text-accent" : ""}>{formatPrice(product.price)}</span>
            {product.oldPrice && <s className="caption ml-1.5 font-normal text-fg-subtle">{formatPrice(product.oldPrice)}</s>}
          </p>
          <p className="caption min-w-0 truncate text-fg-muted">
            {inStock.length ? (
              <><span className="sr-only">{t({ uk: "Розміри в наявності: ", en: "Sizes in stock: " })}</span><span className="tracking-wide">{inStock.join(" ")}</span></>
            ) : t({ uk: "Немає", en: "Sold out" })}
          </p>
        </div>
      </div>
      </Link>
      {/* Керування — на фото: обране вгорі, швидка покупка внизу праворуч. Тексту під фото дістається вся ширина. */}
      <div className="pointer-events-none absolute inset-x-0 top-0 aspect-[4/5]">
        <FavoriteButton slug={product.slug} className="pointer-events-auto absolute right-2 top-2 sm:right-3 sm:top-3" />
        <QuickBuy product={product} className="pointer-events-auto absolute bottom-2 right-2 sm:bottom-3 sm:right-3" />
      </div>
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
