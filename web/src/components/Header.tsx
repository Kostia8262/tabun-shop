"use client";

import Link from "next/link";
import { COMPANY } from "@/lib/company";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useDialog } from "@/lib/useDialog";
import { FREE_SHIPPING_FROM, GENDERS, MODELS, MOTIFS, PRODUCTS, applyFilters, formatPrice, matchesQuery, parseFilters, type MotifKey } from "@/lib/catalog";
import { useStore } from "@/lib/store";
import { Icon, Logo } from "./Icon";
import { ProductImage } from "./ProductCard";

const UTIL_LINKS = [
  { href: "/delivery", label: "Доставка та оплата" },
  { href: "/returns", label: "Повернення та обмін" },
  { href: "/about", label: "Про майстерню" },
  { href: "/contacts", label: "Контакти" },
];

function countMotif(m: MotifKey) {
  return PRODUCTS.filter((p) => p.motif === m).length;
}

export function Header() {
  const { count, setCartOpen, favorites, account } = useStore();
  const [menu, setMenu] = useState(false);
  const [mobile, setMobile] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    setMenu(false);
    setMobile(false);
    setSearchOpen(false);
  }, [pathname]);

  return (
    <header className="sticky top-0 z-40 bg-bg">
      <div className="bg-primary py-2 text-center text-on-primary">
        <p className="label-s px-4">Безкоштовна доставка від {formatPrice(FREE_SHIPPING_FROM)} · вишиваємо на замовлення від 21 дня</p>
      </div>
      <div className="hidden border-b border-line bg-surface lg:block">
        <div className="container-ws flex h-9 items-center justify-between caption text-fg-muted">
          <nav className="flex gap-6">
            {UTIL_LINKS.map((l) => (
              <Link key={l.href} href={l.href} className="hover:text-fg">
                {l.label}
              </Link>
            ))}
          </nav>
          <div className="flex items-center gap-6">
            <LangSwitch />
            <span>10:00 – 19:00</span>
            <a href={COMPANY.phoneHref} className="font-semibold tabular-nums text-fg">{COMPANY.phone}</a>
            <a href={COMPANY.phone2Href} className="font-semibold tabular-nums text-fg">{COMPANY.phone2}</a>
          </div>
        </div>
      </div>

      <div className="border-b border-line">
        <div className="container-ws flex h-[var(--ws-header-h)] items-center gap-3 lg:gap-6">
          <button className="grid h-10 w-10 place-items-center lg:hidden" aria-label="Меню" onClick={() => setMobile(true)}>
            <Icon name="menu" size={24} />
          </button>
          <Link href="/" aria-label="TABUN — на головну" className="shrink-0">
            <Logo />
          </Link>
          <button
            className={`btn btn-secondary btn-s ml-4 hidden lg:inline-flex ${menu ? "bg-surface-alt" : ""}`}
            aria-expanded={menu}
            onClick={() => setMenu((v) => !v)}
          >
            <Icon name={menu ? "close" : "grid"} size={16} /> Каталог
          </button>
          <div className="hidden flex-1 lg:block">
            <SearchBox />
          </div>
          <div className="ml-auto flex items-center gap-1 lg:ml-0">
            <button className="grid h-10 w-10 place-items-center lg:hidden" aria-label="Пошук" onClick={() => setSearchOpen(true)}>
              <Icon name="search" size={22} />
            </button>
            <Link href="/account" className="relative hidden h-10 w-10 place-items-center lg:grid" aria-label={account ? "Кабінет (ви увійшли)" : "Кабінет"}>
              <Icon name="user" size={22} />
              {account && <span className="absolute right-2 top-2 size-2 rounded-full bg-success ring-2 ring-bg" />}
            </Link>
            <Link href="/favorites" className="relative grid h-10 w-10 place-items-center" aria-label={`Обране${favorites.length ? `, товарів: ${favorites.length}` : ""}`}>
              <Icon name="heart" size={22} />
              {favorites.length > 0 && (
                <span className="absolute right-0.5 top-0.5 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-primary px-1 text-[11px] font-semibold text-surface">{favorites.length}</span>
              )}
            </Link>
            <button className="relative grid h-10 w-10 place-items-center" aria-label={`Кошик, товарів: ${count}`} onClick={() => setCartOpen(true)}>
              <Icon name="bag" size={22} />
              {count > 0 && (
                <span className="absolute right-0.5 top-0.5 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-accent px-1 text-[11px] font-semibold text-surface">
                  {count}
                </span>
              )}
            </button>
          </div>
        </div>
      </div>

      {menu && <CatalogMenu onClose={() => setMenu(false)} />}
      {mobile && <MobileMenu onClose={() => setMobile(false)} />}
      {searchOpen && <MobileSearch onClose={() => setSearchOpen(false)} />}
    </header>
  );
}

