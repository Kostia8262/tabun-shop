"use client";

import { useEffect, useRef, useState } from "react";
import { usePresence } from "@/lib/usePresence";
import { useDialog } from "@/lib/useDialog";
import { SIZES, SIZE_TABLE, formatPrice, getProduct, ptext, totalStock, type Size } from "@/lib/catalog";
import { useStore } from "@/lib/store";
import { useLang } from "./LangProvider";
import { Icon } from "./Icon";
import { FavoriteButton } from "./ProductCard";
import { Badge, badgeLabel, productBadges } from "./Badge";
import { TrustList } from "./TrustList";

export { SIZE_TABLE };

const T = {
  uk: {
    size: "Розмір", chest: "Груди, см", length: "Довжина, см", sleeve: "Рукав, см",
    soldOut: "Немає в наявності", embroidery: "Вишивка",
    sizeGuide: "Таблиця розмірів", lastOne: "остання", chooseSize: "Оберіть розмір", chooseCta: "Обрати розмір",
    lastLeft: "Залишилась остання куртка в цьому розмірі", add: "Додати в кошик", added: "Додано",
    customQ: "Хочете цей мотив на своїй куртці?", customLink: "Вишивка на замовлення від 21 дня",
    close: "Закрити",
    fits: (s: string, chest: string, len: string, sleeve: string) => `${s}: груди ${chest} см, довжина ${len} см, рукав ${sleeve} см.`,
    between: "Між розмірами — беріть більший: денім не тягнеться.",
    measure: "Міряйте по найширшій частині грудей. Між розмірами — беріть більший: денім не тягнеться.",
  },
  en: {
    size: "Size", chest: "Chest, cm", length: "Length, cm", sleeve: "Sleeve, cm",
    soldOut: "Out of stock", embroidery: "Embroidery",
    sizeGuide: "Size guide", lastOne: "last one", chooseSize: "Choose a size", chooseCta: "Choose a size",
    lastLeft: "Only one jacket left in this size", add: "Add to bag", added: "Added",
    customQ: "Want this design on your own jacket?", customLink: "Custom embroidery from 21 days",
    close: "Close",
    fits: (s: string, chest: string, len: string, sleeve: string) => `${s}: chest ${chest} cm, length ${len} cm, sleeve ${sleeve} cm.`,
    between: "Between sizes? Go up one: denim doesn't stretch.",
    measure: "Measure around the fullest part of your chest. Between sizes? Go up one: denim doesn't stretch.",
  },
};

