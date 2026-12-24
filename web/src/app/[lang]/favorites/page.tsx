"use client";
import Link from "next/link";
import { getProduct } from "@/lib/catalog";
import { useStore } from "@/lib/store";
import { ProductGrid } from "@/components/ProductCard";
import { PageHead } from "@/components/PageHead";
import { EmptyState } from "@/components/EmptyState";
import { useLang } from "@/components/LangProvider";

export default function Favorites() {
  const { favorites, ready } = useStore();
  const { lang, href, t } = useLang();
  const items = favorites.map(getProduct).filter((p): p is NonNullable<typeof p> => !!p);
  return (
    <div className="container-ws pb-[var(--ws-section-y)]">
      <PageHead lang={lang} crumbs={[{ label: t({ uk: "Обране", en: "Favourites" }) }]} title={<>{t({ uk: "Обране", en: "Favourites" })}{items.length ? ` · ${items.length}` : ""}</>} className="mb-8" />
      {!ready ? null : items.length ? (
        <ProductGrid products={items} />
      ) : (
        <EmptyState
          className="rounded-m border border-dashed border-line-strong"
          icon="heart"
          title={t({ uk: "Тут поки порожньо", en: "Nothing here yet" })}
          hint={t({ uk: "Натискайте ♡ на картці куртки — вона зʼявиться тут.", en: "Tap ♡ on a jacket and it will show up here." })}
          actions={<Link href={href("/catalog")} className="btn btn-primary">{t({ uk: "Перейти в каталог", en: "Go to the catalogue" })}</Link>}
        />
      )}
    </div>
  );
}
