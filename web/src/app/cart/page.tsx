"use client";

import Link from "next/link";
import { FREE_SHIPPING_FROM, PRODUCTS, SHIP_ESTIMATE, formatPrice } from "@/lib/catalog";
import { useStore } from "@/lib/store";
import { CartLineRow, FreeShippingBar, UndoRemoved } from "@/components/MiniCart";
import { ProductGrid } from "@/components/ProductCard";
import { Icon } from "@/components/Icon";

export default function CartPage() {
  const { cart, subtotal, ready, count, favorites } = useStore();
  // Підбірка: спершу з обраного, потім ті ж мотиви, що в кошику; лише те, що є в наявності й не лежить у кошику.
  const inCart = new Set(cart.map((l) => l.slug));
  const motifs = new Set(cart.map((l) => PRODUCTS.find((p) => p.slug === l.slug)?.motif));
  const picks = PRODUCTS.filter((p) => !inCart.has(p.slug) && Object.values(p.stock).some((n) => n > 0))
    .sort((a, b) => Number(favorites.includes(b.slug)) - Number(favorites.includes(a.slug)) || Number(motifs.has(b.motif)) - Number(motifs.has(a.motif)))
    .slice(0, 4);
  return (
    <div className="container-ws pb-[var(--ws-section-y)]">
      <h1 className="h2 py-8">Кошик{count ? ` · ${count}` : ""}</h1>
      <div className="mb-4 empty:hidden"><UndoRemoved /></div>
      {!ready ? null : cart.length === 0 ? (
        <div className="flex flex-col items-center rounded-m border border-dashed border-line-strong px-6 py-16 text-center">
          <Icon name="bag" size={40} className="text-line-strong" />
          <p className="h4 mt-4">У кошику поки порожньо</p>
          <p className="body-s mt-2 text-fg-muted">Оберіть куртку в каталозі — або замовте вишивку за своїм ескізом.</p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link href="/catalog" className="btn btn-primary">Перейти в каталог</Link>
            <Link href="/custom" className="btn btn-secondary">Вишивка на замовлення</Link>
          </div>
        </div>
      ) : (
        <div className="grid gap-10 lg:grid-cols-[1fr_380px]">
          <div className="divide-y divide-line border-y border-line">
            {cart.map((l) => (
              <CartLineRow key={l.slug + l.size} {...l} />
            ))}
          </div>
          <aside className="h-fit space-y-4 rounded-m border border-line bg-surface p-6 lg:sticky lg:top-[140px]">
            <FreeShippingBar subtotal={subtotal} />
            <div className="flex justify-between body-s"><span>Товари ({count})</span><span>{formatPrice(subtotal)}</span></div>
            <div className="flex justify-between body-s"><span>Доставка</span><span className="text-fg-muted">{subtotal >= FREE_SHIPPING_FROM ? "безкоштовно" : `за тарифом (${SHIP_ESTIMATE["np-branch"]})`}</span></div>
            <div className="flex justify-between border-t border-line pt-4"><span className="body-m font-semibold">Разом</span><span className="h4">{formatPrice(subtotal)}</span></div>
            <Link href="/checkout" className="btn btn-primary btn-l w-full">Оформити замовлення</Link>
            <Link href="/catalog" className="body-s block text-center text-fg-muted underline underline-offset-4">Продовжити покупки</Link>
          </aside>
        </div>
      )}
      {ready && picks.length > 0 && (
        <section className="mt-16">
          <h2 className="h3 mb-6">{cart.length ? "Вам може сподобатись" : "Подивіться нові вишивки"}</h2>
          <ProductGrid products={picks} />
        </section>
      )}
    </div>
  );
}
