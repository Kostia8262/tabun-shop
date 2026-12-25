"use client";
// Карусель фото товару (25.12.2026): стрілки, перетягування мишею й свайп, клавіші ←/→, точки.
// На комп'ютері під курсором — кругла лупа ×ZOOM (фон тієї ж картинки), щоб роздивитися вишивку.
// Лупа — лише для «тонкого» вказівника (миша) і лише поки кнопка не натиснута: натиснув і тягнеш — гортаєш.
import { useCallback, useEffect, useRef, useState } from "react";
import { ptext, type Product } from "@/lib/catalog";
import { Icon } from "./Icon";
import { useLang } from "./LangProvider";
import { ProductImage } from "./ProductCard";

// Лупа 300 px, збільшення ×1,6 (власник 25.12: більша лінза, слабше наближення). Лише миша — див. matchMedia нижче.
const ZOOM = 1.6, LENS = 300, DRAG = 8; // px — поріг, після якого це вже перетягування, а не клік

export function PhotoCarousel({ product: p, className = "" }: { product: Product; className?: string }) {
  const { lang, t } = useLang();
  const imgs = p.images ?? [];
  const n = Math.max(1, imgs.length);
  const [idx, setIdx] = useState(0);
  const [dx, setDx] = useState(0); // зсув під час перетягування, px
  const [lens, setLens] = useState<{ x: number; y: number; w: number; h: number } | null>(null);
  const [fine, setFine] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; id: number; moved: boolean; off: number } | null>(null); // off — у ref: стан на відпусканні ще не оновлений

  useEffect(() => {
    const m = window.matchMedia("(hover: hover) and (pointer: fine)");
    setFine(m.matches);
    const on = () => setFine(m.matches);
    m.addEventListener("change", on);
    return () => m.removeEventListener("change", on);
  }, []);

  const go = useCallback((i: number) => setIdx(((i % n) + n) % n), [n]);

  const down = (e: React.PointerEvent) => {
    if (n < 2 || (e.pointerType === "mouse" && e.button !== 0)) return;
    drag.current = { x: e.clientX, id: e.pointerId, moved: false, off: 0 };
    setLens(null);
  };
  const move = (e: React.PointerEvent) => {
    const d = drag.current;
    if (d && d.id === e.pointerId) {
      const off = e.clientX - d.x;
      if (!d.moved && Math.abs(off) > DRAG) {
        d.moved = true;
        (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
      }
      if (d.moved) { d.off = off; setDx(off); }
      return;
    }
    if (fine && e.pointerType === "mouse" && imgs[idx]) {
      const r = e.currentTarget.getBoundingClientRect();
      setLens({ x: e.clientX - r.left, y: e.clientY - r.top, w: r.width, h: r.height });
    }
  };
  const up = (e: React.PointerEvent) => {
    const d = drag.current;
    drag.current = null;
    if (!d || d.id !== e.pointerId) return;
    const w = box.current?.clientWidth || 1;
    if (d.moved && Math.abs(d.off) > Math.min(80, w * 0.15)) go(idx + (d.off < 0 ? 1 : -1));
    setDx(0);
  };

  const name = ptext(p, lang).name;
  const src = imgs[idx];
  return (
    <div className={className}>
      <div
        ref={box}
        className={`group relative h-full w-full touch-pan-y select-none overflow-hidden rounded-s bg-surface-alt outline-none focus-visible:ring-2 focus-visible:ring-primary ${lens ? "cursor-none" : n > 1 ? "cursor-grab active:cursor-grabbing" : ""}`}
        role="region"
        aria-roledescription={t({ uk: "карусель", en: "carousel" })}
        aria-label={t({ uk: `Фото: ${name}`, en: `Photos: ${name}` })}
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") { e.preventDefault(); go(idx + 1); }
          if (e.key === "ArrowLeft") { e.preventDefault(); go(idx - 1); }
        }}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        onPointerLeave={() => setLens(null)}
        onDragStart={(e) => e.preventDefault()}
      >
        <div
          className={`flex h-full ${dx ? "" : "transition-transform duration-[400ms] ease-[var(--ease-out)]"}`}
          style={{ transform: `translateX(calc(${-idx * 100}% + ${dx}px))` }}
        >
          {Array.from({ length: n }, (_, i) => (
            <div key={i} className="h-full w-full shrink-0" aria-hidden={i !== idx} role="group" aria-roledescription={t({ uk: "слайд", en: "slide" })} aria-label={`${i + 1} / ${n}`}>
              <ProductImage product={p} index={i} priority={i === 0} sizes="(min-width: 1024px) 60vw, 100vw" className="pointer-events-none" />
            </div>
          ))}
        </div>

        {lens && src && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute rounded-full border-2 border-surface shadow-lg"
            style={{
              width: LENS, height: LENS, left: lens.x - LENS / 2, top: lens.y - LENS / 2,
              backgroundImage: `url(${src})`, backgroundRepeat: "no-repeat",
              // картинка — object-cover: рахуємо в координатах контейнера, як cover
              backgroundSize: `${lens.w * ZOOM}px ${lens.h * ZOOM}px`,
              backgroundPosition: `${-(lens.x * ZOOM - LENS / 2)}px ${-(lens.y * ZOOM - LENS / 2)}px`,
              backgroundColor: "var(--ws-surface-alt)",
            }}
          />
        )}

        {n > 1 && (
          <>
            <button type="button" onClick={() => go(idx - 1)} onPointerDown={(e) => e.stopPropagation()} aria-label={t({ uk: "Попереднє фото", en: "Previous photo" })}
              className="absolute left-3 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-surface/90 text-fg shadow-sm transition-[opacity,background-color,color] hover:bg-primary hover:text-on-primary lg:opacity-0 lg:group-hover:opacity-100 lg:focus-visible:opacity-100">
              <Icon name="chevronRight" size={20} className="rotate-180" />
            </button>
            <button type="button" onClick={() => go(idx + 1)} onPointerDown={(e) => e.stopPropagation()} aria-label={t({ uk: "Наступне фото", en: "Next photo" })}
              className="absolute right-3 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-surface/90 text-fg shadow-sm transition-[opacity,background-color,color] hover:bg-primary hover:text-on-primary lg:opacity-0 lg:group-hover:opacity-100 lg:focus-visible:opacity-100">
              <Icon name="chevronRight" size={20} />
            </button>
            <div className="absolute inset-x-0 bottom-3 flex justify-center gap-1" onPointerDown={(e) => e.stopPropagation()}>
              {Array.from({ length: n }, (_, i) => (
                // зона натискання 24×24, видима точка — смужка
                <button key={i} type="button" onClick={() => go(i)} aria-label={`${t({ uk: "Фото", en: "Photo" })} ${i + 1}`} aria-current={i === idx}
                  className="group grid h-6 w-8 place-items-center">
                  <span className={`block h-2 w-6 rounded-full transition-[scale,background-color] duration-[250ms] ${i === idx ? "bg-fg" : "scale-x-[.34] bg-fg/30 group-hover:scale-x-50 group-hover:bg-fg/60"}`} />
                </button>
              ))}
            </div>
          </>
        )}
      </div>
      <p className="sr-only" aria-live="polite">{`${t({ uk: "Фото", en: "Photo" })} ${idx + 1} / ${n}`}</p>
    </div>
  );
}
