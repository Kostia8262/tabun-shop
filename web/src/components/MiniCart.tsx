"use client";

import Link from "next/link";
import { useDialog } from "@/lib/useDialog";
import { usePresence } from "@/lib/usePresence";
import { FREE_SHIPPING_FROM, PRODUCTS, SIZES, formatPrice, getProduct, ptext, totalStock, type Size } from "@/lib/catalog";
import { useLang } from "./LangProvider";
import { useStore } from "@/lib/store";
import { Icon } from "./Icon";
import { ProductImage } from "./ProductCard";
import { EmptyState } from "./EmptyState";
import { TrustList } from "./TrustList";
import { GiftLineRow } from "./GiftCard";

export function QtyControl({ slug, size, qty }: { slug: string; size: Size; qty: number }) {
  const { setQty } = useStore();
  const { t } = useLang();
  const p = getProduct(slug);
  const max = Math.min(5, p?.stock[size] ?? 1);
  return (
    <div className="inline-flex h-9 items-center rounded-s border border-line">
      <button className="grid h-9 w-9 place-items-center disabled:text-disabled-fg" disabled={qty <= 1} aria-label={t({ uk: "Менше", en: "Decrease" })} onClick={() => setQty(slug, size, qty - 1)}>
        <Icon name="minus" size={18} />
      </button>
      <span className="body-s w-6 text-center font-bold" aria-live="polite">{qty}</span>
      <button className="grid h-9 w-9 place-items-center disabled:text-disabled-fg" disabled={qty >= max} aria-label={t({ uk: "Більше", en: "Increase" })} onClick={() => setQty(slug, size, qty + 1)}>
        <Icon name="plus" size={18} />
      </button>
    </div>
  );
}

export function CartLineRow({ slug, size, qty, compact }: { slug: string; size: Size; qty: number; compact?: boolean }) {
  const { remove, changeSize, moveToFavorites } = useStore();
  const { lang, href, t } = useLang();
  const p = getProduct(slug);
  if (!p) return null;
  const tx = ptext(p, lang);
  const left = p.stock[size];
  return (
    <div className="flex gap-4 py-4">
      <Link href={href(`/product/${slug}`)} className={`${compact ? "h-[100px] w-20" : "h-[140px] w-28"} shrink-0 overflow-hidden rounded-s bg-surface-alt`}>
        <ProductImage product={p} />
      </Link>
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-start justify-between gap-3">
          <Link href={href(`/product/${slug}`)} className="body-s font-medium hover:underline">{tx.name}</Link>
          <button className="text-fg-subtle hover:text-fg" aria-label={t({ uk: `Видалити ${tx.name}`, en: `Remove ${tx.name}` })} onClick={() => remove(slug, size)}>
            <Icon name="trash" size={18} />
          </button>
        </div>
        <p className="caption mt-1 text-fg-subtle">{tx.embroidery}</p>
        <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1">
          <label className="caption flex items-center gap-1 text-fg-muted">
            {t({ uk: "Розмір", en: "Size" })}
            <select value={size} onChange={(e) => changeSize(slug, size, e.target.value as Size)} aria-label={t({ uk: `Розмір ${tx.name}`, en: `Size, ${tx.name}` })}
              className="h-8 rounded-xs border border-line bg-surface px-1.5 font-bold text-fg">
              {SIZES.map((s) => <option key={s} value={s} disabled={s !== size && p.stock[s] <= 0}>{s}{s !== size && p.stock[s] <= 0 ? t({ uk: " — немає", en: " — sold out" }) : ""}</option>)}
            </select>
          </label>
          <button className="caption text-fg-muted underline underline-offset-2 hover:text-fg" onClick={() => moveToFavorites(slug, size)}>{t({ uk: "В обране", en: "Save to favourites" })}</button>
          {left > 0 && left <= 2 && <span className="caption text-accent">{t({ uk: `Залишилось ${left} шт.`, en: `Only ${left} left` })}</span>}
        </div>
        <div className="mt-auto flex items-center justify-between pt-3">
          <QtyControl slug={slug} size={size} qty={qty} />
          <span className="body-s font-bold">{formatPrice(p.price * qty)}</span>
        </div>
      </div>
    </div>
  );
}

// «Видалено · Повернути» — щоб випадковий тап по смітнику нічого не коштував.
export function UndoRemoved() {
  const { removed, undoRemove } = useStore();
  const { lang, t } = useLang();
  const p = removed && getProduct(removed.slug);
  if (!p) return null;
  return (
    <div className="anim-notify flex items-center justify-between gap-3 rounded-s bg-surface-alt px-4 py-3 body-s" role="status">
      <span className="min-w-0 truncate">{t({ uk: "Видалено", en: "Removed" })}: {ptext(p, lang).name}, {removed.size}</span>
      <button className="shrink-0 font-bold text-primary underline underline-offset-2" onClick={undoRemove}>{t({ uk: "Повернути", en: "Undo" })}</button>
    </div>
  );
}

// Найдешевша куртка в наявності: підказку «ще одна куртка — і доставка безкоштовна» показуємо, лише коли це правда.
const CHEAPEST = Math.min(...PRODUCTS.filter((p) => totalStock(p) > 0).map((p) => p.price));

