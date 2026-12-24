"use client";

import Link from "next/link";
import { Icon, Logo } from "./Icon";
import { COMPANY, COMPANY_EN } from "@/lib/company";
import { CONSENT } from "@/lib/consent";
import { AttrField } from "./AttrField";
import { useLang } from "./LangProvider";

const COLS = [
  { title: { uk: "Магазин", en: "Shop" }, links: [["/catalog", { uk: "Усі куртки", en: "All jackets" }], ["/catalog?sort=new", { uk: "Нові вишивки", en: "New embroidery" }], ["/custom", { uk: "Вишивка на замовлення", en: "Custom embroidery" }], ["/favorites", { uk: "Обране", en: "Favourites" }]] },
  { title: { uk: "Допомога", en: "Help" }, links: [["/delivery", { uk: "Доставка та оплата", en: "Delivery & payment" }], ["/returns", { uk: "Обмін і повернення", en: "Exchanges & returns" }], ["/sizes", { uk: "Таблиця розмірів", en: "Size guide" }], ["/care", { uk: "Догляд за вишивкою", en: "Embroidery care" }], ["/faq", { uk: "Питання й відповіді", en: "FAQ" }], ["/track", { uk: "Відстежити замовлення", en: "Track your order" }]] },
  { title: { uk: "Про майстерню", en: "The studio" }, links: [["/about#masters", { uk: "Майстерня", en: "Our studio" }], ["/about#how", { uk: "Як ми вишиваємо", en: "How we embroider" }], ["/contacts", { uk: "Контакти", en: "Contacts" }]] },
] as const;

const BENEFITS = [
  ["needle", { uk: "Щільна вишивка", en: "Dense embroidery" }, { uk: "Машинна гладь за нашими ескізами. Кожну куртку перевіряємо перед відправкою.", en: "Machine satin stitch from our own sketches. Every jacket is checked before it ships." }],
  ["truck", { uk: "Відправка за 1–2 дні", en: "Ships in 1–2 days" }, { uk: "Нова пошта по всій Україні. Готові куртки — зі складу.", en: "Nova Poshta all over Ukraine. Ready-made jackets ship from stock." }],
  ["return", { uk: "Обмін і повернення", en: "Exchanges & returns" }, { uk: "14 днів, якщо куртка не підійшла. Крім вишивки на замовлення.", en: "14 days if the jacket doesn't fit. Custom embroidery excluded." }],
  ["heart", { uk: "Вишивка на замовлення", en: "Custom embroidery" }, { uk: "Ваш кінь, пес чи рідні гори — за фото. Від 21 дня.", en: "Your horse, your dog or your home hills — from a photo. From 21 days." }],
] as const;

export function Benefits() {
  const { t } = useLang();
  return (
    <section className="border-t border-line bg-surface">
      <div className="container-ws grid grid-cols-1 gap-8 py-12 sm:grid-cols-2 lg:grid-cols-4">
        {BENEFITS.map(([icon, title, d]) => (
          <div key={icon} className="fade-up">
            <span className="grid h-10 w-10 place-items-center rounded-full bg-accent-soft text-accent">
              <Icon name={icon} size={18} />
            </span>
            <p className="body-s mt-4 font-semibold">{t(title)}</p>
            <p className="caption mt-1 text-fg-muted">{t(d)}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

export function Footer() {
  const { lang, href, t } = useLang();
  const en = lang === "en";
  return (
    <footer className="bg-surface-alt">
      <div className="container-ws grid gap-10 py-12 lg:grid-cols-[1.2fr_repeat(3,1fr)_1.6fr]">
        <div>
          <Logo />
          <p className="body-s mt-4 max-w-[260px] text-fg-muted">{t({ uk: "Джинсові куртки з вишивкою. Вишиваємо в Україні малими серіями.", en: "Embroidered denim jackets, made in Ukraine in small batches." })}</p>
          <div className="mt-4 flex gap-2">
            {COMPANY.socials.map((s) => (
              <a key={s.name} href={s.href} aria-label={s.name} title={s.name} className="grid h-9 w-9 place-items-center rounded-full border border-line-strong text-fg-muted transition-colors hover:border-primary hover:text-primary"><Icon name={s.icon} size={18} /></a>
            ))}
          </div>
        </div>
        {COLS.map((c) => (
          <div key={c.title.uk}>
            <p className="label-s mb-4 text-fg-subtle">{t(c.title)}</p>
            <ul className="space-y-2">
              {c.links.map(([path, label]) => (
                <li key={path}><Link href={href(path)} className="body-s hover:underline">{t(label)}</Link></li>
              ))}
            </ul>
          </div>
        ))}
        <div>
          <p className="body-s font-semibold">{t({ uk: "Нові вишивки — першими", en: "Be first to see new designs" })}</p>
          <p className="caption mt-1 text-fg-muted">{t({ uk: "Раз на місяць: свіжі куртки й історії створення.", en: "Once a month: new jackets and the stories behind them." })}</p>
          <form id="subscribe" className="mt-4 flex gap-2" action="/api/subscribe" method="post">
            <AttrField />
            <input type="hidden" name="lang" value={lang} />
            <input className="input" type="email" name="email" required placeholder={t({ uk: "Ваш e-mail", en: "Your e-mail" })} aria-label={t({ uk: "E-mail для розсилки", en: "E-mail for the newsletter" })} />
            <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="absolute -left-[9999px] h-px w-px opacity-0" />
            <button className="btn btn-primary shrink-0">{t({ uk: "Підписатися", en: "Subscribe" })}</button>
          </form>
          <p className="caption mt-2 text-fg-subtle">{CONSENT[lang].text} <Link href={href("/legal/privacy")} className="underline">{t({ uk: "Конфіденційність", en: "Privacy" })}</Link></p>
        </div>
      </div>
      <div className="container-ws flex flex-col gap-2 border-t border-line py-6 caption text-fg-subtle sm:flex-row sm:justify-between">
        <span className="flex flex-col gap-1">
          <span>© 2026 {COMPANY.brand}. {t({ uk: "Всі права захищені.", en: "All rights reserved." })}</span>
          <span>
            {en ? `${COMPANY_EN.sellerShort}, tax ID ${COMPANY.taxId}, ${COMPANY_EN.addressShort}` : `${COMPANY.seller}, ІПН ${COMPANY.taxId}, м. Дніпро, пр. О. Поля 28а`},{" "}
            <a href={COMPANY.phoneHref} className="tabular-nums">{COMPANY.phone}</a>,{" "}
            <a href={COMPANY.phone2Href} className="tabular-nums">{COMPANY.phone2}</a>,{" "}
            <a href={`mailto:${COMPANY.email}`}>{COMPANY.email}</a>
          </span>
        </span>
        <span className="flex gap-4">
          <Link href={href("/legal/offer")}>{t({ uk: "Публічна оферта", en: "Terms of sale" })}</Link>
          <Link href={href("/legal/privacy")}>{t({ uk: "Конфіденційність", en: "Privacy" })}</Link>
          <Link href={href("/legal/cookies")}>Cookies</Link>
        </span>
      </div>
    </footer>
  );
}
