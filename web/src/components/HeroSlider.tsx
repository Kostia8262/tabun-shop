"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { formatPrice, getProduct, ptext, type Product } from "@/lib/catalog";
import { useLang } from "./LangProvider";
import { useStore } from "@/lib/store";
import { ProductImage } from "./ProductCard";
import { Icon } from "./Icon";

// Слайдер головного блоку: кілька курток по колу (після останньої — знову перша).
// Сам гортає раз на INTERVAL; пауза — під курсором, у фокусі, у фоновій вкладці та при prefers-reduced-motion.
// Перехід — затухання (ease-out), без пружин. На телефоні — свайп.

const INTERVAL = 5500;

export function HeroSlider({ slugs, className = "" }: { slugs: string[]; className?: string }) {
  const { lang, href, t } = useLang();
  useStore(); // ціна й мітки після живих даних
  const slides = slugs.map(getProduct).filter(Boolean) as Product[];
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
  const cur = slides[i];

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
      {slides.map((p, k) => (
        <Link
          key={p.slug}
          href={href(`/product/${p.slug}`)}
          aria-hidden={k !== i}
          tabIndex={k === i ? 0 : -1}
          aria-label={ptext(p, lang).name}
          className={`absolute inset-0 block transition-opacity duration-700 ease-[var(--ease-out)] ${k === i ? "z-[1] opacity-100" : "pointer-events-none opacity-0"}`}
        >
          <ProductImage product={p} priority={k === 0} className="transition-[scale] duration-700 ease-[var(--ease-out)] group-hover/hero:scale-[1.03]" />
        </Link>
      ))}

      {/* Підпис слайду */}
      <Link
        href={href(`/product/${cur.slug}`)}
        tabIndex={-1}
        className="hero-in hero-in-4 absolute bottom-4 left-4 z-[2] flex max-w-[calc(100%-7rem)] items-center gap-2 rounded-s bg-surface/90 px-3 py-2 body-s font-medium !no-underline lg:bottom-5 lg:left-5"
      >
        {cur.model3d && <Icon name="cube" size={18} />}
        <span className="truncate">{ptext(cur, lang).name}</span>
        <span className="shrink-0 tabular-nums text-fg-muted">· {formatPrice(cur.price)}</span>
        {cur.model3d && <span className="shrink-0 text-fg-muted max-sm:hidden">· {t({ uk: "покрутіть у 3D", en: "spin it in 3D" })}</span>}
      </Link>

      {n > 1 && (
        <>
          <div className="absolute bottom-4 right-4 z-[2] flex gap-2 lg:bottom-5 lg:right-5">
            <button type="button" onClick={() => go(i - 1)} className="icon-btn bg-surface/90 text-fg hover:bg-surface" aria-label={t({ uk: "Попередня куртка", en: "Previous jacket" })}>
              <Icon name="chevronLeft" size={18} />
            </button>
            <button type="button" onClick={() => go(i + 1)} className="icon-btn bg-surface/90 text-fg hover:bg-surface" aria-label={t({ uk: "Наступна куртка", en: "Next jacket" })}>
              <Icon name="chevronRight" size={18} />
            </button>
          </div>
          <div className="absolute inset-x-0 top-4 z-[2] flex justify-center gap-1.5 lg:top-5" role="tablist" aria-label={t({ uk: "Слайди", en: "Slides" })}>
            {slides.map((p, k) => (
              <button
                key={p.slug}
                type="button"
                role="tab"
                aria-selected={k === i}
                aria-label={`${k + 1} / ${n}: ${ptext(p, lang).name}`}
                onClick={() => go(k)}
                className="grid h-6 place-items-center px-0.5"
              >
                <span className={`block h-1 rounded-xs transition-[width,background-color] duration-300 ease-[var(--ease-out)] ${k === i ? "w-8 bg-fg" : "w-4 bg-fg/30 hover:bg-fg/50"}`} />
              </button>
            ))}
          </div>
        </>
      )}
      <p className="sr-only" aria-live="polite">{`${i + 1} / ${n}: ${ptext(cur, lang).name}`}</p>
    </div>
  );
}
