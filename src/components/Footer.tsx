import Link from "next/link";
import { Icon, Logo } from "./Icon";

const COLS = [
  { title: "Магазин", links: [["/catalog", "Усі куртки"], ["/catalog?sort=new", "Нові вишивки"], ["/custom", "Вишивка на замовлення"], ["/favorites", "Обране"]] },
  { title: "Допомога", links: [["/delivery", "Доставка та оплата"], ["/delivery#return", "Обмін і повернення"], ["/delivery#sizes", "Таблиця розмірів"], ["/delivery#care", "Догляд за вишивкою"]] },
  { title: "Про майстерню", links: [["/about", "Наші майстрині"], ["/about#how", "Як ми вишиваємо"], ["/contacts", "Контакти"]] },
];

export function Benefits() {
  const items = [
    ["needle", "Вишито вручну", "Кожен візерунок — 12–20 годин роботи майстрині. Двох однакових курток немає."],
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
          <p className="body-s mt-4 max-w-[260px] text-fg-muted">Джинсові куртки з ручною вишивкою. Шиємо та вишиваємо в Україні — кожну окремо.</p>
          <div className="mt-4 flex gap-2">
            <a href="https://www.instagram.com/" aria-label="Instagram" className="grid h-9 w-9 place-items-center rounded-full border border-line-strong"><Icon name="instagram" size={18} /></a>
            <a href="https://t.me/" aria-label="Telegram" className="grid h-9 w-9 place-items-center rounded-full border border-line-strong"><Icon name="telegram" size={18} /></a>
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
          <p className="caption mt-1 text-fg-muted">Раз на місяць: свіжі куртки й історії майстринь.</p>
          <form className="mt-4 flex gap-2" action="/api/subscribe" method="post">
            <input className="input" type="email" name="email" required placeholder="Ваш e-mail" aria-label="E-mail для розсилки" />
            <button className="btn btn-primary shrink-0">Підписатися</button>
          </form>
        </div>
      </div>
      <div className="container-ws flex flex-col gap-2 border-t border-line py-6 caption text-fg-subtle sm:flex-row sm:justify-between">
        <span>© 2026 TABUN · тестовий стенд</span>
        <span className="flex gap-4">
          <Link href="/legal/offer">Публічна оферта</Link>
          <Link href="/legal/privacy">Конфіденційність</Link>
          <Link href="/legal/cookies">Cookies</Link>
        </span>
      </div>
    </footer>
  );
}
