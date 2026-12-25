import Link from "next/link";
import type { Metadata } from "next";
import { asLang, lhref } from "@/lib/i18n";
import { Breadcrumbs } from "@/components/Breadcrumbs";

const T = {
  uk: { meta: "Оплата", title: "Оплата не пройшла", text: "Гроші не списано. Спробуйте ще раз — кнопки оплати внизу сторінки, — або іншою карткою чи іншим сервісом.", toContacts: "Зв'язатися з нами" },
  en: { meta: "Payment", title: "The payment didn't go through", text: "No money was taken. Try again with the payment buttons at the bottom of the page, use another card, or the other payment service.", toContacts: "Contact us" },
};

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  return { title: T[asLang((await params).lang)].meta, robots: { index: false, follow: false } };
}

export default async function PayFail({ params }: { params: Promise<{ lang: string }> }) {
  const lang = asLang((await params).lang);
  const t = T[lang];
  return (
    <div className="container-ws pb-[var(--ws-section-y)]">
      <Breadcrumbs lang={lang} crumbs={[{ label: t.meta }]} />
      <div className="py-12 text-center">
        <h1 className="h2">{t.title}</h1>
        <p className="body-m mx-auto mt-3 max-w-[520px] text-fg-muted">{t.text}</p>
        <Link href={lhref(lang, "/contacts")} className="btn btn-primary mt-8">{t.toContacts}</Link>
      </div>
    </div>
  );
}
