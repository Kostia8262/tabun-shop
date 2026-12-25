"use client";

import Link from "next/link";
import { FREE_SHIPPING_FROM, PRODUCTS, SHIP_ESTIMATE, SHIP_ESTIMATE_EN, formatPrice } from "@/lib/catalog";
import { useStore } from "@/lib/store";
import { CartLineRow, FreeShippingBar, UndoRemoved } from "@/components/MiniCart";
import { GiftLineRow } from "@/components/GiftCard";
import { ProductGrid } from "@/components/ProductCard";
import { PageHead } from "@/components/PageHead";
import { EmptyState } from "@/components/EmptyState";
import { TrustList } from "@/components/TrustList";
import { SectionHeader } from "@/components/SectionHeader";
import { useLang } from "@/components/LangProvider";

const T = {
  uk: {
    cart: "Кошик", empty: "У кошику поки порожньо", emptyHint: "Оберіть куртку в каталозі — або замовте вишивку за своїм ескізом.",
    toCatalog: "Перейти в каталог", custom: "Вишивка на замовлення", items: "Товари", delivery: "Доставка", free: "безкоштовно",
    tariff: (s: string) => `Нова пошта — за тарифом перевізника (${s}), оплачуєте при отриманні`, total: "Разом", checkout: "Оформити замовлення", continue: "Продовжити покупки",
    mayLike: "Вам може сподобатись", fresh: "Подивіться нові вишивки",
  },
  en: {
    cart: "Bag", empty: "Your bag is empty", emptyHint: "Pick a jacket from the catalogue, or order embroidery from your own sketch.",
    toCatalog: "Go to the catalogue", custom: "Custom embroidery", items: "Items", delivery: "Delivery", free: "free",
    tariff: (s: string) => `Nova Poshta — carrier’s rate (${s}), paid on collection`, total: "Total", checkout: "Checkout", continue: "Continue shopping",
    mayLike: "You might also like", fresh: "See our new embroidery",
  },
};

export default function CartPage() {
  const { cart, subtotal, ready, count, favorites, gifts, giftsTotal } = useStore();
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
      <PageHead lang={lang} crumbs={[{ label: t.cart }]} title={<>{t.cart}{count ? ` · ${count}` : ""}</>} className="mb-8" />
      <div className="mb-4 empty:hidden"><UndoRemoved /></div>
      {!ready ? null : cart.length === 0 && gifts.length === 0 ? (
        <EmptyState
          className="rounded-m border border-dashed border-line-strong"
          icon="bag"
          title={t.empty}
          hint={t.emptyHint}
          actions={<>
            <Link href={href("/catalog")} className="btn btn-primary">{t.toCatalog}</Link>
            <Link href={href("/custom")} className="btn btn-secondary">{t.custom}</Link>
          </>}
        />
      ) : (
        <div className="grid gap-10 lg:grid-cols-[1fr_380px]">
          <div className="divide-y divide-line border-y border-line">
            {cart.map((l) => (
              <CartLineRow key={l.slug + l.size} {...l} />
            ))}
            {gifts.map((g) => <GiftLineRow key={g.id} line={g} />)}
          </div>
          <aside className="h-fit space-y-4 rounded-m border border-line bg-surface p-6 lg:sticky lg:top-(--ws-sticky-top)">
            {cart.length > 0 && <FreeShippingBar subtotal={subtotal} />}
            <div className="flex justify-between body-s"><span>{t.items} ({count})</span><span>{formatPrice(subtotal + giftsTotal)}</span></div>
            {cart.length > 0 && <div className="flex justify-between gap-4 body-s"><span>{t.delivery}</span><span className="text-right text-fg-muted">{subtotal >= FREE_SHIPPING_FROM ? t.free : t.tariff(est)}</span></div>}
            <div className="flex justify-between border-t border-line pt-4"><span className="body-m font-bold">{t.total}</span><span className="h4">{formatPrice(subtotal + giftsTotal)}</span></div>
            <Link href={href("/checkout")} className="btn btn-primary btn-l w-full">{t.checkout}</Link>
            <Link href={href("/catalog")} className="body-s block text-center text-fg-muted underline underline-offset-4">{t.continue}</Link>
            <TrustList lang={lang} variant="compact" className="border-t border-line pt-4" />
          </aside>
        </div>
      )}
      {ready && picks.length > 0 && (
        <section className="mt-16">
          <SectionHeader lang={lang} title={cart.length ? t.mayLike : t.fresh} href="/catalog" className="mb-8" />
          <ProductGrid products={picks} />
        </section>
      )}
    </div>
  );
}
