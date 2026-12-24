"use client";

import Link from "next/link";
import { COMPANY } from "@/lib/company";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useDialog } from "@/lib/useDialog";
import { useBump, usePresence } from "@/lib/usePresence";
import { FREE_SHIPPING_FROM, GENDERS, MODELS, MOTIFS, PRODUCTS, applyFilters, formatPrice, genderLabel, matchesQuery, modelLabel, motifLabel, parseFilters, ptext, type GenderKey, type ModelKey, type MotifKey } from "@/lib/catalog";
import { switchPath } from "@/lib/i18n";
import { useStore } from "@/lib/store";
import { useLang } from "./LangProvider";
import { Icon, Logo } from "./Icon";
import { ProductImage } from "./ProductCard";

const UTIL_LINKS = [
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
    <header className="sticky top-0 z-40 bg-bg">
      <div className="bg-primary py-2 text-center text-on-primary">
        <p className="label-s px-4">
          {t({ uk: `Безкоштовна доставка від ${formatPrice(FREE_SHIPPING_FROM)} · вишиваємо на замовлення від 21 дня`, en: `Free delivery over ${formatPrice(FREE_SHIPPING_FROM)} · custom embroidery from 21 days` })}
        </p>
      </div>
      <div className="hidden border-b border-line bg-surface lg:block">
        <div className="container-ws flex h-9 items-center justify-between caption text-fg-muted">
          <nav className="flex gap-6">
            {UTIL_LINKS.map((l) => (
              <Link key={l.href} href={href(l.href)} className="hover:text-fg">
                {t(l.label)}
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
          <button className="grid h-10 w-10 place-items-center lg:hidden" aria-label={t({ uk: "Меню", en: "Menu" })} onClick={() => setMobile(true)}>
            <Icon name="menu" size={24} />
          </button>
          <Link href={href("/")} aria-label={t({ uk: "TABUN — на головну", en: "TABUN — home" })} className="shrink-0">
            <Logo />
          </Link>
          <button
            className={`btn btn-secondary btn-s ml-4 hidden lg:inline-flex ${menu ? "bg-surface-alt" : ""}`}
            aria-expanded={menu}
            onClick={() => setMenu((v) => !v)}
          >
            <Icon key={menu ? "close" : "grid"} name={menu ? "close" : "grid"} size={16} className="anim-fade" /> {t({ uk: "Каталог", en: "Shop" })}
          </button>
          <div className="hidden flex-1 lg:block">
            <SearchBox />
          </div>
          <div className="ml-auto flex items-center gap-1 lg:ml-0">
            <button className="grid h-10 w-10 place-items-center lg:hidden" aria-label={t({ uk: "Пошук", en: "Search" })} onClick={() => setSearchOpen(true)}>
              <Icon name="search" size={22} />
            </button>
            <Link href={href("/account")} className="relative hidden h-10 w-10 place-items-center lg:grid" aria-label={account ? t({ uk: "Кабінет (ви увійшли)", en: "Account (signed in)" }) : t({ uk: "Кабінет", en: "Account" })}>
              <Icon name="user" size={22} />
              {account && <span className="absolute right-2 top-2 size-2 rounded-full bg-success ring-2 ring-bg" />}
            </Link>
            <Link href={href("/favorites")} className="relative grid h-10 w-10 place-items-center" aria-label={t({ uk: "Обране", en: "Favourites" }) + (favorites.length ? t({ uk: `, товарів: ${favorites.length}`, en: `, items: ${favorites.length}` }) : "")}>
              <Icon name="heart" size={22} />
              {favorites.length > 0 && (
                <span key={favBump} className={`absolute right-0.5 top-0.5 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-primary px-1 text-[11px] font-semibold text-surface ${favBump ? "anim-bump" : ""}`}>{favorites.length}</span>
              )}
            </Link>
            <button className="relative grid h-10 w-10 place-items-center" aria-label={t({ uk: `Кошик, товарів: ${count}`, en: `Bag, items: ${count}` })} onClick={() => setCartOpen(true)}>
              <Icon name="bag" size={22} />
              {count > 0 && (
                <span key={cartBump} className={`absolute right-0.5 top-0.5 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-accent px-1 text-[11px] font-semibold text-surface ${cartBump ? "anim-bump" : ""}`}>
                  {count}
                </span>
              )}
            </button>
          </div>
        </div>
      </div>

      {menuP.mounted && <CatalogMenu state={menuP.state} onClose={() => setMenu(false)} />}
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
        <div ref={ref} role="dialog" aria-modal="true" aria-label={t({ uk: "Пошук", en: "Search" })} data-state={state} className="anim-dropdown fixed inset-0 z-50 bg-bg p-4 lg:hidden">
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
      <span className="font-semibold text-fg" aria-current="true">{label}</span>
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

function CatalogMenu({ onClose, state }: { onClose: () => void; state: PanelState }) {
  const ref = useDialog<HTMLDivElement>(state === "open", onClose, { lockScroll: false });
  const { lang, href, t } = useLang();
  const women = PRODUCTS.filter((p) => p.gender === "zhinochi");
  return (
    <>
      <div data-state={state} className="anim-overlay fixed inset-0 top-[calc(var(--ws-header-h)+72px)] z-30 bg-[var(--ws-overlay)]" onClick={onClose} />
      <div ref={ref} role="dialog" aria-label={t({ uk: "Меню каталогу", en: "Shop menu" })} data-state={state} className={`anim-dropdown absolute inset-x-0 z-40 border-b border-line bg-surface shadow-[0_12px_32px_#1f1b1614] ${state === "closing" ? "pointer-events-none" : ""}`}>
        <div className="container-ws grid grid-cols-[260px_1fr_1fr] gap-10 py-8">
          <nav className="flex flex-col border-r border-line pr-6">
            {(Object.keys(GENDERS) as GenderKey[]).map((g, i) => (
              <Link key={g} href={href(`/catalog?gender=${g}`)} className={`body-m flex h-11 items-center justify-between rounded-s px-3 hover:bg-surface-alt ${i === 0 ? "bg-surface-alt font-semibold" : ""}`}>
                {genderLabel(g, lang)} <Icon name="chevronRight" size={16} />
              </Link>
            ))}
            <Link href={href("/catalog?insulated=1")} className="body-m flex h-11 items-center rounded-s px-3 hover:bg-surface-alt">{t({ uk: "Утеплені й шерпа", en: "Lined & sherpa" })}</Link>
            <Link href={href("/catalog?sort=new")} className="body-m flex h-11 items-center rounded-s px-3 hover:bg-surface-alt">{t({ uk: "Нові вишивки", en: "New embroidery" })}</Link>
            <div className="my-3 border-t border-line" />
            <Link href={href("/custom")} className="body-m flex h-11 items-center rounded-s px-3 text-accent hover:bg-accent-soft">{t({ uk: "Вишивка на замовлення", en: "Custom embroidery" })}</Link>
            <Link href={href("/catalog")} className="label-m mt-3 px-3 underline-offset-4 hover:underline">{t({ uk: "Весь каталог", en: "Shop all" })} · {PRODUCTS.length}</Link>
          </nav>
          <div>
            <p className="label-s mb-4 text-fg-subtle">{t({ uk: "Мотив вишивки", en: "Embroidery motif" })}</p>
            <ul className="space-y-1">
              {(Object.keys(MOTIFS) as MotifKey[]).map((m) => (
                <li key={m}>
                  <Link href={href(`/catalog?motif=${m}`)} className="body-m flex h-10 items-center justify-between rounded-s px-3 hover:bg-surface-alt">
                    {motifLabel(m, lang)} <span className="caption text-fg-subtle">{countMotif(m)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <p className="label-s mb-4 text-fg-subtle">{t({ uk: "Жіночі куртки · моделі", en: "Women's jackets · styles" })}</p>
            <ul className="space-y-1">
              {(Object.keys(MODELS) as ModelKey[]).map((m) => (
                <li key={m}>
                  <Link href={href(`/catalog?gender=zhinochi&model=${m}`)} className="body-m flex h-10 items-center justify-between rounded-s px-3 hover:bg-surface-alt">
                    {modelLabel(m, lang)} <span className="caption text-fg-subtle">{women.filter((p) => p.model === m).length}</span>
                  </Link>
                </li>
              ))}
            </ul>
            <Link href={href("/catalog?gender=zhinochi")} className="link-arrow mt-4 ml-3">
              {t({ uk: `Дивитись всі ${women.length}`, en: `View all ${women.length}` })} <Icon name="arrowRight" size={14} />
            </Link>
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
    <div className={`fixed inset-0 z-50 lg:hidden ${state === "closing" ? "pointer-events-none" : ""}`} role="dialog" aria-modal="true" aria-label={t({ uk: "Меню", en: "Menu" })}>
      <div data-state={state} className="anim-overlay absolute inset-0 bg-[var(--ws-overlay)]" onClick={onClose} />
      <div ref={ref} data-state={state} className="anim-drawer-left absolute inset-y-0 left-0 flex w-[88%] max-w-[360px] flex-col overflow-y-auto bg-surface shadow-[12px_0_32px_#1f1b161f]">
        <div className="flex h-14 items-center justify-between border-b border-line px-4">
          <Logo />
          <button className="grid h-10 w-10 place-items-center" aria-label={t({ uk: "Закрити меню", en: "Close menu" })} onClick={onClose}>
            <Icon name="close" size={22} />
          </button>
        </div>
        <nav className="flex flex-col px-4 py-3">
          <Link href={href("/catalog")} className="body-l flex h-12 items-center justify-between border-b border-line font-semibold">
            {t({ uk: "Весь каталог", en: "Shop all" })} <span className="caption text-fg-subtle">{PRODUCTS.length}</span>
          </Link>
          {(Object.keys(GENDERS) as GenderKey[]).map((g) => (
            <Link key={g} href={href(`/catalog?gender=${g}`)} className="body-l flex h-12 items-center justify-between border-b border-line">
              {genderLabel(g, lang)} <Icon name="chevronRight" size={16} />
            </Link>
          ))}
          <Link href={href("/catalog?insulated=1")} className="body-l flex h-12 items-center border-b border-line">{t({ uk: "Утеплені й шерпа", en: "Lined & sherpa" })}</Link>
          <Link href={href("/custom")} className="body-l flex h-12 items-center border-b border-line text-accent">{t({ uk: "Вишивка на замовлення", en: "Custom embroidery" })}</Link>
          <p className="label-s mt-6 mb-2 text-fg-subtle">{t({ uk: "Мотиви вишивки", en: "Embroidery motifs" })}</p>
          <div className="flex flex-wrap gap-2">
            {(Object.keys(MOTIFS) as MotifKey[]).map((m) => (
              <Link key={m} href={href(`/catalog?motif=${m}`)} className="body-s rounded-full border border-line px-3 py-1.5">
                {motifLabel(m, lang)}
              </Link>
            ))}
          </div>
          <div className="mt-6 flex flex-col gap-3 body-m text-fg-muted">
            <Link href={href("/account")}>{t({ uk: "Кабінет", en: "Account" })}</Link>
            {UTIL_LINKS.map((l) => (
              <Link key={l.href} href={href(l.href)}>{t(l.label)}</Link>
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
          placeholder={t({ uk: "Пошук курток і мотивів…", en: "Search jackets and motifs…" })}
          aria-label={t({ uk: "Пошук", en: "Search" })}
          maxLength={80}
          className="min-w-0 flex-1 truncate bg-transparent body-s outline-none placeholder:text-fg-subtle"
        />
        <button className="btn btn-primary btn-s h-9 rounded-full">{t({ uk: "Знайти", en: "Search" })}</button>
      </form>
      {open && term && (
        <div className="anim-dropdown absolute inset-x-0 top-[calc(100%+8px)] z-50 rounded-m border border-line bg-surface p-4 shadow-[0_12px_32px_#1f1b1614]">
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
                    <span className="body-s font-semibold">{formatPrice(p.price)}</span>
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
