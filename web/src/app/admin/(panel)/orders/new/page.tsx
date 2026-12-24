import Link from "next/link";
import { PRODUCTS } from "@/lib/catalog";
import { availability } from "@/lib/shop";
import { liveMeta } from "@/lib/productMeta";
import { Icon } from "@/components/Icon";
import { NewOrderForm } from "./NewOrderForm";
import { requireAdmin } from "@/lib/auth";

export const metadata = { title: "Нове замовлення" };

export default async function NewOrder({ searchParams }: { searchParams: Promise<{ channel?: string }> }) {
  await requireAdmin(); // перевірка в самій сторінці: RSC-запит може оминути layout
  const meta = liveMeta(); // ціна з урахуванням акції з адмінки «Товари»
  const products = PRODUCTS.map((p) => ({ slug: p.slug, name: p.name, price: meta[p.slug]?.price ?? p.price }));
  return (
    <div className="max-w-[760px]">
      <Link href="/admin/orders" className="caption inline-flex items-center gap-1 text-fg-subtle"><Icon name="chevronLeft" size={14} /> Замовлення</Link>
      <h1 className="h3 mb-2 mt-2">Нове замовлення</h1>
      <p className="body-s mb-6 text-fg-muted">Продаж з Etsy, Instagram, телефону чи наживо. Залишок спишеться зі спільного складу — сайт одразу покаже нову кількість.</p>
      <NewOrderForm products={products} stock={availability()} defaultChannel={(await searchParams).channel ?? "instagram"} />
    </div>
  );
}
