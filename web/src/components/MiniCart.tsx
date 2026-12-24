"use client";

import Link from "next/link";
import { useDialog } from "@/lib/useDialog";
import { FREE_SHIPPING_FROM, SIZES, formatPrice, getProduct, type Size } from "@/lib/catalog";
import { useStore } from "@/lib/store";
import { Icon } from "./Icon";
import { ProductImage } from "./ProductCard";

export function QtyControl({ slug, size, qty }: { slug: string; size: Size; qty: number }) {
  const { setQty } = useStore();
  const p = getProduct(slug);
  const max = Math.min(5, p?.stock[size] ?? 1);
  return (
    <div className="inline-flex h-9 items-center rounded-s border border-line">
      <button className="grid h-9 w-9 place-items-center disabled:text-disabled-fg" disabled={qty <= 1} aria-label="Менше" onClick={() => setQty(slug, size, qty - 1)}>
        <Icon name="minus" size={16} />
      </button>
      <span className="body-s w-6 text-center font-semibold" aria-live="polite">{qty}</span>
      <button className="grid h-9 w-9 place-items-center disabled:text-disabled-fg" disabled={qty >= max} aria-label="Більше" onClick={() => setQty(slug, size, qty + 1)}>
        <Icon name="plus" size={16} />
      </button>
    </div>
  );
}

export function CartLineRow({ slug, size, qty, compact }: { slug: string; size: Size; qty: number; compact?: boolean }) {
  const { remove, changeSize, moveToFavorites } = useStore();
  const p = getProduct(slug);
  if (!p) return null;
  const left = p.stock[size];
  return (
    <div className="flex gap-4 py-4">
      <Link href={`/product/${slug}`} className={`${compact ? "h-[100px] w-20" : "h-[140px] w-28"} shrink-0 overflow-hidden rounded-s bg-surface-alt`}>
        <ProductImage product={p} />
      </Link>
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-start justify-between gap-3">
          <Link href={`/product/${slug}`} className="body-s font-medium hover:underline">{p.name}</Link>
          <button className="text-fg-subtle hover:text-fg" aria-label={`Видалити ${p.name}`} onClick={() => remove(slug, size)}>
            <Icon name="trash" size={18} />
          </button>
        </div>
        <p className="caption mt-1 text-fg-subtle">{p.embroidery}</p>
        <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1">
          <label className="caption flex items-center gap-1 text-fg-muted">
            Розмір
            <select value={size} onChange={(e) => changeSize(slug, size, e.target.value as Size)} aria-label={`Розмір ${p.name}`}
              className="h-8 rounded-xs border border-line bg-surface px-1.5 font-semibold text-fg">
              {SIZES.map((s) => <option key={s} value={s} disabled={s !== size && p.stock[s] <= 0}>{s}{s !== size && p.stock[s] <= 0 ? " — немає" : ""}</option>)}
            </select>
          </label>
          <button className="caption text-fg-muted underline underline-offset-2 hover:text-fg" onClick={() => moveToFavorites(slug, size)}>В обране</button>
          {left > 0 && left <= 2 && <span className="caption text-accent">Залишилось {left} шт.</span>}
        </div>
        <div className="mt-auto flex items-center justify-between pt-3">
          <QtyControl slug={slug} size={size} qty={qty} />
          <span className="body-s font-semibold">{formatPrice(p.price * qty)}</span>
        </div>
      </div>
    </div>
  );
}

// «Видалено · Повернути» — щоб випадковий тап по смітнику нічого не коштував.
export function UndoRemoved() {
  const { removed, undoRemove } = useStore();
  const p = removed && getProduct(removed.slug);
  if (!p) return null;
  return (
    <div className="flex items-center justify-between gap-3 rounded-s bg-surface-alt px-4 py-3 body-s" role="status">
      <span className="min-w-0 truncate">Видалено: {p.name}, {removed.size}</span>
      <button className="shrink-0 font-semibold text-primary underline underline-offset-2" onClick={undoRemove}>Повернути</button>
    </div>
  );
}

export function FreeShippingBar({ subtotal }: { subtotal: number }) {
  const left = FREE_SHIPPING_FROM - subtotal;
  const pct = Math.min(100, (subtotal / FREE_SHIPPING_FROM) * 100);
  return (
    <div className="rounded-s bg-surface-alt p-3">
      <p className="caption">{left > 0 ? <>До безкоштовної доставки — ще <b>{formatPrice(left)}</b></> : <b>Доставка безкоштовна</b>}</p>
      <div className="mt-2 h-1 rounded-full bg-line">
        <div className="h-1 rounded-full bg-success" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

export function MiniCart() {
  const { cartOpen, setCartOpen, cart, subtotal, lastAdded } = useStore();
  const ref = useDialog<HTMLElement>(cartOpen, () => setCartOpen(false));

  if (!cartOpen) return null;
  const added = lastAdded && getProduct(lastAdded.slug);

  return (
    <div className="fixed inset-0 z-[60]" role="dialog" aria-modal="true" aria-label="Кошик">
      <div className="absolute inset-0 bg-[var(--ws-overlay)]" onClick={() => setCartOpen(false)} />
      <aside ref={ref} tabIndex={-1} className="absolute inset-y-0 right-0 flex w-full flex-col bg-surface outline-none sm:w-[440px]">
        <div className="flex h-16 items-center justify-between border-b border-line px-5">
          <h2 className="h5">Кошик{cart.length ? ` · ${cart.reduce((n, l) => n + l.qty, 0)}` : ""}</h2>
          <button className="grid h-10 w-10 place-items-center" aria-label="Закрити кошик" onClick={() => setCartOpen(false)}>
            <Icon name="close" size={22} />
          </button>
        </div>
        {added && (
          <div className="flex items-center gap-2 bg-primary-soft px-5 py-3 body-s">
            <Icon name="check" size={18} className="text-success" />
            Додано: «{added.name.replace(/^.*«|».*$/g, "")}», розмір {lastAdded.size}
          </div>
        )}
        {cart.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 px-8 text-center">
            <Icon name="bag" size={40} className="text-line-strong" />
            <p className="h5">Кошик порожній</p>
            <p className="body-s text-fg-muted">Подивіться нові вишивки — коні, вовки, птахи й гори.</p>
            <Link href="/catalog" onClick={() => setCartOpen(false)} className="btn btn-primary">Перейти в каталог</Link>
          </div>
        ) : (
          <>
            <div className="flex-1 divide-y divide-line overflow-y-auto px-5">
              <div className="pt-3 empty:hidden"><UndoRemoved /></div>
              {cart.map((l) => (
                <CartLineRow key={l.slug + l.size} {...l} compact />
              ))}
            </div>
            <div className="space-y-4 border-t border-line p-5">
              <FreeShippingBar subtotal={subtotal} />
              <div className="flex items-center justify-between">
                <span className="body-m">Разом</span>
                <span className="h5">{formatPrice(subtotal)}</span>
              </div>
              <Link href="/checkout" onClick={() => setCartOpen(false)} className="btn btn-primary btn-l w-full">Оформити замовлення</Link>
              <div className="flex justify-between">
                <Link href="/cart" onClick={() => setCartOpen(false)} className="link-arrow">Перейти в кошик</Link>
                <button onClick={() => setCartOpen(false)} className="body-s text-fg-muted underline underline-offset-4">Продовжити покупки</button>
              </div>
            </div>
          </>
        )}
      </aside>
    </div>
  );
}
