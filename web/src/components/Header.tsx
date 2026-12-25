"use client";

import Link from "next/link";
import { COMPANY } from "@/lib/company";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useDialog } from "@/lib/useDialog";
import type { Product } from "@/lib/catalog";
import { useBump, usePresence } from "@/lib/usePresence";
import { FREE_SHIPPING_FROM, GENDERS, MODELS, MOTIFS, PRODUCTS, applyFilters, formatPrice, genderLabel, matchesQuery, modelLabel, motifLabel, parseFilters, ptext, type GenderKey, type ModelKey, type MotifKey } from "@/lib/catalog";
import { switchPath } from "@/lib/i18n";
import { useStore } from "@/lib/store";
import { useLang } from "./LangProvider";
import { Icon, Logo } from "./Icon";
import { MESSENGERS } from "./MessengerWidget";
import { GIFTS_ON } from "@/lib/gift-meta";
import { ProductCard, ProductImage } from "./ProductCard";

const UTIL_LINKS = [
  ...(GIFTS_ON ? [{ href: "/gift", label: { uk: "Сертифікати", en: "Gift cards" } }] : []),
  { href: "/delivery", label: { uk: "Доставка та оплата", en: "Delivery & payment" } },
  { href: "/returns", label: { uk: "Повернення та обмін", en: "Returns & exchanges" } },
  { href: "/faq", label: { uk: "Питання й відповіді", en: "FAQ" } },
  { href: "/about", label: { uk: "Про майстерню", en: "About the studio" } },
  { href: "/contacts", label: { uk: "Контакти", en: "Contacts" } },
];

function countMotif(m: MotifKey) {
  return PRODUCTS.filter((p) => p.motif === m).length;
}

