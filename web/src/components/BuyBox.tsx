"use client";

import { useEffect, useState } from "react";
import { usePresence } from "@/lib/usePresence";
import { useDialog } from "@/lib/useDialog";
import { SIZES, SIZE_TABLE, formatPrice, getProduct, ptext, totalStock, type Size } from "@/lib/catalog";
import { useStore } from "@/lib/store";
import { useLang } from "./LangProvider";
import { Icon } from "./Icon";
import { FavoriteButton } from "./ProductCard";
import { Badge, badgeLabel, productBadges } from "./Badge";

export { SIZE_TABLE };

const T = {
  uk: {
    size: "Розмір", chest: "Груди, см", length: "Довжина, см", sleeve: "Рукав, см",
    soldOut: "Немає в наявності", embroidery: "Вишивка",
    sizeGuide: "Таблиця розмірів", lastOne: "Остання", chooseSize: "Оберіть розмір",
    lastLeft: "Залишилась остання куртка в цьому розмірі", add: "Додати в кошик", added: "Додано",
    customPre: "Цю вишивку можна замовити під ваш розмір — ", customLink: "вишивка на замовлення", customPost: ", від 21 дня.",
    ship: "Відправка за 1–2 робочі дні · Нова пошта по Україні", returns: "Обмін і повернення 14 днів",
    machine: "Машинна вишивка гладдю, кожну куртку перевіряємо вручну", close: "Закрити",
    measure: "Міряйте по найширшій частині грудей. Між розмірами — беріть більший: денім не тягнеться.",
  },
  en: {
    size: "Size", chest: "Chest, cm", length: "Length, cm", sleeve: "Sleeve, cm",
    soldOut: "Out of stock", embroidery: "Embroidery",
    sizeGuide: "Size guide", lastOne: "Last one", chooseSize: "Choose a size",
    lastLeft: "Only one jacket left in this size", add: "Add to cart", added: "Added",
    customPre: "We can embroider this design in your size — ", customLink: "custom embroidery", customPost: ", from 21 days.",
    ship: "Ships in 1–2 working days · Nova Poshta within Ukraine", returns: "14-day exchanges and returns",
    machine: "Machine satin-stitch embroidery, every jacket checked by hand", close: "Close",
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
  useEffect(() => {
    if (!added) return;
    const id = window.setTimeout(() => setAdded(false), 1800);
    return () => window.clearTimeout(id);
  }, [added]);
  const soldOut = totalStock(p) === 0;

  const onAdd = () => {
    if (!size) {
      setErr(true);
      setShake((n) => n + 1);
      return;
    }
    add(slug, size);
    setAdded(true);
  };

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

      <div className="mt-6 flex items-center justify-between">
        <p className="label-m">{t.size}{size ? `: ${size}` : ""}</p>
        <button className="link-arrow" onClick={() => setGuide(true)}>{t.sizeGuide} <Icon name="ruler" size={14} /></button>
      </div>
      <div className="mt-3 flex flex-wrap gap-2" role="radiogroup" aria-label={t.size}>
        {SIZES.map((s) => {
          const out = p.stock[s] <= 0;
          const on = size === s;
          return (
            <button
              key={s}
              role="radio"
              aria-checked={on}
              disabled={out}
              title={out ? t.soldOut : p.stock[s] === 1 ? t.lastOne : undefined}
              onClick={() => {
                setSize(s);
                setErr(false);
              }}
              className={`relative h-11 min-w-[52px] rounded-s border px-3 body-s font-semibold transition duration-150 active:scale-95 ${
                on ? "scale-[1.04] border-primary bg-primary text-on-primary" : out ? "border-line text-disabled-fg line-through" : "border-line-strong bg-surface hover:border-fg"
              }`}
            >
              {s}
            </button>
          );
        })}
      </div>
      {err && <p key={shake} className="anim-notify caption mt-2 flex items-center gap-1 text-error" role="alert"><Icon name="alert" size={14} /> {t.chooseSize}</p>}
      {size && p.stock[size] === 1 && <p className="caption mt-2 text-accent">{t.lastLeft}</p>}

      <div className="mt-6 flex gap-3">
        <button className={`btn btn-l flex-1 ${added ? "btn-primary !bg-success" : "btn-primary"}`} onClick={onAdd} disabled={soldOut} aria-live="polite">
          {added ? (
            <span key="added" className="anim-fade flex items-center gap-2"><Icon name="check" size={18} /> {t.added}</span>
          ) : (
            <span key="add" className="anim-fade flex items-center gap-2"><Icon name="bag" size={18} /> {soldOut ? t.soldOut : t.add}</span>
          )}
        </button>
        <FavoriteButton slug={slug} className="h-[52px] w-[52px] border border-line-strong" />
      </div>
      {soldOut && (
        <p className="body-s mt-3 text-fg-muted">
          {t.customPre}<a href={href(`/custom?ref=${slug}`)} className="text-accent underline">{t.customLink}</a>{t.customPost}
        </p>
      )}

      <ul className="mt-6 space-y-2 body-s text-fg-muted">
        {!soldOut && <li className="flex items-center gap-2"><Icon name="truck" size={18} /> {t.ship}</li>}
        <li className="flex items-center gap-2"><Icon name="return" size={18} /> {t.returns}</li>
        <li className="flex items-center gap-2"><Icon name="needle" size={18} /> {t.machine}</li>
      </ul>

      {guideP.mounted && (
        <div className={`fixed inset-0 z-(--z-drawer) grid place-items-end sm:place-items-center ${guideP.state === "closing" ? "pointer-events-none" : ""}`} role="dialog" aria-modal="true" aria-label={t.sizeGuide}>
          <div data-state={guideP.state} className="anim-overlay absolute inset-0 bg-[var(--ws-overlay)]" onClick={() => setGuide(false)} />
          <div ref={guideRef} data-state={guideP.state} className="anim-sheet anim-sheet-pop relative w-full rounded-t-m bg-surface p-6 sm:max-w-[560px] sm:rounded-m">
            <div className="mb-4 flex items-center justify-between">
              <p className="h4">{t.sizeGuide}</p>
              <button className="grid h-10 w-10 place-items-center" aria-label={t.close} onClick={() => setGuide(false)}><Icon name="close" size={22} /></button>
            </div>
            <SizeTable />
            <p className="caption mt-4 text-fg-muted">{t.measure}</p>
          </div>
        </div>
      )}
    </div>
  );
}
