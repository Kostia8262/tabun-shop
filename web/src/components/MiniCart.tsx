"use client";

import { useId, useState } from "react";
import Link from "next/link";
import { useDialog } from "@/lib/useDialog";
import { usePresence } from "@/lib/usePresence";
import { COD_FEE, COD_FEE_EN, FREE_SHIPPING_FROM, SHIP_ESTIMATE, SHIP_ESTIMATE_EN, SIZES, formatPrice, getProduct, ptext, type Size } from "@/lib/catalog";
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
      <button className="grid h-9 w-9 place-items-center rounded-s transition-colors enabled:hover:bg-fg/10 disabled:text-disabled-fg" disabled={qty <= 1} aria-label={t({ uk: "Менше", en: "Decrease" })} onClick={() => setQty(slug, size, qty - 1)}>
        <Icon name="minus" size={18} />
      </button>
      <span className="body-s w-6 text-center font-bold" aria-live="polite">{qty}</span>
      <button className="grid h-9 w-9 place-items-center rounded-s transition-colors enabled:hover:bg-fg/10 disabled:text-disabled-fg" disabled={qty >= max} aria-label={t({ uk: "Більше", en: "Increase" })} onClick={() => setQty(slug, size, qty + 1)}>
        <Icon name="plus" size={18} />
      </button>
    </div>
  );
}