export function Header() {
  const { count, setCartOpen, favorites, account, ready } = useStore();
  const { href, t } = useLang();
  const [menu, setMenu] = useState(false);
  const [cat, setCat] = useState<CatKey>("women");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Наведення: відкриваємо з короткою затримкою, закриваємо трохи пізніше — щоб меню не блимало, коли мишка перетинає щілину.
  const openCat = (k: CatKey, delay = 80) => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      setCat(k);
      setMenu(true);
    }, delay);
  };
  const closeMenu = (delay = 160) => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setMenu(false), delay);
  };
  const keepMenu = () => {
    if (timer.current) clearTimeout(timer.current);
  };
  useEffect(() => {
    if (!menu) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMenu(false);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [menu]);
  const [mobile, setMobile] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const pathname = usePathname();
  // Анімації: панелі живуть у DOM ще на час закриття; лічильники «підстрибують», коли число зросло.
  const menuP = usePresence(menu, 200);
  const mobileP = usePresence(mobile, 260);
  const searchP = usePresence(searchOpen, 200);
  const cartBump = useBump(count, ready);
  const favBump = useBump(favorites.length, ready);

  useEffect(() => {
    setMenu(false);
    setMobile(false);
    setSearchOpen(false);
  }, [pathname]);

  return (
    // Телефон: стрічка — один рядок 32 px і їде вгору разом зі сторінкою (top: -32px), липким лишається лише рядок 56 px.
    <header className="sticky -top-8 z-(--z-header) bg-bg lg:top-0" onMouseLeave={() => closeMenu()}>
      <div className="flex h-8 items-center justify-center bg-primary text-center text-on-primary lg:h-auto lg:py-2">
        <p className="label-s truncate px-4">
          {t({ uk: `Безкоштовна доставка від ${formatPrice(FREE_SHIPPING_FROM)}`, en: `Free delivery over ${formatPrice(FREE_SHIPPING_FROM)}` })}
          <span className="hidden sm:inline">{t({ uk: " · вишиваємо на замовлення від 21 дня", en: " · custom embroidery from 21 days" })}</span>
        </p>
      </div>
      <div className="hidden border-b border-line bg-surface lg:block">
        <div className="container-ws flex h-9 items-center justify-between caption text-fg-muted">
          <nav className="flex gap-4 whitespace-nowrap xl:gap-6">
            {UTIL_LINKS.map((l) => (
              <Link key={l.href} href={href(l.href)} className={`hover:text-fg ${l.href === "/gift" ? "hidden xl:inline" : ""}`}>{/* на 1024 рядок і так повний — сертифікати там у підвалі */}
                {t(l.label)}
              </Link>
            ))}
          </nav>
          <div className="flex items-center gap-4 whitespace-nowrap xl:gap-6">
            <LangSwitch />
            <span className="hidden xl:inline">10:00 – 19:00</span>
            <a href={COMPANY.phoneHref} className="font-bold tabular-nums text-fg transition-colors hover:text-accent">{COMPANY.phone}</a>
            <a href={COMPANY.phone2Href} className="font-bold tabular-nums text-fg transition-colors hover:text-accent">{COMPANY.phone2}</a>
          </div>
        </div>
      </div>

      <div className="border-b border-line">
        <div className="container-ws flex h-(--ws-header-bar-h) items-center gap-2 lg:grid lg:grid-cols-[1fr_auto_1fr] lg:gap-6">
          <div className="flex shrink-0 items-center lg:min-w-0">
            <button className="grid h-10 w-10 place-items-center lg:hidden" aria-label={t({ uk: "Меню", en: "Menu" })} onClick={() => setMobile(true)}>
              <Icon name="menu" size={22} />
            </button>
            <nav className="hidden items-center lg:flex" aria-label={t({ uk: "Категорії", en: "Categories" })}>
              {CATS.map((c) => (
                <Link
                  key={c.key}
                  href={href(c.href)}
                  className="nav-cat label-m flex h-11 items-center px-2.5 xl:px-3.5"
                  aria-expanded={menu && cat === c.key}
                  aria-haspopup="true"
                  onMouseEnter={() => openCat(c.key, menu ? 0 : 80)}
                  onFocus={() => openCat(c.key, 0)}
                >
                  {t(c.label)}
                </Link>
              ))}
            </nav>
          </div>
          <Link href={href("/")} aria-label={t({ uk: "TABUN — на головну", en: "TABUN — home" })} className="shrink-0 transition-opacity hover:opacity-70 lg:justify-self-center" onMouseEnter={() => closeMenu()}>
            <Logo />
          </Link>
          <div className="ml-auto flex min-w-0 items-center justify-end gap-3 lg:ml-0" onMouseEnter={() => closeMenu()}>
          <div className="hidden w-full max-w-[300px] xl:block">
            <SearchBox />
          </div>
          <div className="flex shrink-0 items-center gap-1">
            <button className="head-icon grid h-10 w-10 place-items-center xl:hidden" aria-label={t({ uk: "Пошук", en: "Search" })} onClick={() => setSearchOpen(true)}>
              <Icon name="search" size={22} />
            </button>
            <Link href={href("/account")} className="head-icon relative hidden h-10 w-10 place-items-center lg:grid" aria-label={account ? t({ uk: "Кабінет (ви увійшли)", en: "Account (signed in)" }) : t({ uk: "Кабінет", en: "Account" })}>
              <Icon name="user" size={22} />
              {account && <span className="absolute right-2 top-2 size-2 rounded-full bg-success ring-2 ring-bg" />}
            </Link>
            <Link href={href("/favorites")} className="head-icon relative grid h-10 w-10 place-items-center" aria-label={t({ uk: "Обране", en: "Favourites" }) + (favorites.length ? t({ uk: `, товарів: ${favorites.length}`, en: `, items: ${favorites.length}` }) : "")}>
              <Icon name="heart" size={22} />
              {favorites.length > 0 && (
                <span key={favBump} className={`counter absolute right-0.5 top-0.5 bg-primary ${favBump ? "anim-bump" : ""}`}>{favorites.length}</span>
              )}
            </Link>
            <button className="head-icon relative grid h-10 w-10 place-items-center" aria-label={t({ uk: `Кошик, товарів: ${count}`, en: `Bag, items: ${count}` })} onClick={() => setCartOpen(true)}>
              <Icon name="bag" size={22} />
              {count > 0 && (
                <span key={cartBump} className={`counter absolute right-0.5 top-0.5 bg-accent ${cartBump ? "anim-bump" : ""}`}>
                  {count}
                </span>
              )}
            </button>
          </div>
          </div>
        </div>
      </div>

      {menuP.mounted && <CatalogMenu cat={cat} state={menuP.state} onClose={() => setMenu(false)} onKeep={keepMenu} onLeave={() => closeMenu()} />}
      {mobileP.mounted && <MobileMenu state={mobileP.state} onClose={() => setMobile(false)} />}
      {searchP.mounted && <MobileSearch state={searchP.state} onClose={() => setSearchOpen(false)} />}
    </header>
  );
}