export function FreeShippingBar({ subtotal, onNavigate }: { subtotal: number; onNavigate?: () => void }) {
  const { t, href } = useLang();
  const left = FREE_SHIPPING_FROM - subtotal;
  const pct = Math.min(100, (subtotal / FREE_SHIPPING_FROM) * 100);
  return (
    <div className="rounded-s bg-surface-alt p-3">
      <p className="caption">{left > 0 ? <>{t({ uk: "До безкоштовної доставки — ще", en: "Free delivery in another" })} <b>{formatPrice(left)}</b></> : <b>{t({ uk: "Доставка безкоштовна", en: "Delivery is free" })}</b>}</p>
      <div className="mt-2 h-1 rounded-full bg-line">
        <div className="h-1 origin-left rounded-full bg-success transition-transform duration-[400ms] ease-[var(--ease-out)]" style={{ width: "100%", transform: `scaleX(${pct / 100})` }} />
      </div>
      {left > 0 && left <= CHEAPEST && (
        <p className="caption mt-2 text-fg-muted">
          {t({ uk: "Додайте ще одну куртку — і доставка безкоштовна.", en: "Add one more jacket and delivery is free." })}{" "}
          <Link href={href("/catalog")} onClick={onNavigate} className="font-bold text-fg underline underline-offset-2">{t({ uk: "До каталогу", en: "Browse jackets" })}</Link>
        </p>
      )}
    </div>
  );
}

export function MiniCart() {
  const { cartOpen, setCartOpen, cart, subtotal, lastAdded, gifts, giftsTotal, count } = useStore();
  const ref = useDialog<HTMLElement>(cartOpen, () => setCartOpen(false));
  const { lang, href, t } = useLang();
  const { mounted, state } = usePresence(cartOpen, 260);

  if (!mounted) return null;
  const added = lastAdded && getProduct(lastAdded.slug);

  return (
    <div className={`fixed inset-0 z-(--z-drawer) ${state === "closing" ? "pointer-events-none" : ""}`} role="dialog" aria-modal="true" aria-label={t({ uk: "Кошик", en: "Bag" })}>
      <div data-state={state} className="anim-overlay absolute inset-0 bg-[var(--ws-overlay)]" onClick={() => setCartOpen(false)} />
      <aside ref={ref} tabIndex={-1} data-state={state} className="anim-drawer-right absolute inset-y-0 right-0 flex w-full flex-col bg-surface shadow-(--ws-shadow-drawer) outline-none sm:w-[440px]">
        <div className="flex h-16 items-center justify-between border-b border-line px-5">
          <h2 className="h5">{t({ uk: "Кошик", en: "Your bag" })}{count ? ` · ${count}` : ""}</h2>
          <button className="icon-btn -mr-2" aria-label={t({ uk: "Закрити кошик", en: "Close bag" })} onClick={() => setCartOpen(false)}>
            <Icon name="close" size={22} />
          </button>
        </div>
        {added && (
          <div key={`${lastAdded.slug}-${lastAdded.size}`} className="anim-notify flex items-center gap-2 bg-primary-soft px-5 py-3 body-s" style={{ animationDelay: "120ms" }}>
            <Icon name="check" size={18} className="text-success" />
            {lang === "en" ? `Added: ${ptext(added, "en").name}, size ${lastAdded.size}` : `Додано: «${added.name.replace(/^.*«|».*$/g, "")}», розмір ${lastAdded.size}`}
          </div>
        )}
        {cart.length === 0 && gifts.length === 0 ? (
          <EmptyState
            className="flex-1 justify-center"
            icon="bag"
            title={t({ uk: "Кошик порожній", en: "Your bag is empty" })}
            hint={t({ uk: "Подивіться нові вишивки — коні, вовки, птахи й гори.", en: "Have a look at the new designs — horses, wolves, birds and mountains." })}
            actions={<Link href={href("/catalog")} onClick={() => setCartOpen(false)} className="btn btn-primary">{t({ uk: "Перейти в каталог", en: "Go to the shop" })}</Link>}
          />
        ) : (
          <>
            <div className="flex-1 divide-y divide-line overflow-y-auto px-5">
              <div className="pt-3 empty:hidden"><UndoRemoved /></div>
              {cart.map((l) => (
                <CartLineRow key={l.slug + l.size} {...l} compact />
              ))}
              {gifts.map((g) => <GiftLineRow key={g.id} line={g} compact />)}
            </div>
            <div className="space-y-4 border-t border-line p-5">
              {cart.length > 0 && <FreeShippingBar subtotal={subtotal} onNavigate={() => setCartOpen(false)} />}
              <div className="flex items-center justify-between">
                <span className="body-m">{t({ uk: "Разом", en: "Total" })}</span>
                <span className="h5">{formatPrice(subtotal + giftsTotal)}</span>
              </div>
              <Link href={href("/checkout")} onClick={() => setCartOpen(false)} className="btn btn-primary btn-l w-full">{t({ uk: "Оформити замовлення", en: "Checkout" })}</Link>
              <TrustList lang={lang} variant="compact" />
              <div className="flex justify-between">
                <Link href={href("/cart")} onClick={() => setCartOpen(false)} className="link-arrow">{t({ uk: "Перейти в кошик", en: "View bag" })}</Link>
                <button onClick={() => setCartOpen(false)} className="body-s text-fg-muted underline underline-offset-4">{t({ uk: "Продовжити покупки", en: "Continue shopping" })}</button>
              </div>
            </div>
          </>
        )}
      </aside>
    </div>
  );
}
