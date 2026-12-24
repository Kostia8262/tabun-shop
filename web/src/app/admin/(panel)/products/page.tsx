import { PRODUCTS, SIZES } from "@/lib/catalog";
import { availability } from "@/lib/shop";
import { badgeSettings, metaRows, soldBySlug } from "@/lib/productMeta";
import { ymd } from "@/lib/db";
import { Card, PageTitle } from "@/components/admin/blocks";
import { requireAdmin } from "@/lib/auth";
import { BadgeSettingsForm, ProductsBoard, type Item } from "./ProductsBoard";

export const metadata = { title: "Товари" };

export default async function Products() {
  await requireAdmin(); // перевірка в самій сторінці: RSC-запит може оминути layout
  const st = badgeSettings(), rows = metaRows(), sold = soldBySlug(st.hitDays), stock = availability(), today = ymd();
  const items: Item[] = PRODUCTS.map((p) => {
    const r = rows[p.slug];
    return {
      // Товар з живими залишками — для превʼю плашок (немає / остання).
      product: { ...p, stock: Object.fromEntries(SIZES.map((s) => [s, Math.max(0, stock[`${p.slug}-${s}`] ?? 0)])) as typeof p.stock },
      newMode: r?.new_mode ?? "auto",
      addedAt: r?.added_at ?? today,
      salePrice: r?.sale_price ?? null,
      labelUk: r?.label_uk ?? "",
      labelEn: r?.label_en ?? "",
      sold: sold[p.slug] ?? 0,
    };
  });
  return (
    <div className="space-y-5">
      <PageTitle title="Товари" />
      <p className="body-s max-w-[720px] text-fg-muted">
        Мітки на картках товарів і акційні ціни. «Немає в наявності» й «Остання» ставить склад, «Новинку» й «Хіт» — правила нижче,
        але кожну модель можна перевести вручну. Назви, фото й базові ціни — у коді каталогу.
      </p>
      <Card title="Правила міток">
        <BadgeSettingsForm st={st} />
      </Card>
      <ProductsBoard items={items} st={st} today={today} />
    </div>
  );
}