type PanelState = "open" | "closing";

function MobileSearch({ onClose, state }: { onClose: () => void; state: PanelState }) {
  const ref = useDialog<HTMLDivElement>(state === "open", onClose);
  const { t } = useLang();
  return (
        <div ref={ref} role="dialog" aria-modal="true" aria-label={t({ uk: "Пошук", en: "Search" })} data-state={state} className="anim-dropdown fixed inset-0 z-(--z-drawer) bg-bg p-4 lg:hidden">
          <div className="flex items-center gap-2">
            <div className="flex-1">
              <SearchBox autoFocus />
            </div>
            <button className="grid h-11 w-11 place-items-center" aria-label={t({ uk: "Закрити пошук", en: "Close search" })} onClick={onClose}>
              <Icon name="close" size={22} />
            </button>
          </div>
        </div>
  );
}

// UA | EN — та сама сторінка іншою мовою (з параметрами адреси).
function LangSwitch() {
  const { lang } = useLang();
  const pathname = usePathname();
  const [qs, setQs] = useState("");
  useEffect(() => setQs(window.location.search), [pathname]);
  const item = (to: "uk" | "en", label: string) =>
    lang === to ? (
      <span className="font-bold text-fg" aria-current="true">{label}</span>
    ) : (
      <a href={switchPath(pathname, to) + qs} hrefLang={to} lang={to} className="text-fg-subtle hover:text-fg">{label}</a>
    );
  return (
    <span className="flex items-center gap-2 caption" aria-label={lang === "en" ? "Language" : "Мова"}>
      {item("uk", "UA")}
      <span className="text-line-strong" aria-hidden>|</span>
      {item("en", "EN")}
    </span>
  );
}

type CatKey = "women" | "men" | "warm" | "motifs";
type Tx = { uk: string; en: string };

// Чотири категорії шапки замість кнопки «Каталог» (рішення власника 25.12, референс Alan Paine). Унісекс входить і до жіночих, і до чоловічих.
const CATS: { key: CatKey; label: Tx; href: string }[] = [
  { key: "women", label: { uk: "Жінкам", en: "Women" }, href: "/catalog?gender=zhinochi,uniseks" },
  { key: "men", label: { uk: "Чоловікам", en: "Men" }, href: "/catalog?gender=cholovichi,uniseks" },
  { key: "warm", label: { uk: "Утеплені", en: "Lined" }, href: "/catalog?insulated=1" },
  { key: "motifs", label: { uk: "Мотиви", en: "Motifs" }, href: "/catalog" },
];

type MenuLink = { label: string; href: string; count?: number; accent?: boolean };
type MenuCol = { title: string; links: MenuLink[] };

