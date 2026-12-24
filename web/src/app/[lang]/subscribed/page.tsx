import Link from "next/link";
import type { Metadata } from "next";
import { asLang, lhref } from "@/lib/i18n";
import { Breadcrumbs } from "@/components/Breadcrumbs";

type P = { params: Promise<{ lang: string }>; searchParams: Promise<{ s?: string; m?: string }> };

const T = {
  uk: {
    meta: "Підписка",
    // Відповідь панелі розсилок людською мовою. Збій панелі людині не показуємо: адреса збережена й буде дослана.
    fail: { invalid_email: "Схоже, в адресі помилка. Перевірте її й спробуйте ще раз.", too_many: "Забагато спроб. Спробуйте за годину." } as Record<string, string>,
    typo: (m: string) => `Можливо, ви мали на увазі ${m}? Підпишіться ще раз із правильною адресою.`,
    failTitle: "Не вдалося підписатися", okTitle: "Дякуємо за підписку",
    okText: "Раз на місяць — нові вишивки й історії створення. Перевірте пошту: ми надіслали вітального листа.",
    retry: "Спробувати ще раз", toCatalog: "До каталогу",
  },
  en: {
    meta: "Subscription",
    fail: { invalid_email: "Looks like there's a typo in the address. Check it and try again.", too_many: "Too many attempts. Try again in an hour." } as Record<string, string>,
    typo: (m: string) => `Did you mean ${m}? Subscribe again with the correct address.`,
    failTitle: "Couldn't subscribe", okTitle: "Thanks for subscribing",
    okText: "Once a month: new embroidery and the stories behind it. Check your inbox, we've sent you a welcome email.",
    retry: "Try again", toCatalog: "To the catalogue",
  },
};

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  return { title: T[asLang((await params).lang)].meta, robots: { index: false, follow: false } };
}

export default async function Subscribed({ params, searchParams }: P) {
  const lang = asLang((await params).lang);
  const t = T[lang];
  const { s = "", m = "" } = await searchParams;
  const typo = s === "typo" && /^[^\s@<>"]+@[^\s@<>"]+$/.test(m) ? m : "";
  const fail = typo ? t.typo(typo) : t.fail[s];
  return (
    <div className="container-ws pb-[var(--ws-section-y)]">
      <Breadcrumbs lang={lang} crumbs={[{ label: t.meta }]} />
      <div className="py-12 text-center">
      <h1 className="h2">{fail ? t.failTitle : t.okTitle}</h1>
      <p className="body-m mx-auto mt-3 max-w-[520px] text-fg-muted">{fail || t.okText}</p>
      <Link href={fail ? (lang === "en" ? "/en#subscribe" : "/#subscribe") : lhref(lang, "/catalog")} className="btn btn-primary mt-8">{fail ? t.retry : t.toCatalog}</Link>
      </div>
    </div>
  );
}
