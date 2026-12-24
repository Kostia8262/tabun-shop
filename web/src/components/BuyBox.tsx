"use client";

import { useState } from "react";
import { useDialog } from "@/lib/useDialog";
import { SIZES, formatPrice, getProduct, totalStock, type Size } from "@/lib/catalog";
import { useStore } from "@/lib/store";
import { Icon } from "./Icon";
import { Badge, FavoriteButton } from "./ProductCard";

export const SIZE_TABLE = [
  ["S", "44", "96–100", "60", "62"],
  ["M", "46", "100–104", "61", "63"],
  ["L", "48", "104–108", "62", "64"],
  ["XL", "50", "108–112", "63", "65"],
  ["XXL", "52", "112–116", "64", "66"],
];

export function SizeTable() {
  return (
    <table className="w-full body-s">
      <thead>
        <tr className="border-b border-line text-left caption text-fg-subtle">
          <th className="py-2 font-medium">Розмір</th><th className="font-medium">UA</th><th className="font-medium">Груди, см</th><th className="font-medium">Довжина, см</th><th className="font-medium">Рукав, см</th>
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
  const { add } = useStore();
  const [size, setSize] = useState<Size | null>(null);
  const [err, setErr] = useState(false);
  const [guide, setGuide] = useState(false);
  const guideRef = useDialog<HTMLDivElement>(guide, () => setGuide(false));
  const soldOut = totalStock(p) === 0;

  const onAdd = () => {
    if (!size) {
      setErr(true);
      return;
    }
    add(slug, size);
  };

  return (
    <div>
      <div className="flex flex-wrap gap-2">
        <Badge>Ручна вишивка</Badge>
        <Badge tone="muted">{soldOut ? "Немає в наявності" : "В наявності"}</Badge>
      </div>
      <h1 className="h3 mt-4">{p.name}</h1>
      <p className="body-s mt-2 text-fg-muted">Вишивка: {p.embroidery}</p>
      <p className="h4 mt-4">
        <span className={p.oldPrice ? "text-accent" : ""}>{formatPrice(p.price)}</span>
        {p.oldPrice && <s className="body-m ml-3 text-fg-subtle">{formatPrice(p.oldPrice)}</s>}
      </p>

      <div className="mt-6 flex items-center justify-between">
        <p className="label-m">Розмір{size ? `: ${size}` : ""}</p>
        <button className="link-arrow" onClick={() => setGuide(true)}>Таблиця розмірів <Icon name="ruler" size={14} /></button>
      </div>
      <div className="mt-3 flex flex-wrap gap-2" role="radiogroup" aria-label="Розмір">
        {SIZES.map((s) => {
          const out = p.stock[s] <= 0;
          const on = size === s;
          return (
            <button
              key={s}
              role="radio"
              aria-checked={on}
              disabled={out}
              title={out ? "Немає в наявності" : p.stock[s] === 1 ? "Остання" : undefined}
              onClick={() => {
                setSize(s);
                setErr(false);
              }}
              className={`relative h-11 min-w-[52px] rounded-s border px-3 body-s font-semibold transition ${
                on ? "border-primary bg-primary text-on-primary" : out ? "border-line text-disabled-fg line-through" : "border-line-strong bg-surface hover:border-fg"
              }`}
            >
              {s}
            </button>
          );
        })}
      </div>
      {err && <p className="caption mt-2 flex items-center gap-1 text-error" role="alert"><Icon name="alert" size={14} /> Оберіть розмір</p>}
      {size && p.stock[size] === 1 && <p className="caption mt-2 text-accent">Залишилась остання куртка в цьому розмірі</p>}

      <div className="mt-6 flex gap-3">
        <button className="btn btn-primary btn-l flex-1" onClick={onAdd} disabled={soldOut}>
          <Icon name="bag" size={18} /> {soldOut ? "Немає в наявності" : "Додати в кошик"}
        </button>
        <FavoriteButton slug={slug} className="h-[52px] w-[52px] border border-line-strong" />
      </div>
      {soldOut && (
        <p className="body-s mt-3 text-fg-muted">
          Цю вишивку можна замовити під ваш розмір — <a href={`/custom?ref=${slug}`} className="text-accent underline">вишивка на замовлення</a>, від 21 дня.
        </p>
      )}

      <ul className="mt-6 space-y-2 body-s text-fg-muted">
        {!soldOut && <li className="flex items-center gap-2"><Icon name="truck" size={18} /> Відправка завтра · Нова пошта по Україні</li>}
        <li className="flex items-center gap-2"><Icon name="return" size={18} /> Обмін і повернення 14 днів</li>
        <li className="flex items-center gap-2"><Icon name="needle" size={18} /> Вишито вручну, 12–20 годин роботи майстрині</li>
      </ul>

      {guide && (
        <div className="fixed inset-0 z-[60] grid place-items-end sm:place-items-center" role="dialog" aria-modal="true" aria-label="Таблиця розмірів">
          <div className="absolute inset-0 bg-[var(--ws-overlay)]" onClick={() => setGuide(false)} />
          <div ref={guideRef} className="relative w-full rounded-t-m bg-surface p-6 sm:max-w-[560px] sm:rounded-m">
            <div className="mb-4 flex items-center justify-between">
              <p className="h4">Таблиця розмірів</p>
              <button className="grid h-10 w-10 place-items-center" aria-label="Закрити" onClick={() => setGuide(false)}><Icon name="close" size={22} /></button>
            </div>
            <SizeTable />
            <p className="caption mt-4 text-fg-muted">Міряйте по найширшій частині грудей. Між розмірами — беріть більший: денім не тягнеться.</p>
          </div>
        </div>
      )}
    </div>
  );
}