function menuData(cat: CatKey, lang: "uk" | "en", t: (x: Tx) => string): { cols: MenuCol[]; picks: Product[] } {
  const byNew = (list: Product[]) => [...list].sort((a, b) => Number(!!b.isNew) - Number(!!a.isNew));
  const motifCol = (pool: Product[], q: string): MenuCol => ({
    title: t({ uk: "Мотив вишивки", en: "Embroidery motif" }),
    links: (Object.keys(MOTIFS) as MotifKey[])
      .map((m) => ({ label: motifLabel(m, lang), href: `/catalog?${q}${q ? "&" : ""}motif=${m}`, count: pool.filter((p) => p.motif === m).length }))
      .filter((l) => l.count > 0),
  });
  if (cat === "women" || cat === "men") {
    const g: GenderKey = cat === "women" ? "zhinochi" : "cholovichi";
    const q = `gender=${g},uniseks`;
    const pool = PRODUCTS.filter((p) => p.gender === g || p.gender === "uniseks");
    return {
      cols: [
        {
          title: cat === "women" ? t({ uk: "Жіночі куртки", en: "Women's jackets" }) : t({ uk: "Чоловічі куртки", en: "Men's jackets" }),
          links: [
            { label: t({ uk: "Усі моделі", en: "All styles" }), href: `/catalog?${q}`, count: pool.length },
            ...(Object.keys(MODELS) as ModelKey[]).map((m) => ({ label: modelLabel(m, lang), href: `/catalog?${q}&model=${m}`, count: pool.filter((p) => p.model === m).length })).filter((l) => l.count > 0),
            { label: t({ uk: "Новинки", en: "New in" }), href: `/catalog?${q}&sort=new` },
          ],
        },
        motifCol(pool, q),
      ],
      picks: byNew(pool).slice(0, 2),
    };
  }
  if (cat === "warm") {
    const pool = PRODUCTS.filter((p) => p.insulated);
    return {
      cols: [
        {
          title: t({ uk: "Утеплені й шерпа", en: "Lined & sherpa" }),
          links: [
            { label: t({ uk: "Усі утеплені", en: "All lined" }), href: "/catalog?insulated=1", count: pool.length },
            { label: t({ uk: "Жіночі", en: "Women's" }), href: "/catalog?insulated=1&gender=zhinochi,uniseks", count: pool.filter((p) => p.gender !== "cholovichi").length },
            { label: t({ uk: "Чоловічі", en: "Men's" }), href: "/catalog?insulated=1&gender=cholovichi,uniseks", count: pool.filter((p) => p.gender !== "zhinochi").length },
          ],
        },
        motifCol(pool, "insulated=1"),
      ],
      picks: byNew(pool).slice(0, 2),
    };
  }
  const seen = new Set<string>();
  const picks = byNew(PRODUCTS).filter((p) => (seen.has(p.motif) ? false : (seen.add(p.motif), true))).slice(0, 2);
  return {
    cols: [
      motifCol(PRODUCTS, ""),
      {
        title: t({ uk: "Ще", en: "More" }),
        links: [
          { label: t({ uk: "Нові вишивки", en: "New embroidery" }), href: "/catalog?sort=new" },
          { label: t({ uk: "Весь каталог", en: "Shop all" }), href: "/catalog", count: PRODUCTS.length },
          { label: t({ uk: "Вишивка на замовлення", en: "Custom embroidery" }), href: "/custom", accent: true },
        ],
      },
    ],
    picks,
  };
}