export function SizeTable() {
  const { lang } = useLang();
  const t = T[lang];
  return (
    <table className="w-full body-s">
      <thead>
        <tr className="border-b border-line text-left caption text-fg-subtle">
          <th className="py-2 font-medium">{t.size}</th><th className="font-medium">UA</th><th className="font-medium">{t.chest}</th><th className="font-medium">{t.length}</th><th className="font-medium">{t.sleeve}</th>
        </tr>
      </thead>
      <tbody>
        {SIZE_TABLE.map((r) => (
          <tr key={r[0]} className="border-b border-line">
            {r.map((c, i) => <td key={i} className={`py-2.5 ${i === 0 ? "font-semibold" : ""}`}>{c}</td>)}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

// Телефон: липка панель знизу з ціною й кнопкою. Її висоту пишемо в --ws-buybar-h на <html>,
// щоб кнопка месенджера й банер cookie піднялись над нею, а низ сторінки не ховався під панеллю.
const MOBILE = "(max-width: 1023.98px)";

export function BuyBox({ slug }: { slug: string }) {
  const p = getProduct(slug)!;
  const { lang, href } = useLang();
  const t = T[lang];
  const txt = ptext(p, lang);
  const { add } = useStore();
  const [size, setSize] = useState<Size | null>(null);
  const [err, setErr] = useState(false);
  const [guide, setGuide] = useState(false);
  const guideRef = useDialog<HTMLDivElement>(guide, () => setGuide(false));
  const guideP = usePresence(guide, 260);
  const [added, setAdded] = useState(false); // кнопка на мить показує «Додано ✓»
  const [shake, setShake] = useState(0);
  const [barOn, setBarOn] = useState(false);
  const mainRef = useRef<HTMLDivElement>(null);
  const sizesRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const soldOut = totalStock(p) === 0;
  const row = size ? SIZE_TABLE.find((r) => r[0] === size) : undefined;

  useEffect(() => {
    if (!added) return;
    const id = window.setTimeout(() => setAdded(false), 1800);
    return () => window.clearTimeout(id);
  }, [added]);

  // Панель — лише коли основну кнопку прокрутили вгору за край екрана (до неї ще не догортали — панель не потрібна).
  useEffect(() => {
    const el = mainRef.current;
    if (!el || soldOut) return;
    const io = new IntersectionObserver(([e]) => setBarOn(!e.isIntersecting && e.boundingClientRect.top < 0), { threshold: 0 });
    io.observe(el);
    return () => io.disconnect();
  }, [soldOut]);

  useEffect(() => {
    const root = document.documentElement;
    const apply = () => {
      const h = barOn && window.matchMedia(MOBILE).matches ? barRef.current?.offsetHeight ?? 0 : 0;
      if (h) {
        root.style.setProperty("--ws-buybar-h", `${h}px`);
        document.body.style.paddingBottom = `${h}px`;
      } else {
        root.style.removeProperty("--ws-buybar-h");
        document.body.style.paddingBottom = "";
      }
    };
    apply();
    window.addEventListener("resize", apply);
    return () => {
      window.removeEventListener("resize", apply);
      root.style.removeProperty("--ws-buybar-h");
      document.body.style.paddingBottom = "";
    };
  }, [barOn]);

  const askSize = () => {
    setErr(true);
    setShake((n) => n + 1);
  };

  const onAdd = () => {
    if (!size) return askSize();
    add(slug, size);
    setAdded(true);
  };

  // З панелі без розміру: ведемо до чипів і підсвічуємо їх.
  const fromBar = () => {
    if (size) return onAdd();
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    sizesRef.current?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "center" });
    askSize();
  };

  const addLabel = (withSize: boolean) =>
    added ? (
      <span key="added" className="anim-fade flex items-center gap-2"><Icon name="check" size={18} /> {t.added}</span>
    ) : (
      <span key="add" className="anim-fade flex items-center gap-2"><Icon name="bag" size={18} /> {soldOut ? t.soldOut : withSize && size ? `${t.add} · ${size}` : t.add}</span>
    );

  return (
    <div>
      <div className="flex flex-wrap gap-2">
        {productBadges(p, lang).map((b) => <Badge key={b.tone} tone={b.tone}>{b.label}</Badge>)}
        {!soldOut && <Badge tone="instock">{badgeLabel("instock", lang)}</Badge>}
      </div>
      <h1 className="h3 mt-4">{txt.name}</h1>
      <p className="body-s mt-2 text-fg-muted">{t.embroidery}: {txt.embroidery}</p>
      <p className="h4 mt-4">
        <span className={p.oldPrice ? "text-accent" : ""}>{formatPrice(p.price)}</span>
        {p.oldPrice && <s className="body-m ml-3 text-fg-subtle">{formatPrice(p.oldPrice)}</s>}
      </p>

      <div ref={sizesRef}>
        <div className="mt-6 flex items-center justify-between">
          <p className="label-m">{t.size}{size ? `: ${size}` : ""}</p>
          <button className="link-arrow" onClick={() => setGuide(true)}>{t.sizeGuide} <Icon name="ruler" size={14} /></button>
        </div>
        <div
          className={`mt-3 flex flex-wrap items-start gap-2 rounded-s outline-offset-4 transition-[outline-color] duration-(--dur-base) ${err ? "outline-2 outline-error" : "outline-2 outline-transparent"}`}
          role="radiogroup"
          aria-label={t.size}
        >
          {SIZES.map((s) => {
            const out = p.stock[s] <= 0;
            const last = p.stock[s] === 1;
            return (
              <div key={s} className="flex flex-col items-center gap-1">
                <button
                  role="radio"
                  aria-checked={size === s}
                  aria-describedby={last ? `last-${s}` : undefined}
                  disabled={out}
                  onClick={() => {
                    setSize(s);
                    setErr(false);
                  }}
                  className="chip min-w-[52px]"
                >
                  {s}
                </button>
                {last && <span id={`last-${s}`} className="caption text-accent">{t.lastOne}</span>}
              </div>
            );
          })}
        </div>
        {err && <p key={shake} className="anim-notify caption mt-2 flex items-center gap-1 text-error" role="alert"><Icon name="alert" size={14} /> {t.chooseSize}</p>}
        {size && p.stock[size] === 1 && <p className="caption mt-2 text-accent">{t.lastLeft}</p>}
        {!soldOut && (
          <p className="caption mt-3 text-fg-muted">
            {row && <span className="block font-semibold text-fg">{t.fits(row[0], row[2], row[3], row[4])}</span>}
            {t.between}
          </p>
        )}
      </div>

      <div ref={mainRef} className="mt-6 flex gap-3">
        <button className={`btn btn-l flex-1 ${added ? "btn-primary !bg-success" : "btn-primary"}`} onClick={onAdd} disabled={soldOut} aria-live="polite">
          {addLabel(false)}
        </button>
        <FavoriteButton slug={slug} className="h-[52px] w-[52px] border border-line-strong" />
      </div>

      <p className="body-s mt-4 text-fg-muted">
        {t.customQ} <a href={href(`/custom?ref=${slug}`)} className="text-accent underline underline-offset-2">{t.customLink}</a>
      </p>

      <TrustList lang={lang} variant="compact" className="mt-6" />

      {!soldOut && (
        <div
          ref={barRef}
          aria-hidden={!barOn}
          inert={!barOn}
          className={`fixed inset-x-0 bottom-0 z-(--z-overlay) border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] transition-transform duration-(--dur-base) ease-(--ease-out) motion-reduce:transition-none lg:hidden ${barOn ? "translate-y-0" : "translate-y-full"}`}
        >
          <div className="container-ws flex items-center gap-4 py-3">
            <div className="min-w-0 flex-1">
              <p className="caption truncate text-fg-muted">{txt.name}</p>
              <p className="h5">
                <span className={p.oldPrice ? "text-accent" : ""}>{formatPrice(p.price)}</span>
                {p.oldPrice && <s className="caption ml-2 font-normal text-fg-subtle">{formatPrice(p.oldPrice)}</s>}
              </p>
            </div>
            <button className={`btn shrink-0 ${added ? "btn-primary !bg-success" : "btn-primary"}`} onClick={fromBar} aria-live="polite">
              {size ? addLabel(true) : <span className="flex items-center gap-2"><Icon name="ruler" size={18} /> {t.chooseCta}</span>}
            </button>
          </div>
        </div>
      )}

      {guideP.mounted && (
        <div className={`fixed inset-0 z-(--z-drawer) grid place-items-end sm:place-items-center ${guideP.state === "closing" ? "pointer-events-none" : ""}`} role="dialog" aria-modal="true" aria-label={t.sizeGuide}>
          <div data-state={guideP.state} className="anim-overlay absolute inset-0 bg-[var(--ws-overlay)]" onClick={() => setGuide(false)} />
          <div ref={guideRef} data-state={guideP.state} className="anim-sheet anim-sheet-pop relative w-full rounded-t-m bg-surface p-6 sm:max-w-[560px] sm:rounded-m">
            <div className="mb-4 flex items-center justify-between">
              <p className="h4">{t.sizeGuide}</p>
              <button className="icon-btn -mr-2" aria-label={t.close} onClick={() => setGuide(false)}><Icon name="close" size={22} /></button>
            </div>
            <SizeTable />
            <p className="caption mt-4 text-fg-muted">{t.measure}</p>
          </div>
        </div>
      )}
    </div>
  );
}
