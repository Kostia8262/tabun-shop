"use client";
import Link from "next/link";
import { getProduct } from "@/lib/catalog";
import { useStore } from "@/lib/store";
import { ProductGrid } from "@/components/ProductCard";
import { Icon } from "@/components/Icon";
import { useLang } from "@/components/LangProvider";

export default function Favorites() {
  const { favorites, ready } = useStore();
  const { href, t } = useLang();
  const items = favorites.map(getProduct).filter((p): p is NonNullable<typeof p> => !!p);
  return (
    <div className="container-ws pb-[var(--ws-section-y)]">
      <h1 className="h2 py-8">{t({ uk: "Обране", en: "Favourites" })}{items.length ? ` · ${items.length}` : ""}</h1>
      {!ready ? null : items.length ? (
        <ProductGrid products={items} />
      ) : (
        <div className="flex flex-col items-center rounded-m border border-dashed border-line-strong px-6 py-16 text-center">
          <Icon name="heart" size={36} className="text-line-strong" />
          <p className="h4 mt-4">{t({ uk: "Тут поки порожньо", en: "Nothing here yet" })}</p>
          <p className="body-s mt-2 text-fg-muted">{t({ uk: "Натискайте ♡ на картці куртки — вона зʼявиться тут.", en: "Tap ♡ on a jacket and it will show up here." })}</p>
          <Link href={href("/catalog")} className="btn btn-primary mt-6">{t({ uk: "Перейти в каталог", en: "Go to the catalogue" })}</Link>
        </div>
      )}
    </div>
  );
}
