import Link from "next/link";
import type { Metadata } from "next";
import { asLang, lhref } from "@/lib/i18n";
import { Breadcrumbs } from "@/components/Breadcrumbs";

// Сюди банк повертає людину після оплати. Статус тут не показуємо: його підтверджує вебхук банку,
// а повідомлення про оплату приходить магазину в Telegram і на пошту.
const T = {
  uk: { meta: "Оплата", title: "Дякуємо за оплату", text: "Щойно банк підтвердить платіж, ми побачимо його й напишемо вам. Якщо гроші списалися, а відповіді немає протягом дня — зателефонуйте нам.", toCatalog: "До каталогу" },
  en: { meta: "Payment", title: "Thank you for your payment", text: "As soon as the bank confirms the payment, we'll see it and get in touch. If the money has left your card and you haven't heard from us within a day, please call us.", toCatalog: "To the catalogue" },
};

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  return { title: T[asLang((await params).lang)].meta, robots: { index: false, follow: false } };
}

export default async function PaySuccess({ params }: { params: Promise<{ lang: string }> }) {
  const lang = asLang((await params).lang);
  const t = T[lang];
  return (
    <div className="container-ws pb-[var(--ws-section-y)]">
      <Breadcrumbs lang={lang} crumbs={[{ label: t.meta }]} />
      <div className="py-12 text-center">
        <h1 className="h2">{t.title}</h1>
        <p className="body-m mx-auto mt-3 max-w-[520px] text-fg-muted">{t.text}</p>
        <Link href={lhref(lang, "/catalog")} className="btn btn-primary mt-8">{t.toCatalog}</Link>
      </div>
    </div>
  );
}
