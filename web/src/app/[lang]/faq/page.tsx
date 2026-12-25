import Link from "next/link";
import { InfoPage, Section } from "@/components/InfoPage";
import { Accordion } from "@/components/Accordion";
import { faqGroups, faqPlain, type Part } from "@/lib/faq";
import { asLang, lhref, type Lang } from "@/lib/i18n";

type P = { params: Promise<{ lang: string }> };

const META = {
  uk: { title: "Часті питання", description: "Відповіді про розміри, доставку й оплату, обмін і повернення, догляд за вишивкою, вишивку на замовлення й кабінет покупця TABUN." },
  en: { title: "FAQ", description: "Answers about sizes, delivery and payment, exchanges and returns, caring for embroidery, custom embroidery and your TABUN account." },
};

export async function generateMetadata({ params }: P) {
  const lang = asLang((await params).lang);
  return { title: META[lang].title, description: META[lang].description };
}

// Посилання у відповіді — з мовним префіксом; стиль посилань дає .prose-ws.
const answer = (a: Part[], lang: Lang) => a.map((x, k) => (typeof x === "string" ? x : <Link key={k} href={lhref(lang, x.href)} className="link">{x.text}</Link>));

export default async function Faq({ params }: P) {
  const lang = asLang((await params).lang);
  const en = lang === "en";
  const data = faqGroups(lang);
  const ld = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    inLanguage: en ? "en" : "uk",
    mainEntity: data.flatMap((g) => g.items.map((i) => ({ "@type": "Question", name: i.q, acceptedAnswer: { "@type": "Answer", text: faqPlain(i.a) } }))),
  };
  return (
    <>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, "\\u003c") }} />
    <InfoPage
      lang={lang}
      title={en ? "Frequently asked questions" : "Часті питання"}
      crumb={en ? "FAQ" : "Часті питання"}
      lead={en ? "Short answers about sizes, delivery, returns and embroidery. The details are on the pages we link to." : "Коротко про розміри, доставку, повернення й вишивку. Подробиці — на сторінках за посиланнями."}
      toc={data.map((g) => ({ id: g.id, title: g.title }))}
    >
      {data.map((g) => (
        <Section key={g.id} id={g.id} title={g.title}>
          <Accordion items={g.items.map((i) => ({ q: i.q, a: answer(i.a, lang) }))} />
        </Section>
      ))}
      <p className="note">
        {en ? "Didn’t find an answer? " : "Не знайшли відповіді? "}
        <Link href={lhref(lang, "/contacts")}>{en ? "Message us" : "Напишіть нам"}</Link>
        .
      </p>
    </InfoPage>
    </>
  );
}
