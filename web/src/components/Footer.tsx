import Link from "next/link";
import { Icon, Logo } from "./Icon";
import { COMPANY } from "@/lib/company";
import { CONSENT_TEXT } from "@/lib/consent";
import { AttrField } from "./AttrField";

const COLS = [
  { title: "Магазин", links: [["/catalog", "Усі куртки"], ["/catalog?sort=new", "Нові вишивки"], ["/custom", "Вишивка на замовлення"], ["/favorites", "Обране"]] },
  { title: "Допомога", links: [["/delivery", "Доставка та оплата"], ["/returns", "Обмін і повернення"], ["/sizes", "Таблиця розмірів"], ["/care", "Догляд за вишивкою"]] },
  { title: "Про майстерню", links: [["/about#masters", "Майстерня"], ["/about#how", "Як ми вишиваємо"], ["/contacts", "Контакти"]] },
];

export function Benefits() {
  const items = [
    ["needle", "Щільна вишивка", "Машинна гладь за нашими ескізами. Кожну куртку перевіряємо перед відправкою."],
    ["truck", "Відправка за 1–2 дні", "Нова пошта по всій Україні. Готові куртки — зі складу."],
    ["return", "Обмін і повернення", "14 днів, якщо куртка не підійшла. Крім вишивки на замовлення."],
    ["heart", "Вишивка на замовлення", "Ваш кінь, пес чи рідні гори — за фото. Від 21 дня."],
  ] as const;
  return (
    <section className="border-t border-line bg-surface">
      <div className="container-ws grid grid-cols-1 gap-8 py-12 sm:grid-cols-2 lg:grid-cols-4">
        {items.map(([icon, t, d]) => (
          <div key={t}>
            <span className="grid h-10 w-10 place-items-center rounded-full bg-accent-soft text-accent">
              <Icon name={icon} size={18} />
            </span>
            <p className="body-s mt-4 font-semibold">{t}</p>
            <p className="caption mt-1 text-fg-muted">{d}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

export function Footer() {
  return (
    <footer className="bg-surface-alt">
      <div className="container-ws grid gap-10 py-12 lg:grid-cols-[1.2fr_repeat(3,1fr)_1.6fr]">
        <div>
          <Logo />
          <p className="body-s mt-4 max-w-[260px] text-fg-muted">Джинсові куртки з вишивкою. Вишиваємо в Україні малими серіями.</p>
          <div className="mt-4 flex gap-2">
            {COMPANY.socials.map((s) => (
              <a key={s.name} href={s.href} aria-label={s.name} title={s.name} className="grid h-9 w-9 place-items-center rounded-full border border-line-strong text-fg-muted transition-colors hover:border-primary hover:text-primary"><Icon name={s.icon} size={18} /></a>
            ))}
          </div>
        </div>
        {COLS.map((c) => (
          <div key={c.title}>
            <p className="label-s mb-4 text-fg-subtle">{c.title}</p>
            <ul className="space-y-2">
              {c.links.map(([href, label]) => (
                <li key={href}><Link href={href} className="body-s hover:underline">{label}</Link></li>
              ))}
            </ul>
          </div>
        ))}
        <div>
          <p className="body-s font-semibold">Нові вишивки — першими</p>
          <p className="caption mt-1 text-fg-muted">Раз на місяць: свіжі куртки й історії створення.</p>
          <form id="subscribe" className="mt-4 flex gap-2" action="/api/subscribe" method="post">
            <AttrField />
            <input className="input" type="email" name="email" required placeholder="Ваш e-mail" aria-label="E-mail для розсилки" />
            <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="absolute -left-[9999px] h-px w-px opacity-0" />
            <button className="btn btn-primary shrink-0">Підписатися</button>
          </form>
          <p className="caption mt-2 text-fg-subtle">{CONSENT_TEXT} <Link href="/legal/privacy" className="underline">Конфіденційність</Link></p>
        </div>
      </div>
      <div className="container-ws flex flex-col gap-2 border-t border-line py-6 caption text-fg-subtle sm:flex-row sm:justify-between">
        <span className="flex flex-col gap-1">
          <span>© 2026 {COMPANY.brand}. Всі права захищені.</span>
          <span>
            {COMPANY.seller}, ІПН {COMPANY.taxId}, м. Дніпро, пр. О. Поля 28а,{" "}
            <a href={COMPANY.phoneHref} className="tabular-nums">{COMPANY.phone}</a>,{" "}
            <a href={COMPANY.phone2Href} className="tabular-nums">{COMPANY.phone2}</a>,{" "}
            <a href={`mailto:${COMPANY.email}`}>{COMPANY.email}</a>
          </span>
        </span>
        <span className="flex gap-4">
          <Link href="/legal/offer">Публічна оферта</Link>
          <Link href="/legal/privacy">Конфіденційність</Link>
          <Link href="/legal/cookies">Cookies</Link>
        </span>
      </div>
    </footer>
  );
}
