"use client";
import Link from "next/link";
import { getProduct } from "@/lib/catalog";
import { useStore } from "@/lib/store";
import { ProductGrid } from "@/components/ProductCard";
import { Icon } from "@/components/Icon";

export default function Favorites() {
  const { favorites, ready } = useStore();
  const items = favorites.map(getProduct).filter((p): p is NonNullable<typeof p> => !!p);
  return (
    <div className="container-ws pb-[var(--ws-section-y)]">
      <h1 className="h2 py-8">Обране{items.length ? ` · ${items.length}` : ""}</h1>
      {!ready ? null : items.length ? (
        <ProductGrid products={items} />
      ) : (
        <div className="flex flex-col items-center rounded-m border border-dashed border-line-strong px-6 py-16 text-center">
          <Icon name="heart" size={36} className="text-line-strong" />
          <p className="h4 mt-4">Тут поки порожньо</p>
          <p className="body-s mt-2 text-fg-muted">Натискайте ♡ на картці куртки — вона зʼявиться тут.</p>
          <Link href="/catalog" className="btn btn-primary mt-6">Перейти в каталог</Link>
        </div>
      )}
    </div>
  );
}
