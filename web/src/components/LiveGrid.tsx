"use client";

import { PRODUCTS, getProduct, type Product } from "@/lib/catalog";
import { useStore } from "@/lib/store";
import { ProductGrid } from "./ProductCard";

// Сітки товарів для серверних (статичних) сторінок. Серверна сторінка, передавши ProductGrid масив товарів,
// віддає браузеру копії — живі ціни, залишки й мітки з /api/stock (applyLiveStock / applyLiveMeta) їх не досягають.
// Тут товари беруться з PRODUCTS уже в браузері, тому картки слідують за складом і адмінкою.

/** Задані моделі за slug (наприклад, «Схожі» на сторінці товару). */
export function LiveProductGrid({ slugs, cols }: { slugs: string[]; cols?: 3 | 4 }) {
  useStore(); // перемальовуємось, коли підтягнулись живі дані
  const items = slugs.map((s) => getProduct(s)).filter((p): p is Product => !!p);
  return <ProductGrid products={items} cols={cols} />;
}

/**
 * Блок «Новинки» на головній: моделі з міткою «Новинка» (авто за датою появи або вручну в адмінці), свіжіші першими.
 * Якщо новинок зараз немає — найсвіжіші за датою появи, щоб блок не був порожнім.
 */
export function FreshGrid({ limit = 4 }: { limit?: number }) {
  useStore();
  const byDate = [...PRODUCTS].sort((a, b) => (b.addedAt ?? "").localeCompare(a.addedAt ?? ""));
  const fresh = byDate.filter((p) => p.isNew);
  return <ProductGrid products={(fresh.length ? fresh : byDate).slice(0, limit)} />;
}
