import Link from "next/link";
import { PRODUCTS, SIZES } from "@/lib/catalog";
import { listVariants } from "@/lib/shop";
import { liveMeta } from "@/lib/productMeta";
import { Kpi, PageTitle } from "@/components/admin/blocks";
import { money } from "@/components/admin/format";
import { StockBoard } from "./StockBoard";
import { waitingAll } from "@/lib/waitlist";
import { requireAdmin } from "@/lib/auth";

export const metadata = { title: "Склад" };

export default async function Stock() {
  await requireAdmin(); // перевірка в самій сторінці: RSC-запит може оминути layout
  const variants = listVariants();
  const bySku = Object.fromEntries(variants.map((v) => [v.sku, v]));
  const meta = liveMeta(); // ціна продажу — з урахуванням акції з «Товарів»
  const waits = waitingAll(); // «Повідомити про надходження»: хто чекає розмір
  const rows = PRODUCTS.map((p) => ({
    slug: p.slug,
    name: p.name,
    price: meta[p.slug]?.price ?? p.price,
    cells: SIZES.map((s) => {
      const v = bySku[`${p.slug}-${s}`];
      const w = waits[`${p.slug}-${s}`] ?? [];
      return { sku: `${p.slug}-${s}`, size: s, onHand: v?.on_hand ?? 0, reserved: v?.reserved ?? 0, unitCost: v?.unit_cost ?? 0,
        waiting: w.map((x) => ({ id: x.id, contact: x.kind === "phone" ? `+${x.contact}` : x.contact, at: x.created_at })) };
    }),
  }));
  const units = variants.reduce((n, v) => n + v.on_hand, 0);
  const reserved = variants.reduce((n, v) => n + v.reserved, 0);
  const costValue = variants.reduce((n, v) => n + v.on_hand * v.unit_cost, 0);
  const retailValue = rows.reduce((n, r) => n + r.cells.reduce((m, c) => m + (c.onHand - c.reserved) * r.price, 0), 0);
  const zero = variants.filter((v) => v.on_hand - v.reserved <= 0).length;
  const waitingTotal = Object.values(waits).reduce((n, w) => n + w.length, 0);

  return (
    <div>
      <PageTitle title="Склад">
        <Link href="/admin/products" className="btn btn-secondary btn-s">Мітки й акційні ціни →</Link>
      </PageTitle>
      <section className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi label="На складі" value={`${units} шт.`} hint={reserved ? `${reserved} у резерві` : "резервів немає"} />
        <Kpi label="Доступно до продажу" value={`${units - reserved} шт.`} hint={waitingTotal ? `${zero} розмірів закінчились · чекають ${waitingTotal}` : `${zero} розмірів закінчились`} />
        <Kpi label="За цінами продажу" value={money(retailValue)} />
        <Kpi label="За собівартістю" value={costValue ? money(costValue) : "—"} hint={costValue ? undefined : "вкажіть ціну одиниці при приході"} />
      </section>
      <StockBoard rows={rows} />
    </div>
  );
}
