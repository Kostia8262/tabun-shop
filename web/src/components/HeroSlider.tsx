"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { formatPrice, getProduct, ptext, type Product } from "@/lib/catalog";
import { useLang } from "./LangProvider";
import { useStore } from "@/lib/store";
import { ProductImage } from "./ProductCard";
import { Icon } from "./Icon";

// Слайдер головного блоку: кілька слайдів по колу (після останнього — знову перший).
// Слайди — фото, завантажені в адмінці («Слайдер головної»); якщо жодного не ввімкнено — куртки з каталогу (slugs).
// Сам гортає раз на INTERVAL; пауза — під курсором, у фокусі, у фоновій вкладці та при prefers-reduced-motion.
// Перехід — затухання (ease-out), без пружин. На телефоні — свайп.

const INTERVAL = 5500;

// Слайд з адмінки, як його віддає сервер (src/lib/hero.ts): тексти вже потрібною мовою.
export type HeroSlideData = {
  key: string;
  src: string;
  srcMobile: string;
  mw: number; // ширина телефонного варіанта, px
  w: number;
  h: number;
  alt: string;
  slug?: string; // товар: підпис і посилання — його, ціна жива
  href?: string; // своє посилання, якщо товару немає
  title?: string; // свій підпис, якщо товару немає
};

type Slide = { key: string; product?: Product; img?: HeroSlideData; link?: string; name?: string };

