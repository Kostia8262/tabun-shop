import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { PRODUCTS, denimLabel, getProduct, modelLabel, motifLabel, ptext, totalStock } from "@/lib/catalog";
import { asLang, lhref } from "@/lib/i18n";
import { BuyBox, SizeTable } from "@/components/BuyBox";
import { ProductGallery } from "@/components/ProductGallery";
import { ProductGrid } from "@/components/ProductCard";
import { Benefits } from "@/components/Footer";
import { Icon } from "@/components/Icon";

export function generateStaticParams() {
  return PRODUCTS.map((p) => ({ slug: p.slug }));
}

type P = { params: Promise<{ lang: string; slug: string }> };

const T = {
  uk: {
    crumbs: "Хлібні крихти", home: "Головна", jackets: "Куртки", desc: "Опис", fit: "Склад і посадка",
    fitText: (denim: string, model: string, insulated: boolean) =>
      `100% бавовна, денім 12 oz, колір — ${denim.toLowerCase()}. Модель «${model}»${insulated ? ", утеплена хутром шерпа" : ""}. Посадка вільна, ростовка 165–185 см.`,
    care: "Догляд", careText: "Прати навиворіт при 30 °C, без віджиму. Не відбілювати. Прасувати з виворіту, вишивку — через тканину.",
    ship: "Доставка та оплата",
    shipText: "Нова пошта по Україні, відправка за 1–2 дні. Безкоштовно від 8 000 ₴. Оплата карткою онлайн або при отриманні з передоплатою 300 ₴.",
    abroad: "", more: "Детальніше", similar: "Схожі куртки", seeAll: "Дивитися всі",
  },
  en: {
    crumbs: "Breadcrumbs", home: "Home", jackets: "Jackets", desc: "Description", fit: "Fabric and fit",
    fitText: (denim: string, model: string, insulated: boolean) =>
      `100% cotton, 12 oz denim, colour: ${denim.toLowerCase()}. ${model} style${insulated ? ", insulated with sherpa lining" : ""}. Relaxed fit, for heights 165–185 cm.`,
    care: "Care", careText: "Wash inside out at 30 °C, no spin. Do not bleach. Iron inside out, and iron the embroidery through a cloth.",
    ship: "Delivery and payment",
    shipText: "Nova Poshta within Ukraine, dispatched in 1–2 days. Free delivery from 8,000 ₴. Pay by card online, or on delivery with a 300 ₴ prepayment.",
    abroad: " We currently ship within Ukraine. Ordering from abroad? Message us and we'll check the options.",
    more: "More details", similar: "Similar jackets", seeAll: "See all",
  },
};

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { lang: l, slug } = await params;
  const p = getProduct(slug);
  if (!p) return {};
  const txt = ptext(p, asLang(l));
  return { title: txt.name, description: txt.description };
}

function Acc({ title, children, open }: { title: string; children: React.ReactNode; open?: boolean }) {
  return (
    <details open={open} className="group border-b border-line py-4">
      <summary className="label-m flex cursor-pointer list-none items-center justify-between">
        {title}
        <span className="acc-icon group-open:rotate-45"><Icon name="plus" size={16} /></span>
      </summary>
      <div className="acc-body body-s mt-3 text-fg-muted">{children}</div>
    </details>
  );
}

export default async function ProductPage({ params }: P) {
  const { lang: l, slug } = await params;
  const lang = asLang(l);
  const t = T[lang];
  const p = getProduct(slug);
  if (!p) notFound();
  const txt = ptext(p, lang);
  const others = PRODUCTS.filter((x) => x.slug !== p.slug && totalStock(x) > 0);
  const similar = [...others.filter((x) => x.motif === p.motif), ...others.filter((x) => x.motif !== p.motif && x.model === p.model)].slice(0, 4);

  return (
    <>
      <div className="container-ws pb-[var(--ws-section-y)]">
        <nav aria-label={t.crumbs} className="caption flex flex-wrap items-center gap-2 py-5 text-fg-subtle">
          <Link href={lhref(lang, "/")} className="hover:text-fg">{t.home}</Link> <Icon name="chevronRight" size={12} />
          <Link href={lhref(lang, "/catalog")} className="hover:text-fg">{t.jackets}</Link> <Icon name="chevronRight" size={12} />
          <Link href={lhref(lang, `/catalog?motif=${p.motif}`)} className="hover:text-fg">{motifLabel(p.motif, lang)}</Link>
        </nav>
        <div className="grid gap-8 lg:grid-cols-[1fr_400px] lg:gap-12">
          <ProductGallery slug={p.slug} />
          <div className="lg:sticky lg:top-[140px] lg:self-start">
            <BuyBox slug={p.slug} />
            <div className="mt-8 border-t border-line">
              <Acc title={t.desc} open>{txt.description}</Acc>
              <Acc title={t.fit}>
                {t.fitText(denimLabel(p.denim, lang), modelLabel(p.model, lang), p.insulated)}
                <div className="mt-4"><SizeTable /></div>
              </Acc>
              <Acc title={t.care}>{t.careText}</Acc>
              <Acc title={t.ship}>{t.shipText}{t.abroad} <Link href={lhref(lang, "/delivery")} className="underline">{t.more}</Link></Acc>
            </div>
          </div>
        </div>
      </div>
      {similar.length > 0 && (
        <section className="container-ws pb-[var(--ws-section-y)]">
          <div className="mb-8 flex items-end justify-between gap-4">
            <h2 className="h2">{t.similar}</h2>
            <Link href={lhref(lang, `/catalog?motif=${p.motif}`)} className="link-arrow shrink-0">{t.seeAll} <Icon name="arrowRight" size={14} /></Link>
          </div>
          <ProductGrid products={similar} />
        </section>
      )}
      <Benefits />
    </>
  );
}