export function CartLineRow({ slug, size, qty, compact }: { slug: string; size: Size; qty: number; compact?: boolean }) {
  const { remove, changeSize, favorites, toggleFavorite } = useStore();
  const { lang, href, t } = useLang();
  const p = getProduct(slug);
  if (!p) return null;
  const tx = ptext(p, lang);
  const left = p.stock[size];
  const fav = favorites.includes(slug);
  return (
    <div className="flex gap-4 py-4">
      <Link href={href(`/product/${slug}`)} className={`${compact ? "h-[100px] w-20" : "h-[140px] w-28"} shrink-0 overflow-hidden rounded-s bg-surface-alt transition-opacity hover:opacity-80`}>
        <ProductImage product={p} />
      </Link>
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-start justify-between gap-3">
          <Link href={href(`/product/${slug}`)} className="body-s font-medium hover:underline">{tx.name}</Link>
          <div className="flex shrink-0 items-center gap-3">
            {/* Обране — сердечком біля смітника: зафарбоване, якщо куртка вже в обраному; тап перемикає, з кошика не прибирає */}
            <button className={fav ? "text-accent" : "text-fg-subtle hover:text-fg"} aria-pressed={fav}
              aria-label={fav ? t({ uk: `Прибрати з обраного ${tx.name}`, en: `Remove ${tx.name} from favourites` }) : t({ uk: `Додати в обране ${tx.name}`, en: `Save ${tx.name} to favourites` })}
              onClick={() => toggleFavorite(slug)}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill={fav ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" aria-hidden="true">
                <path d="M12 20s-7-4.4-9.2-9A5 5 0 0 1 12 6a5 5 0 0 1 9.2 5c-2.2 4.6-9.2 9-9.2 9Z" />
              </svg>
            </button>
            <button className="text-fg-subtle hover:text-fg" aria-label={t({ uk: `Видалити ${tx.name}`, en: `Remove ${tx.name}` })} onClick={() => remove(slug, size)}>
              <Icon name="trash" size={18} />
            </button>
          </div>
        </div>
        <p className="caption mt-1 text-fg-subtle">{tx.embroidery}</p>
        <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1">
          <label className="caption flex items-center gap-1 text-fg-muted">
            {t({ uk: "Розмір", en: "Size" })}
            <select value={size} onChange={(e) => changeSize(slug, size, e.target.value as Size)} aria-label={t({ uk: `Розмір ${tx.name}`, en: `Size, ${tx.name}` })}
              className="h-10 cursor-pointer rounded-s border border-line bg-surface px-2 font-bold text-fg transition-colors hover:border-line-strong hover:bg-surface-alt max-lg:text-[16px]">
              {SIZES.map((s) => <option key={s} value={s} disabled={s !== size && p.stock[s] <= 0}>{s}{s !== size && p.stock[s] <= 0 ? t({ uk: " — немає", en: " — sold out" }) : ""}</option>)}
            </select>
          </label>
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
      <button className="link shrink-0 font-bold" onClick={undoRemove}>{t({ uk: "Повернути", en: "Undo" })}</button>
    </div>
  );
}

// Інформер «i» над смужкою: правила оплати доставки. Наведення, фокус або тап (на телефоні); Esc закриває.
function ShippingInfo() {
  const { t, lang } = useLang();
  const [open, setOpen] = useState(false);
  const id = useId();
  const est = lang === "en" ? SHIP_ESTIMATE_EN : SHIP_ESTIMATE;
  const cod = lang === "en" ? COD_FEE_EN : COD_FEE;
  return (
    <span className="relative -my-1 -mr-1 shrink-0" onMouseEnter={() => setOpen(true)} onMouseLeave={() => setOpen(false)}>
      <button
        type="button"
        aria-label={t({ uk: "Скільки коштує доставка", en: "How much delivery costs" })}
        aria-expanded={open}
        aria-describedby={open ? id : undefined}
        onClick={() => setOpen((v) => !v)}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onKeyDown={(e) => { if (e.key === "Escape") setOpen(false); }}
        className="flex size-7 items-center justify-center rounded-full text-fg-muted transition-colors hover:text-fg focus-visible:text-fg"
      >
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
          <circle cx="8" cy="8" r="7" stroke="currentColor" strokeWidth="1.4" />
          <path d="M8 7.2v4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
          <circle cx="8" cy="4.8" r="0.95" fill="currentColor" />
        </svg>
      </button>
      {open && (
        <span id={id} role="tooltip" className="caption absolute bottom-full right-0 z-20 mb-2 block w-[min(18rem,calc(100vw-3rem))] rounded-s bg-primary p-3 text-left text-on-primary shadow-lg">
          <b className="block">{t({ uk: `Від ${formatPrice(FREE_SHIPPING_FROM)} — доставка безкоштовна`, en: `Free delivery from ${formatPrice(FREE_SHIPPING_FROM)}` })}</b>
          <span className="mt-1 block text-on-primary/80">{t({ uk: "Менше — доставку оплачуєте при отриманні за тарифом перевізника:", en: "Below that, you pay the carrier's rate on delivery:" })}</span>
          <span className="mt-1 block">{t({ uk: "Нова пошта, відділення", en: "Nova Poshta, branch" })} {est["np-branch"]}</span>
          <span className="block">{t({ uk: "Нова пошта, курʼєр", en: "Nova Poshta, courier" })} {est["np-courier"]}</span>
          <span className="block">{t({ uk: "Укрпошта", en: "Ukrposhta" })} {est["up-branch"]}</span>
          <span className="mt-1 block text-on-primary/80">{t({ uk: `Точну суму рахує перевізник за вагою. При оплаті при отриманні — ще комісія переказу (Нова пошта ${cod.np}).`, en: `The carrier sets the exact price by weight. Cash on delivery adds a transfer fee (Nova Poshta ${cod.np}).` })}</span>
        </span>
      )}
    </span>
  );
}

// Лише рядок «ще N ₴» і смужка (рішення власника 25.12.2026: підказку «Додайте ще одну куртку» прибрано).
export function FreeShippingBar({ subtotal }: { subtotal: number }) {
  const { t } = useLang();
  const left = FREE_SHIPPING_FROM - subtotal;
  const pct = Math.min(100, (subtotal / FREE_SHIPPING_FROM) * 100);
  return (
    <div className="rounded-s bg-surface-alt p-3">
      <div className="flex items-start justify-between gap-2">
        <p className="caption">{left > 0 ? <>{t({ uk: "До безкоштовної доставки — ще", en: "Free delivery in another" })} <b>{formatPrice(left)}</b></> : <b>{t({ uk: "Доставка безкоштовна", en: "Delivery is free" })}</b>}</p>
        <ShippingInfo />
      </div>
      <div className="mt-2 h-1 rounded-full bg-line">
        <div className="h-1 origin-left rounded-full bg-success transition-transform duration-[400ms] ease-[var(--ease-out)]" style={{ width: "100%", transform: `scaleX(${pct / 100})` }} />
      </div>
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
              {cart.length > 0 && <FreeShippingBar subtotal={subtotal} />}
              <div className="flex items-center justify-between">
                <span className="body-m">{t({ uk: "Разом", en: "Total" })}</span>
                <span className="body-l font-bold">{formatPrice(subtotal + giftsTotal)}</span>
              </div>
              <Link href={href("/checkout")} onClick={() => setCartOpen(false)} className="btn btn-primary btn-l w-full">{t({ uk: "Оформити замовлення", en: "Checkout" })}</Link>
              <button type="button" onClick={() => setCartOpen(false)} className="btn btn-secondary btn-l w-full">{t({ uk: "Продовжити покупки", en: "Continue shopping" })}</button>
              <TrustList lang={lang} variant="compact" />
            </div>
          </>
        )}
      </aside>
    </div>
  );
}
