import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { DENIMS, MODELS, MOTIFS, PRODUCTS, getProduct, totalStock } from "@/lib/catalog";
import { BuyBox, SizeTable } from "@/components/BuyBox";
import { ProductGallery } from "@/components/ProductGallery";
import { ProductGrid } from "@/components/ProductCard";
import { Benefits } from "@/components/Footer";
import { Icon } from "@/components/Icon";

export function generateStaticParams() {
  return PRODUCTS.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const p = getProduct((await params).slug);
  return p ? { title: p.name, description: p.description } : {};
}

function Acc({ title, children, open }: { title: string; children: React.ReactNode; open?: boolean }) {
  return (
    <details open={open} className="group border-b border-line py-4">
      <summary className="label-m flex cursor-pointer list-none items-center justify-between">
        {title}
        <span className="group-open:rotate-45 transition"><Icon name="plus" size={16} /></span>
      </summary>
      <div className="body-s mt-3 text-fg-muted">{children}</div>
    </details>
  );
}

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const p = getProduct((await params).slug);
  if (!p) notFound();
  const others = PRODUCTS.filter((x) => x.slug !== p.slug && totalStock(x) > 0);
  const similar = [...others.filter((x) => x.motif === p.motif), ...others.filter((x) => x.motif !== p.motif && x.model === p.model)].slice(0, 4);

  return (
    <>
      <div className="container-ws pb-[var(--ws-section-y)]">
        <nav aria-label="Хлібні крихти" className="caption flex flex-wrap items-center gap-2 py-5 text-fg-subtle">
          <Link href="/" className="hover:text-fg">Головна</Link> <Icon name="chevronRight" size={12} />
          <Link href="/catalog" className="hover:text-fg">Куртки</Link> <Icon name="chevronRight" size={12} />
          <Link href={`/catalog?motif=${p.motif}`} className="hover:text-fg">{MOTIFS[p.motif]}</Link>
        </nav>
        <div className="grid gap-8 lg:grid-cols-[1fr_400px] lg:gap-12">
          <ProductGallery slug={p.slug} />
          <div className="lg:sticky lg:top-[140px] lg:self-start">
            <BuyBox slug={p.slug} />
            <div className="mt-8 border-t border-line">
              <Acc title="Опис" open>{p.description}</Acc>
              <Acc title="Склад і посадка">
                100% бавовна, денім 12 oz, колір — {DENIMS[p.denim].label.toLowerCase()}. Модель «{MODELS[p.model]}»{p.insulated ? ", утеплена хутром шерпа" : ""}. Посадка вільна, ростовка 165–185 см.
                <div className="mt-4"><SizeTable /></div>
              </Acc>
              <Acc title="Догляд">Прати навиворіт при 30 °C, без віджиму. Не відбілювати. Прасувати з виворіту, вишивку — через тканину.</Acc>
              <Acc title="Доставка та оплата">Нова пошта по Україні, відправка за 1–2 дні. Безкоштовно від 8 000 ₴. Оплата карткою онлайн або при отриманні з передоплатою 300 ₴. <Link href="/delivery" className="underline">Детальніше</Link></Acc>
            </div>
          </div>
        </div>
      </div>
      {similar.length > 0 && (
        <section className="container-ws pb-[var(--ws-section-y)]">
          <div className="mb-8 flex items-end justify-between gap-4">
            <h2 className="h2">Схожі куртки</h2>
            <Link href={`/catalog?motif=${p.motif}`} className="link-arrow shrink-0">Дивитися всі <Icon name="arrowRight" size={14} /></Link>
          </div>
          <ProductGrid products={similar} />
        </section>
      )}
      <Benefits />
    </>
  );
}