function CatalogMenu({ cat, onClose, onKeep, onLeave, state }: { cat: CatKey; onClose: () => void; onKeep: () => void; onLeave: () => void; state: PanelState }) {
  const { lang, href, t } = useLang();
  const { cols, picks } = menuData(cat, lang, t);
  const label = CATS.find((c) => c.key === cat)!.label;
  return (
    <>
      <div data-state={state} className="anim-overlay fixed inset-0 top-(--ws-header-h) z-30 bg-[var(--ws-overlay)]" onClick={onClose} onMouseEnter={onLeave} />
      <div
        role="region"
        aria-label={t(label)}
        data-state={state}
        onMouseEnter={onKeep}
        className={`anim-dropdown absolute inset-x-0 z-40 border-b border-line bg-surface shadow-(--ws-shadow-m) ${state === "closing" ? "pointer-events-none" : ""}`}
      >
        <div key={cat} className="anim-fade container-ws grid grid-cols-[1fr_1fr_minmax(0,2fr)] gap-10 py-8">
          {cols.map((col) => (
            <div key={col.title}>
              <p className="label-s mb-3 px-3 text-fg-subtle">{col.title}</p>
              <ul className="space-y-0.5">
                {col.links.map((l) => (
                  <li key={l.href}>
                    <Link href={href(l.href)} onClick={onClose} className={`body-m flex h-10 items-center justify-between rounded-s px-3 ${l.accent ? "text-accent hover:bg-accent-soft" : "hover:bg-surface-alt"}`}>
                      {l.label} {l.count !== undefined && <span className="caption text-fg-subtle">{l.count}</span>}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
          <div className="grid grid-cols-2 gap-4" onClickCapture={(e) => (e.target as HTMLElement).closest("a") && onClose()}>
            {picks.map((p) => (
              <ProductCard key={p.slug} product={p} reveal={false} />
            ))}
          </div>
        </div>
      </div>
    </>
  );
}

function MobileMenu({ onClose, state }: { onClose: () => void; state: PanelState }) {
  const ref = useDialog<HTMLDivElement>(state === "open", onClose);
  const { lang, href, t } = useLang();
  return (
    <div className={`fixed inset-0 z-(--z-drawer) lg:hidden ${state === "closing" ? "pointer-events-none" : ""}`} role="dialog" aria-modal="true" aria-label={t({ uk: "Меню", en: "Menu" })}>
      <div data-state={state} className="anim-overlay absolute inset-0 bg-[var(--ws-overlay)]" onClick={onClose} />
      <div ref={ref} data-state={state} className="anim-drawer-left absolute inset-y-0 left-0 flex w-[88%] max-w-[360px] flex-col overflow-y-auto bg-surface shadow-(--ws-shadow-drawer-l)">
        <div className="flex h-14 items-center justify-between border-b border-line px-4">
          <Logo />
          <button className="grid h-10 w-10 place-items-center" aria-label={t({ uk: "Закрити меню", en: "Close menu" })} onClick={onClose}>
            <Icon name="close" size={22} />
          </button>
        </div>
        <nav className="flex flex-col px-4 py-3">
          <Link href={href("/catalog")} className="body-l flex h-12 items-center justify-between border-b border-line font-bold">
            {t({ uk: "Весь каталог", en: "Shop all" })} <span className="caption text-fg-subtle">{PRODUCTS.length}</span>
          </Link>
          {(Object.keys(GENDERS) as GenderKey[]).map((g) => (
            <Link key={g} href={href(`/catalog?gender=${g}`)} className="body-l flex h-12 items-center justify-between border-b border-line">
              {genderLabel(g, lang)} <Icon name="chevronRight" size={18} />
            </Link>
          ))}
          <Link href={href("/catalog?insulated=1")} className="body-l flex h-12 items-center border-b border-line">{t({ uk: "Утеплені й шерпа", en: "Lined & sherpa" })}</Link>
          <Link href={href("/custom")} className="body-l flex h-12 items-center border-b border-line text-accent">{t({ uk: "Вишивка на замовлення", en: "Custom embroidery" })}</Link>
          {GIFTS_ON && <Link href={href("/gift")} className="body-l flex h-12 items-center gap-2 border-b border-line"><Icon name="gift" size={18} />{t({ uk: "Подарунковий сертифікат", en: "Gift cards" })}</Link>}
          <p className="label-s mt-6 mb-2 text-fg-subtle">{t({ uk: "Мотиви вишивки", en: "Embroidery motifs" })}</p>
          <div className="flex flex-wrap gap-2">
            {(Object.keys(MOTIFS) as MotifKey[]).map((m) => (
              <Link key={m} href={href(`/catalog?motif=${m}`)} className="body-s rounded-s border border-line px-3 py-1.5">
                {motifLabel(m, lang)}
              </Link>
            ))}
          </div>
          <div className="mt-6 flex flex-col gap-3 body-m text-fg-muted">
            <Link href={href("/account")}>{t({ uk: "Кабінет", en: "Account" })}</Link>
            <Link href={href("/track")}>{t({ uk: "Відстежити замовлення", en: "Track your order" })}</Link>
            {UTIL_LINKS.filter((l) => l.href !== "/gift").map((l) => (
              <Link key={l.href} href={href(l.href)}>{t(l.label)}</Link>
            ))}
          </div>
          <div className="mt-6">
            <p className="label-s mb-2 text-fg-subtle">{t({ uk: "Написати нам", en: "Message us" })}</p>
            <div className="flex gap-2">
              {MESSENGERS.map((m) => (
                <a key={m.key} href={m.href} {...(m.blank ? { target: "_blank", rel: "noopener noreferrer" } : {})} aria-label={m.label} title={m.label}
                  className="grid h-11 w-11 place-items-center rounded-full bg-primary text-on-primary transition-colors hover:bg-primary-hover">
                  <Icon name={m.key} size={20} strokeWidth={1.8} />
                </a>
              ))}
            </div>
          </div>
          <div className="mt-6 flex items-center justify-between border-t border-line pt-4">
            <LangSwitch />
            <span className="flex flex-col items-end gap-1">
              <a href={COMPANY.phoneHref} className="body-s font-bold tabular-nums">{COMPANY.phone}</a>
              <a href={COMPANY.phone2Href} className="body-s font-bold tabular-nums">{COMPANY.phone2}</a>
            </span>
          </div>
        </nav>
      </div>
    </div>
  );
}

function SearchBox({ autoFocus }: { autoFocus?: boolean }) {
  const router = useRouter();
  const { lang, href, t } = useLang();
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
  const motifs = term ? (Object.keys(MOTIFS) as MotifKey[]).filter((m) => motifLabel(m, lang).toLowerCase().includes(term.toLowerCase())) : [];
  const products = term ? PRODUCTS.filter((p) => matchesQuery(p, term)).slice(0, 4) : [];
  const total = term ? applyFilters(parseFilters({ q: term })).length : 0;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!term) return;
    setOpen(false);
    router.push(href(`/search?q=${encodeURIComponent(term)}`));
  };

  return (
    <div ref={box} className="relative">
      <form onSubmit={submit} role="search" className="search-box flex h-11 items-center gap-1 rounded-s border border-line bg-surface pl-3 pr-1">
        <input
          value={q}
          autoFocus={autoFocus}
          onChange={(e) => {
            setQ(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          placeholder={t({ uk: "Пошук курток і мотивів…", en: "Search jackets and motifs…" })}
          aria-label={t({ uk: "Пошук", en: "Search" })}
          maxLength={80}
          className="search-box__input min-w-0 flex-1 truncate bg-transparent body-s placeholder:text-fg-subtle max-lg:text-[16px]"
        />
        <button className="search-box__btn grid h-9 w-9 shrink-0 place-items-center" aria-label={t({ uk: "Знайти", en: "Search" })}>
          <Icon name="search" size={18} />
        </button>
      </form>
      {open && term && (
        <div className="anim-dropdown absolute inset-x-0 top-[calc(100%+8px)] z-50 rounded-m border border-line bg-surface p-4 shadow-(--ws-shadow-m)">
          {motifs.length > 0 && (
            <>
              <p className="label-s mb-2 text-fg-subtle">{t({ uk: "Мотиви", en: "Motifs" })}</p>
              {motifs.map((m) => (
                <Link key={m} href={href(`/catalog?motif=${m}`)} onClick={() => setOpen(false)} className="body-s flex h-9 items-center justify-between rounded-s px-2 hover:bg-surface-alt">
                  {motifLabel(m, lang)} <span className="caption text-fg-subtle">{t({ uk: `${countMotif(m)} моделей`, en: `${countMotif(m)} styles` })}</span>
                </Link>
              ))}
              <div className="my-3 border-t border-line" />
            </>
          )}
          {products.length > 0 ? (
            <>
              <p className="label-s mb-2 text-fg-subtle">{t({ uk: "Товари", en: "Products" })}</p>
              {products.map((p) => {
                const tx = ptext(p, lang);
                return (
                  <Link key={p.slug} href={href(`/product/${p.slug}`)} onClick={() => setOpen(false)} className="flex items-center gap-3 rounded-s p-2 hover:bg-surface-alt">
                    <span className="h-14 w-11 shrink-0 overflow-hidden rounded-xs bg-surface-alt">
                      <ProductImage product={p} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="body-s block truncate">{tx.name}</span>
                      <span className="caption text-fg-subtle">{tx.embroidery}</span>
                    </span>
                    <span className="body-s font-bold">{formatPrice(p.price)}</span>
                  </Link>
                );
              })}
              <button onClick={submit} className="link-arrow mt-3 ml-2">
                {t({ uk: "Усі результати", en: "All results" })} · {total} <Icon name="arrowRight" size={14} />
              </button>
            </>
          ) : (
            motifs.length === 0 && <p className="body-s text-fg-muted">{t({ uk: `Нічого не знайшли за «${term}». Спробуйте «кінь», «вовк» або «шерпа».`, en: `Nothing found for “${term}”. Try “horse”, “wolf” or “sherpa”.` })}</p>
          )}
        </div>
      )}
    </div>
  );
}