export function HeroSlider({ slugs, slides: uploaded = [], className = "" }: { slugs: string[]; slides?: HeroSlideData[]; className?: string }) {
  const { lang, href, t } = useLang();
  useStore(); // ціна й мітки після живих даних
  const slides: Slide[] = uploaded.length
    ? uploaded.map((s) => {
        const product = s.slug ? getProduct(s.slug) : undefined;
        if (product) return { key: s.key, img: s, product, link: href(`/product/${product.slug}`), name: ptext(product, lang).name };
        return { key: s.key, img: s, link: s.href ? (s.href.startsWith("/") ? href(s.href) : s.href) : undefined, name: s.title };
      })
    : (slugs.map(getProduct).filter(Boolean) as Product[]).map((p) => ({ key: p.slug, product: p, link: href(`/product/${p.slug}`), name: ptext(p, lang).name }));
  const n = slides.length;
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const [reduced, setReduced] = useState(false);
  const touch = useRef<number | null>(null);

  const go = useCallback((k: number) => setI(((k % n) + n) % n), [n]);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const upd = () => setReduced(mq.matches);
    upd();
    mq.addEventListener("change", upd);
    return () => mq.removeEventListener("change", upd);
  }, []);

  useEffect(() => {
    if (n < 2 || paused || reduced) return;
    const id = window.setTimeout(() => { if (!document.hidden) go(i + 1); }, INTERVAL);
    return () => window.clearTimeout(id);
  }, [i, n, paused, reduced, go]);

  if (!n) return null;
  const cur = slides[Math.min(i, n - 1)];
  const label = (s: Slide, k: number) => s.name || s.img?.alt || `${t({ uk: "Слайд", en: "Slide" })} ${k + 1}`;

  return (
    <div
      className={`group/hero relative overflow-hidden bg-surface-alt ${className}`}
      role="region"
      aria-roledescription={t({ uk: "карусель", en: "carousel" })}
      aria-label={t({ uk: "Куртки з вишивкою", en: "Embroidered jackets" })}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
      onTouchStart={(e) => { touch.current = e.touches[0].clientX; }}
      onTouchEnd={(e) => {
        if (touch.current == null) return;
        const dx = e.changedTouches[0].clientX - touch.current;
        touch.current = null;
        if (Math.abs(dx) > 40) go(dx < 0 ? i + 1 : i - 1);
      }}
    >
      {slides.map((s, k) => {
        const cls = `absolute inset-0 block transition-opacity duration-700 ease-[var(--ease-out)] ${k === i ? "z-[1] opacity-100" : "pointer-events-none opacity-0"}`;
        const zoom = "transition-[scale] duration-700 ease-[var(--ease-out)] group-hover/hero:scale-[1.03]";
        const pic = s.img ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={s.img.src}
            srcSet={`${s.img.srcMobile} ${s.img.mw}w, ${s.img.src} ${s.img.w}w`}
            sizes="(min-width: 1024px) 50vw, 100vw"
            width={s.img.w}
            height={s.img.h}
            alt={s.img.alt}
            loading={k === 0 ? "eager" : "lazy"}
            fetchPriority={k === 0 ? "high" : undefined}
            decoding="async"
            className={`h-full w-full object-cover ${zoom}`}
          />
        ) : (
          s.product && <ProductImage product={s.product} priority={k === 0} className={zoom} />
        );
        return s.link ? (
          <Link key={s.key} href={s.link} aria-hidden={k !== i} tabIndex={k === i ? 0 : -1} aria-label={label(s, k)} className={cls}>
            {pic}
          </Link>
        ) : (
          <div key={s.key} aria-hidden={k !== i} className={cls}>{pic}</div>
        );
      })}

      {/* Підпис слайду: товар — назва · ціна, свій слайд — заголовок */}
      {cur.name && (
        <Caption link={cur.link}>
          {cur.product?.model3d && <Icon name="cube" size={18} />}
          <span className="truncate">{cur.name}</span>
          {cur.product && <span className="shrink-0 tabular-nums text-fg-muted">· {formatPrice(cur.product.price)}</span>}
          {cur.product?.model3d && <span className="shrink-0 text-fg-muted max-sm:hidden">· {t({ uk: "покрутіть у 3D", en: "spin it in 3D" })}</span>}
        </Caption>
      )}

      {n > 1 && (
        <>
          <div className="absolute bottom-4 right-4 z-[2] flex gap-2 lg:bottom-5 lg:right-5">
            <button type="button" onClick={() => go(i - 1)} className="icon-btn bg-surface/90 text-fg hover:bg-surface" aria-label={t({ uk: "Попередній слайд", en: "Previous slide" })}>
              <Icon name="chevronLeft" size={18} />
            </button>
            <button type="button" onClick={() => go(i + 1)} className="icon-btn bg-surface/90 text-fg hover:bg-surface" aria-label={t({ uk: "Наступний слайд", en: "Next slide" })}>
              <Icon name="chevronRight" size={18} />
            </button>
          </div>
          <div className="absolute inset-x-0 top-4 z-[2] flex justify-center gap-1.5 lg:top-5" role="tablist" aria-label={t({ uk: "Слайди", en: "Slides" })}>
            {slides.map((s, k) => (
              <button
                key={s.key}
                type="button"
                role="tab"
                aria-selected={k === i}
                aria-label={`${k + 1} / ${n}: ${label(s, k)}`}
                onClick={() => go(k)}
                className="grid h-6 place-items-center px-0.5"
              >
                <span className={`block h-1 rounded-xs transition-[width,background-color] duration-300 ease-[var(--ease-out)] ${k === i ? "w-8 bg-fg" : "w-4 bg-fg/30 hover:bg-fg/50"}`} />
              </button>
            ))}
          </div>
        </>
      )}
      <p className="sr-only" aria-live="polite">{`${i + 1} / ${n}: ${label(cur, i)}`}</p>
    </div>
  );
}

function Caption({ link, children }: { link?: string; children: React.ReactNode }) {
  const cls = "hero-in hero-in-4 absolute bottom-4 left-4 z-[2] flex max-w-[calc(100%-7rem)] items-center gap-2 rounded-s bg-surface/90 px-3 py-2 body-s font-medium !no-underline lg:bottom-5 lg:left-5";
  return link ? <Link href={link} tabIndex={-1} className={cls}>{children}</Link> : <p className={cls}>{children}</p>;
}
