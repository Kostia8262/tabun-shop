import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { CatalogView } from "@/components/CatalogView";
import { Accordion } from "@/components/Accordion";
import { asLang, lhref, type Lang } from "@/lib/i18n";
import { catalogFaq, faqPlain, type Part } from "@/lib/faq";

const T = {
  uk: { meta: "Каталог курток з вишивкою", title: "Куртки з вишивкою", subtitle: "Машинна вишивка гладдю · розміри S\u2060–\u2060XXL", faq: "Як обрати куртку" },
  en: { meta: "Embroidered jackets catalogue", title: "Embroidered jackets", subtitle: "Machine satin-stitch embroidery · sizes S\u2060–\u2060XXL", faq: "Choosing your jacket" },
};

type P = { params: Promise<{ lang: string }> };

export async function generateMetadata({ params }: P): Promise<Metadata> {
  return { title: T[asLang((await params).lang)].meta };
}

const answer = (a: Part[], lang: Lang) => a.map((x, k) => (typeof x === "string" ? x : <Link key={k} href={lhref(lang, x.href)} className="link">{x.text}</Link>));

export default async function CatalogPage({ params }: P) {
  const lang = asLang((await params).lang);
  const t = T[lang];
  const faq = catalogFaq(lang);
  // Питання каталогу — свої, на /faq їх немає, тож FAQPage тут не дублює сторінку питань.
  const ld = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    inLanguage: lang,
    mainEntity: faq.map((i) => ({ "@type": "Question", name: i.q, acceptedAnswer: { "@type": "Answer", text: faqPlain(i.a) } })),
  };
  return (
    <>
      <Suspense>
        <CatalogView title={t.title} subtitle={t.subtitle} />
      </Suspense>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, "\\u003c") }} />
      <section className="bg-surface section-y" aria-labelledby="catalog-faq">
        <div className="container-ws grid gap-8 lg:grid-cols-12 lg:gap-16">
          <h2 id="catalog-faq" className="h2 lg:col-span-5">{t.faq}</h2>
          <div className="prose-ws lg:col-span-7">
            <Accordion items={faq.map((i) => ({ q: i.q, a: answer(i.a, lang) }))} />
          </div>
        </div>
      </section>
    </>
  );
}
