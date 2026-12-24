import { PRODUCTS, formatPrice } from "@/lib/catalog";
import { heroRows, mobileName } from "@/lib/hero";
import { requireAdmin } from "@/lib/auth";
import { PageTitle } from "@/components/admin/blocks";
import { HeroBoard, type HeroItem } from "./HeroBoard";

export const metadata = { title: "Слайдер головної" };
export const dynamic = "force-dynamic";

export default async function HeroAdmin() {
  await requireAdmin(); // перевірка в самій сторінці: RSC-запит може оминути layout
  const items: HeroItem[] = heroRows().map((r) => ({
    id: r.id,
    thumb: `/media/hero/${mobileName(r.file)}`,
    w: r.w,
    h: r.h,
    slug: r.product_slug ?? "",
    href: r.href ?? "",
    titleUk: r.title_uk ?? "",
    titleEn: r.title_en ?? "",
    altUk: r.alt_uk,
    altEn: r.alt_en ?? "",
    active: !!r.active,
  }));
  const products = PRODUCTS.map((p) => ({ slug: p.slug, name: p.name, price: formatPrice(p.price) }));
  return (
    <div className="max-w-[960px] space-y-5">
      <PageTitle title="Слайдер головної" />
      <p className="body-s max-w-[720px] text-fg-muted">
        Фото у великому блоці на головній. Слайди гортаються самі по колу в тому порядку, що тут. Поки жоден слайд не ввімкнено,
        на головній — пʼять курток із каталогу, як було.
      </p>
      <HeroBoard items={items} products={products} />
    </div>
  );
}
