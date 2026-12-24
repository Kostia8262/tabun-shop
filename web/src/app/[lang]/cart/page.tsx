"use client";

import Link from "next/link";
import { FREE_SHIPPING_FROM, PRODUCTS, SHIP_ESTIMATE, SHIP_ESTIMATE_EN, formatPrice } from "@/lib/catalog";
import { useStore } from "@/lib/store";
import { CartLineRow, FreeShippingBar, UndoRemoved } from "@/components/MiniCart";
import { ProductGrid } from "@/components/ProductCard";
import { Icon } from "@/components/Icon";
import { useLang } from "@/components/LangProvider";

const T = {
  uk: {
    cart: "Кошик", empty: "У кошику поки порожньо", emptyHint: "Оберіть куртку в каталозі — або замовте вишивку за своїм ескізом.",
    toCatalog: "Перейти в каталог", custom: "Вишивка на замовлення", items: "Товари", delivery: "Доставка", free: "безкоштовно",
    tariff: (s: string) => `за тарифом (${s})`, total: "Разом", checkout: "Оформити замовлення", continue: "Продовжити покупки",
    mayLike: "Вам може сподобатись", fresh: "Подивіться нові вишивки",
  },
  en: {
    cart: "Cart", empty: "Your cart is empty", emptyHint: "Pick a jacket from the catalogue, or order embroidery from your own sketch.",
    toCatalog: "Go to the catalogue", custom: "Custom embroidery", items: "Items", delivery: "Delivery", free: "free",
    tariff: (s: string) => `carrier rates (${s})`, total: "Total", checkout: "Checkout", continue: "Continue shopping",
    mayLike: "You might also like", fresh: "See our new embroidery",
  },
};

export default function CartPage() {
  const { cart, subtotal, ready, count, favorites } = useStore();
  const { lang, href } = useLang();
  const t = T[lang];
  const est = (lang === "en" ? SHIP_ESTIMATE_EN : SHIP_ESTIMATE)["np-branch"];
  // Підбірка: спершу з обраного, потім ті ж мотиви, що в кошику; лише те, що є в наявності й не лежить у кошику.
  const inCart = new Set(cart.map((l) => l.slug));
  const motifs = new Set(cart.map((l) => PRODUCTS.find((p) => p.slug === l.slug)?.motif));
  const picks = PRODUCTS.filter((p) => !inCart.has(p.slug) && Object.values(p.stock).some((n) => n > 0))
    .sort((a, b) => Number(favorites.includes(b.slug)) - Number(favorites.includes(a.slug)) || Number(motifs.has(b.motif)) - Number(motifs.has(a.motif)))
    .slice(0, 4);
  return (
    <div className="container-ws pb-[var(--ws-section-y)]">
      <h1 className="h2 py-8">{t.cart}{count ? ` · ${count}` : ""}</h1>
      <div className="mb-4 empty:hidden"><UndoRemoved /></div>
      {!ready ? null : cart.length === 0 ? (
        <div className="flex flex-col items-center rounded-m border border-dashed border-line-strong px-6 py-16 text-center">
          <Icon name="bag" size={40} className="text-line-strong" />
          <p className="h4 mt-4">{t.empty}</p>
          <p className="body-s mt-2 text-fg-muted">{t.emptyHint}</p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link href={href("/catalog")} className="btn btn-primary">{t.toCatalog}</Link>
            <Link href={href("/custom")} className="btn btn-secondary">{t.custom}</Link>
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
            <div className="flex justify-between body-s"><span>{t.items} ({count})</span><span>{formatPrice(subtotal)}</span></div>
            <div className="flex justify-between body-s"><span>{t.delivery}</span><span className="text-fg-muted">{subtotal >= FREE_SHIPPING_FROM ? t.free : t.tariff(est)}</span></div>
            <div className="flex justify-between border-t border-line pt-4"><span className="body-m font-semibold">{t.total}</span><span className="h4">{formatPrice(subtotal)}</span></div>
            <Link href={href("/checkout")} className="btn btn-primary btn-l w-full">{t.checkout}</Link>
            <Link href={href("/catalog")} className="body-s block text-center text-fg-muted underline underline-offset-4">{t.continue}</Link>
          </aside>
        </div>
      )}
      {ready && picks.length > 0 && (
        <section className="mt-16">
          <h2 className="h3 mb-6">{cart.length ? t.mayLike : t.fresh}</h2>
          <ProductGrid products={picks} />
        </section>
      )}
    </div>
  );
}