function MobileSearch({ onClose }: { onClose: () => void }) {
  const ref = useDialog<HTMLDivElement>(true, onClose);
  return (
        <div ref={ref} role="dialog" aria-modal="true" aria-label="Пошук" className="fixed inset-0 z-50 bg-bg p-4 lg:hidden">
          <div className="flex items-center gap-2">
            <div className="flex-1">
              <SearchBox autoFocus />
            </div>
            <button className="grid h-11 w-11 place-items-center" aria-label="Закрити пошук" onClick={onClose}>
              <Icon name="close" size={22} />
            </button>
          </div>
        </div>
  );
}

function LangSwitch() {
  return (
    <span className="flex items-center gap-2 caption" title="Англійська версія — після запуску">
      <span className="font-semibold text-fg">UA</span>
      <span className="text-line-strong">|</span>
      <span className="text-fg-subtle">EN</span>
    </span>
  );
}

function CatalogMenu({ onClose }: { onClose: () => void }) {
  const ref = useDialog<HTMLDivElement>(true, onClose, { lockScroll: false });
  const women = PRODUCTS.filter((p) => p.gender === "zhinochi");
  return (
    <>
      <div className="fixed inset-0 top-[calc(var(--ws-header-h)+72px)] z-30 bg-[var(--ws-overlay)]" onClick={onClose} />
      <div ref={ref} role="dialog" aria-label="Меню каталогу" className="absolute inset-x-0 z-40 border-b border-line bg-surface shadow-[0_12px_32px_#1f1b1614]">
        <div className="container-ws grid grid-cols-[260px_1fr_1fr] gap-10 py-8">
          <nav className="flex flex-col border-r border-line pr-6">
            {(Object.keys(GENDERS) as (keyof typeof GENDERS)[]).map((g, i) => (
              <Link key={g} href={`/catalog?gender=${g}`} className={`body-m flex h-11 items-center justify-between rounded-s px-3 hover:bg-surface-alt ${i === 0 ? "bg-surface-alt font-semibold" : ""}`}>
                {GENDERS[g]} <Icon name="chevronRight" size={16} />
              </Link>
            ))}
            <Link href="/catalog?insulated=1" className="body-m flex h-11 items-center rounded-s px-3 hover:bg-surface-alt">Утеплені й шерпа</Link>
            <Link href="/catalog?sort=new" className="body-m flex h-11 items-center rounded-s px-3 hover:bg-surface-alt">Нові вишивки</Link>
            <div className="my-3 border-t border-line" />
            <Link href="/custom" className="body-m flex h-11 items-center rounded-s px-3 text-accent hover:bg-accent-soft">Вишивка на замовлення</Link>
            <Link href="/catalog" className="label-m mt-3 px-3 underline-offset-4 hover:underline">Весь каталог · {PRODUCTS.length}</Link>
          </nav>
          <div>
            <p className="label-s mb-4 text-fg-subtle">Мотив вишивки</p>
            <ul className="space-y-1">
              {(Object.keys(MOTIFS) as MotifKey[]).map((m) => (
                <li key={m}>
                  <Link href={`/catalog?motif=${m}`} className="body-m flex h-10 items-center justify-between rounded-s px-3 hover:bg-surface-alt">
                    {MOTIFS[m]} <span className="caption text-fg-subtle">{countMotif(m)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <p className="label-s mb-4 text-fg-subtle">Жіночі куртки · моделі</p>
            <ul className="space-y-1">
              {(Object.keys(MODELS) as (keyof typeof MODELS)[]).map((m) => (
                <li key={m}>
                  <Link href={`/catalog?gender=zhinochi&model=${m}`} className="body-m flex h-10 items-center justify-between rounded-s px-3 hover:bg-surface-alt">
                    {MODELS[m]} <span className="caption text-fg-subtle">{women.filter((p) => p.model === m).length}</span>
                  </Link>
                </li>
              ))}
            </ul>
            <Link href="/catalog?gender=zhinochi" className="link-arrow mt-4 ml-3">
              Дивитись всі {women.length} <Icon name="arrowRight" size={14} />
            </Link>
          </div>
        </div>
      </div>
    </>
  );
}

function MobileMenu({ onClose }: { onClose: () => void }) {
  const ref = useDialog<HTMLDivElement>(true, onClose);
  return (
    <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Меню">
      <div className="absolute inset-0 bg-[var(--ws-overlay)]" onClick={onClose} />
      <div ref={ref} className="absolute inset-y-0 left-0 flex w-[88%] max-w-[360px] flex-col overflow-y-auto bg-surface">
        <div className="flex h-14 items-center justify-between border-b border-line px-4">
          <Logo />
          <button className="grid h-10 w-10 place-items-center" aria-label="Закрити меню" onClick={onClose}>
            <Icon name="close" size={22} />
          </button>
        </div>
        <nav className="flex flex-col px-4 py-3">
          <Link href="/catalog" className="body-l flex h-12 items-center justify-between border-b border-line font-semibold">
            Весь каталог <span className="caption text-fg-subtle">{PRODUCTS.length}</span>
          </Link>
          {(Object.keys(GENDERS) as (keyof typeof GENDERS)[]).map((g) => (
            <Link key={g} href={`/catalog?gender=${g}`} className="body-l flex h-12 items-center justify-between border-b border-line">
              {GENDERS[g]} <Icon name="chevronRight" size={16} />
            </Link>
          ))}
          <Link href="/catalog?insulated=1" className="body-l flex h-12 items-center border-b border-line">Утеплені й шерпа</Link>
          <Link href="/custom" className="body-l flex h-12 items-center border-b border-line text-accent">Вишивка на замовлення</Link>
          <p className="label-s mt-6 mb-2 text-fg-subtle">Мотиви вишивки</p>
          <div className="flex flex-wrap gap-2">
            {(Object.keys(MOTIFS) as MotifKey[]).map((m) => (
              <Link key={m} href={`/catalog?motif=${m}`} className="body-s rounded-full border border-line px-3 py-1.5">
                {MOTIFS[m]}
              </Link>
            ))}
          </div>
          <div className="mt-6 flex flex-col gap-3 body-m text-fg-muted">
            <Link href="/account">Кабінет</Link>
            {UTIL_LINKS.map((l) => (
              <Link key={l.href} href={l.href}>{l.label}</Link>
            ))}
          </div>
          <div className="mt-6 flex items-center justify-between border-t border-line pt-4">
            <LangSwitch />
            <span className="flex flex-col items-end gap-1">
              <a href={COMPANY.phoneHref} className="body-s font-semibold tabular-nums">{COMPANY.phone}</a>
              <a href={COMPANY.phone2Href} className="body-s font-semibold tabular-nums">{COMPANY.phone2}</a>
            </span>
          </div>
        </nav>
      </div>
    </div>
  );
}

function SearchBox({ autoFocus }: { autoFocus?: boolean }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const h = (e: MouseEvent) => {
      if (box.current && !box.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, []);

  const term = q.trim();
  const motifs = term ? (Object.keys(MOTIFS) as MotifKey[]).filter((m) => MOTIFS[m].toLowerCase().includes(term.toLowerCase())) : [];
  const products = term ? PRODUCTS.filter((p) => matchesQuery(p, term)).slice(0, 4) : [];
  const total = term ? applyFilters(parseFilters({ q: term })).length : 0;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!term) return;
    setOpen(false);
    router.push(`/search?q=${encodeURIComponent(term)}`);
  };

  return (
    <div ref={box} className="relative">
      <form onSubmit={submit} role="search" className="flex h-11 items-center gap-2 rounded-full border border-line bg-surface pl-4 pr-1 focus-within:border-focus">
        <Icon name="search" size={18} className="text-fg-subtle" />
        <input
          value={q}
          autoFocus={autoFocus}
          onChange={(e) => {
            setQ(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          placeholder="Пошук курток і мотивів…"
          aria-label="Пошук"
          maxLength={80}
          className="min-w-0 flex-1 truncate bg-transparent body-s outline-none placeholder:text-fg-subtle"
        />
        <button className="btn btn-primary btn-s h-9 rounded-full">Знайти</button>
      </form>
      {open && term && (
        <div className="absolute inset-x-0 top-[calc(100%+8px)] z-50 rounded-m border border-line bg-surface p-4 shadow-[0_12px_32px_#1f1b1614]">
          {motifs.length > 0 && (
            <>
              <p className="label-s mb-2 text-fg-subtle">Мотиви</p>
              {motifs.map((m) => (
                <Link key={m} href={`/catalog?motif=${m}`} onClick={() => setOpen(false)} className="body-s flex h-9 items-center justify-between rounded-s px-2 hover:bg-surface-alt">
                  {MOTIFS[m]} <span className="caption text-fg-subtle">{countMotif(m)} моделей</span>
                </Link>
              ))}
              <div className="my-3 border-t border-line" />
            </>
          )}
          {products.length > 0 ? (
            <>
              <p className="label-s mb-2 text-fg-subtle">Товари</p>
              {products.map((p) => (
                <Link key={p.slug} href={`/product/${p.slug}`} onClick={() => setOpen(false)} className="flex items-center gap-3 rounded-s p-2 hover:bg-surface-alt">
                  <span className="h-14 w-11 shrink-0 overflow-hidden rounded-xs bg-surface-alt">
                    <ProductImage product={p} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="body-s block truncate">{p.name}</span>
                    <span className="caption text-fg-subtle">{p.embroidery}</span>
                  </span>
                  <span className="body-s font-semibold">{formatPrice(p.price)}</span>
                </Link>
              ))}
              <button onClick={submit} className="link-arrow mt-3 ml-2">
                Усі результати · {total} <Icon name="arrowRight" size={14} />
              </button>
            </>
          ) : (
            motifs.length === 0 && <p className="body-s text-fg-muted">Нічого не знайшли за «{term}». Спробуйте «кінь», «вовк» або «шерпа».</p>
          )}
        </div>
      )}
    </div>
  );
}
