import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { COD_PREPAY, FREE_SHIPPING_FROM, PRODUCTS, denimLabel, formatPrice, getProduct, modelLabel, motifLabel, ptext, totalStock } from "@/lib/catalog";
import { asLang, lhref, type Lang } from "@/lib/i18n";
import { featuredFaq, type Part } from "@/lib/faq";
import { BuyBox, SizeTable } from "@/components/BuyBox";
import { ProductGallery } from "@/components/ProductGallery";
import { LiveProductGrid } from "@/components/LiveGrid";
import { Benefits } from "@/components/Footer";
import { Icon } from "@/components/Icon";
import { Accordion } from "@/components/Accordion";
import { SectionHeader } from "@/components/SectionHeader";
import { PLACES, getStory } from "@/lib/stories";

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
    shipText: `Нова пошта по Україні, відправка за 1–2 дні. Безкоштовно від ${formatPrice(FREE_SHIPPING_FROM)}. Оплата карткою онлайн або при отриманні з передоплатою ${formatPrice(COD_PREPAY)}.`,
    abroad: " Замовлення з-за кордону — напишіть нам, підберемо спосіб.", more: "Детальніше", similar: "Схожі куртки", seeAll: "Дивитися всі",
    faq: "Питання перед покупкою", faqAll: "Усі питання",
  },
  en: {
    crumbs: "Breadcrumbs", home: "Home", jackets: "Jackets", desc: "Description", fit: "Fabric and fit",
    fitText: (denim: string, model: string, insulated: boolean) =>
      `100% cotton, 12 oz denim, colour: ${denim.toLowerCase()}. ${model} style${insulated ? ", insulated with sherpa lining" : ""}. Relaxed fit, for heights 165–185 cm.`,
    care: "Care", careText: "Wash inside out at 30 °C, no spin. Do not bleach. Iron inside out, and iron the embroidery through a cloth.",
    ship: "Delivery and payment",
    shipText: `Nova Poshta within Ukraine, dispatched in 1–2 days. Free delivery from ${formatPrice(FREE_SHIPPING_FROM)}. Pay by card online, or on delivery with a ${formatPrice(COD_PREPAY)} prepayment.`,
    abroad: " Ordering from abroad? Message us and we'll find a way.",
    more: "More details", similar: "Similar jackets", seeAll: "See all",
    faq: "Before you buy", faqAll: "All questions",
  },
};

const answer = (a: Part[], lang: Lang) => a.map((x, k) => (typeof x === "string" ? x : <Link key={k} href={lhref(lang, x.href)} className="link">{x.text}</Link>));

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { lang: l, slug } = await params;
  const p = getProduct(slug);
  if (!p) return {};
  const txt = ptext(p, asLang(l));
  return { title: txt.name, description: txt.description };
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
        <nav aria-label={t.crumbs} className="caption flex items-center gap-2 overflow-x-auto whitespace-nowrap py-3 text-fg-subtle [scrollbar-width:none] lg:flex-wrap lg:py-5">
          <Link href={lhref(lang, "/")} className="hover:text-fg">{t.home}</Link> <Icon name="chevronRight" size={12} />
          <Link href={lhref(lang, "/catalog")} className="hover:text-fg">{t.jackets}</Link> <Icon name="chevronRight" size={12} />
          <Link href={lhref(lang, `/catalog?motif=${p.motif}`)} className="hover:text-fg">{motifLabel(p.motif, lang)}</Link>
        </nav>
        {/* Телефон: фото → ціна й кнопка → історія (рішення власника 30.12.2026). Комп'ютер: історія під галереєю, покупка праворуч. */}
        <div className="grid gap-8 lg:grid-cols-[1fr_400px] lg:grid-rows-[auto_1fr] lg:gap-x-12 lg:gap-y-0">
          <div className="min-w-0">
            <ProductGallery slug={p.slug} />
          </div>
          <div className="min-w-0 lg:sticky lg:top-(--ws-sticky-top) lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:self-start">
            <BuyBox slug={p.slug} />
            <Accordion
              variant="spec"
              className="mt-8"
              defaultOpen={["desc"]}
              items={[
                { id: "desc", q: t.desc, a: txt.description },
                {
                  id: "fit",
                  q: t.fit,
                  a: (
                    <>
                      {t.fitText(denimLabel(p.denim, lang), modelLabel(p.model, lang), p.insulated)}
                      <div className="mt-4 text-fg"><SizeTable /></div>
                    </>
                  ),
                },
                { id: "care", q: t.care, a: t.careText },
                { id: "ship", q: t.ship, a: <>{t.shipText}{t.abroad} <Link href={lhref(lang, "/delivery")} className="link-quiet">{t.more}</Link></> },
              ]}
            />
          </div>
          <ProductStory slug={p.slug} motif={p.motif} name={txt.name} lang={lang} />
        </div>
      </div>
      {/* Питання перед покупкою — ті самі шість, що на головній. FAQPage у JSON-LD — лише на /faq. */}
      <section className="bg-surface section-y" aria-labelledby="product-faq">
        <div className="container-ws grid gap-8 lg:grid-cols-12 lg:gap-16">
          <div className="lg:col-span-5">
            <h2 id="product-faq" className="h2">{t.faq}</h2>
            <Link href={lhref(lang, "/faq")} className="link-arrow mt-6">{t.faqAll} <Icon name="arrowRight" size={14} /></Link>
          </div>
          <div className="prose-ws lg:col-span-7">
            <Accordion items={featuredFaq(lang).map((i) => ({ q: i.q, a: answer(i.a, lang) }))} />
          </div>
        </div>
      </section>
      {similar.length > 0 && (
        <section className="container-ws section-y">
          <SectionHeader lang={lang} title={t.similar} href={`/catalog?motif=${p.motif}`} linkLabel={t.seeAll} className="mb-8" />
          <LiveProductGrid slugs={similar.map((x) => x.slug)} />
        </section>
      )}
      <Benefits />
    </>
  );
}

// Історія куртки — на комп'ютері під галереєю (рішення власника 25.12.2026), на телефоні після блоку покупки (30.12.2026). Тексти й «образи місць» — lib/stories.ts.
function ProductStory({ slug, motif, name, lang }: { slug: string; motif: Parameters<typeof getStory>[1]; name: string; lang: Lang }) {
  const s = getStory(slug, motif);
  if (!s) return null;
  const place = PLACES[s.placeKey];
  const short = name.match(/«([^»]+)»|"([^"]+)"/)?.slice(1).find(Boolean) ?? name;
  const L = lang === "en"
    ? { label: "The story", title: "Why this jacket", why: `Why “${short}”`, think: "Something to think about" }
    : { label: "Історія куртки", title: "Чому саме ця куртка", why: `Чому «${short}»`, think: "Про що варто задуматися" };
  return (
    <section aria-labelledby="product-story" className="mt-4 min-w-0 border-t border-line pt-10 lg:col-start-1 lg:row-start-2 lg:mt-16">
      <p className="label-s text-fg-subtle">{L.label}</p>
      <h2 id="product-story" className="h3 mt-3">{L.title}</h2>
      <div className="mt-6 grid gap-8 md:grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)] md:gap-10">
        <div className="max-w-(--measure-m) space-y-6">
          <p className="body-l">{s.story[lang]}</p>
          <div>
            <h3 className="label-m">{L.why}</h3>
            <p className="body-m mt-2 text-fg-muted">{s.why[lang]}</p>
          </div>
          <div className="border-l-2 border-accent pl-4">
            <h3 className="label-m">{L.think}</h3>
            <p className="quote mt-2">{s.think[lang]}</p>
          </div>
        </div>
        <figure className="md:self-start">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={place.src} alt={place.caption[lang]} loading="lazy" decoding="async" className="aspect-[4/3] w-full rounded-s object-cover" />
          <figcaption className="caption mt-2 text-fg-subtle">{place.caption[lang]}</figcaption>
        </figure>
      </div>
    </section>
  );
}
