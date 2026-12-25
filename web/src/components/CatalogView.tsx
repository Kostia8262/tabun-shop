"use client";

import { useStore } from "@/lib/store";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { useDialog } from "@/lib/useDialog";
import { usePresence } from "@/lib/usePresence";
import {
  DENIMS, GENDERS, MODELS, MOTIFS, SIZES, SORTS, SORTS_EN,
  denimLabel, genderLabel, modelLabel, motifLabel,
  applyFilters, countBy, countSize, parseFilters,
  type Filters, type SortKey,
} from "@/lib/catalog";
import { ProductGrid } from "./ProductCard";
import { Icon } from "./Icon";
import { useLang } from "./LangProvider";
import { PageHead } from "./PageHead";
import { EmptyState } from "./EmptyState";
import type { Lang } from "@/lib/i18n";

const PER_PAGE = 12;
type ListKey = "size" | "motif" | "model" | "gender" | "denim";

const T = {
  uk: {
    insulatedChip: "Утеплені", restockChip: "Знову в наявності", availability: "Наявність", filters: "Фільтри", resetAll: "Скинути все", removeFilter: "Прибрати фільтр",
    size: "Розмір", price: "Ціна, ₴", from: "від 4 400", to: "до 6 600", priceFrom: "Ціна від", priceTo: "Ціна до",
    motif: "Мотив", gender: "Для кого", denim: "Колір деніму", model: "Модель", insulation: "Утеплення", insulatedAll: "Утеплені й шерпа",
    search: "Пошук", catalog: "Каталог", sort: "Сортування",
    nothingFor: (q: string) => `За «${q}» нічого не знайшли`, nothing: "Нічого не знайшли за цими фільтрами",
    nothingHint: "Приберіть частину фільтрів або подивіться весь каталог. Розміру немає — напишіть нам, підкажемо, коли буде.",
    resetFilters: "Скинути фільтри", allCatalog: "Весь каталог", pages: "Сторінки", close: "Закрити", show: "Показати",
  },
  en: {
    insulatedChip: "Insulated", restockChip: "Back in stock", availability: "Availability", filters: "Filters", resetAll: "Clear all", removeFilter: "Remove filter",
    size: "Size", price: "Price, ₴", from: "from 4,400", to: "to 6,600", priceFrom: "Price from", priceTo: "Price to",
    motif: "Motif", gender: "For", denim: "Denim colour", model: "Style", insulation: "Insulation", insulatedAll: "Insulated & sherpa",
    search: "Search", catalog: "Catalogue", sort: "Sort by",
    nothingFor: (q: string) => `Nothing found for “${q}”`, nothing: "Nothing matches these filters",
    nothingHint: "Remove a few filters or browse the whole catalogue. Your size is missing? Message us and we'll tell you when it's back.",
    resetFilters: "Clear filters", allCatalog: "Whole catalogue", pages: "Pages", close: "Close", show: "Show",
  },
};
const itemsWord = (n: number, lang: Lang) => (lang === "en" ? (n === 1 ? "item" : "items") : plural(n, "товар", "товари", "товарів"));

function useFilters() {
  const sp = useSearchParams();
  const router = useRouter();
  const pathname = usePathname().replace(/^\/uk(?=\/|$)/, "") || "/"; // після rewrite у SSR тут може бути внутрішній /uk
  const obj: Record<string, string> = {};
  sp.forEach((v, k) => (obj[k] = v));
  const f = parseFilters(obj);
  const page = Math.max(1, Number(sp.get("page")) || 1);

  const push = (mut: (p: URLSearchParams) => void) => {
    const p = new URLSearchParams(sp.toString());
    p.delete("page");
    mut(p);
    const s = p.toString();
    router.replace(s ? `${pathname}?${s}` : pathname, { scroll: false });
  };
  const toggle = (key: ListKey, value: string) =>
    push((p) => {
      const cur = (p.get(key) || "").split(",").filter(Boolean);
      const next = cur.includes(value) ? cur.filter((x) => x !== value) : [...cur, value];
      if (next.length) p.set(key, next.join(","));
      else p.delete(key);
    });
  const set = (key: string, value?: string) => push((p) => (value ? p.set(key, value) : p.delete(key)));
  const setMany = (vals: Record<string, string | undefined>) =>
    push((p) => Object.entries(vals).forEach(([k, v]) => (v ? p.set(k, v) : p.delete(k))));
  const reset = () => push((p) => ["size", "motif", "model", "gender", "denim", "insulated", "restocked", "min", "max"].forEach((k) => p.delete(k)));
  return { f, page, toggle, set, setMany, reset, sp };
}

function activeChips(f: Filters, lang: Lang) {
  const chips: { key: ListKey | "insulated" | "restocked" | "price"; value: string; label: string }[] = [];
  f.size.forEach((v) => chips.push({ key: "size", value: v, label: v }));
  f.motif.forEach((v) => chips.push({ key: "motif", value: v, label: motifLabel(v, lang) }));
  f.model.forEach((v) => chips.push({ key: "model", value: v, label: modelLabel(v, lang) }));
  f.gender.forEach((v) => chips.push({ key: "gender", value: v, label: genderLabel(v, lang) }));
  f.denim.forEach((v) => chips.push({ key: "denim", value: v, label: denimLabel(v, lang) }));
  if (f.insulated) chips.push({ key: "insulated", value: "1", label: T[lang].insulatedChip });
  if (f.restocked) chips.push({ key: "restocked", value: "1", label: T[lang].restockChip });
  if (f.min || f.max) chips.push({ key: "price", value: "", label: `${f.min ?? 0}–${f.max ?? "∞"} ₴` });
  return chips;
}

function Group({ title, count, children, open: initial = true }: { title: string; count?: number; children: React.ReactNode; open?: boolean }) {
  const [open, setOpen] = useState(initial);
  return (
    <div className="border-b border-line py-4">
      <button className="flex w-full items-center justify-between body-s font-bold transition-colors hover:text-accent" aria-expanded={open} onClick={() => setOpen(!open)}>
        <span>{title}{count ? <span className="caption ml-1 font-normal text-fg-subtle">({count})</span> : null}</span>
        <Icon name={open ? "minus" : "plus"} size={18} />
      </button>
      {open && <div className="acc-body mt-3 space-y-1">{children}</div>}
    </div>
  );
}

function Check({ checked, onChange, label, count }: { checked: boolean; onChange: () => void; label: React.ReactNode; count: number }) {
  const disabled = count === 0 && !checked;
  return (
    <label className={`flex h-9 cursor-pointer items-center gap-3 body-s ${disabled ? "text-disabled-fg" : ""}`}>
      <input type="checkbox" checked={checked} onChange={onChange} disabled={disabled} className="h-[18px] w-[18px] accent-[var(--ws-primary)]" />
      <span className="flex-1">{label}</span>
      <span className="caption text-fg-subtle">({count})</span>
    </label>
  );
}

function FilterPanel() {
  const { f, toggle, set, setMany, reset } = useFilters();
  const { lang } = useLang();
  const t = T[lang];
  const chips = activeChips(f, lang);
  const [min, setMin] = useState(f.min ? String(f.min) : "");
  const [max, setMax] = useState(f.max ? String(f.max) : "");
  const applyPrice = () => {
    const n = (v: string) => (v && Number(v) > 0 ? String(Math.round(Number(v))) : undefined);
    if (min && max && Number(min) > Number(max)) {
      setMin(max);
      setMax(min);
      setMany({ min: n(max), max: n(min) });
      return;
    }
    if (n(min) !== (f.min ? String(f.min) : undefined) || n(max) !== (f.max ? String(f.max) : undefined)) setMany({ min: n(min), max: n(max) });
  };
  return (
    <div>
      <div className="flex items-center justify-between pb-3">
        <p className="body-s flex items-center gap-2 font-bold"><Icon name="filter" size={18} /> {t.filters} {chips.length ? <span className="counter bg-primary">{chips.length}</span> : null}</p>
        {chips.length > 0 && <button onClick={reset} className="link-arrow">{t.resetAll}</button>}
      </div>
      {chips.length > 0 && (
        <div className="flex flex-wrap gap-2 pb-3">
          {chips.map((c) => (
            <button
              key={c.key + c.value}
              onClick={() => (c.key === "insulated" || c.key === "restocked" ? set(c.key) : c.key === "price" ? (setMany({ min: undefined, max: undefined }), setMin(""), setMax("")) : toggle(c.key, c.value))}
              className="chip h-9 gap-1"
              aria-label={`${t.removeFilter} ${c.label}`}
            >
              {c.label} <Icon name="close" size={14} />
            </button>
          ))}
        </div>
      )}
      <Group title={t.size} count={SIZES.length}>
        {SIZES.map((s) => (
          <Check key={s} checked={f.size.includes(s)} onChange={() => toggle("size", s)} label={s} count={countSize(f, s)} />
        ))}
      </Group>
      <Group title={t.price}>
        <form
          className="flex items-center gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            applyPrice();
          }}
        >
          <input className="input h-10" inputMode="numeric" placeholder={t.from} value={min} onChange={(e) => setMin(e.target.value.replace(/\D/g, ""))} onBlur={applyPrice} aria-label={t.priceFrom} />
          <span>—</span>
          <input className="input h-10" inputMode="numeric" placeholder={t.to} value={max} onChange={(e) => setMax(e.target.value.replace(/\D/g, ""))} onBlur={applyPrice} aria-label={t.priceTo} />
        </form>
      </Group>
      <Group title={t.motif} count={Object.keys(MOTIFS).length}>
        {(Object.keys(MOTIFS) as (keyof typeof MOTIFS)[]).map((m) => (
          <Check key={m} checked={f.motif.includes(m)} onChange={() => toggle("motif", m)} label={motifLabel(m, lang)} count={countBy(f, "motif", m)} />
        ))}
      </Group>
      <Group title={t.gender} open={f.gender.length > 0}>
        {(Object.keys(GENDERS) as (keyof typeof GENDERS)[]).map((g) => (
          <Check key={g} checked={f.gender.includes(g)} onChange={() => toggle("gender", g)} label={genderLabel(g, lang)} count={countBy(f, "gender", g)} />
        ))}
      </Group>
      <Group title={t.denim} count={4} open={f.denim.length > 0}>
        {(Object.keys(DENIMS) as (keyof typeof DENIMS)[]).map((d) => (
          <Check
            key={d}
            checked={f.denim.includes(d)}
            onChange={() => toggle("denim", d)}
            label={<span className="flex items-center gap-2"><span className="h-4 w-4 rounded-full border border-line" style={{ background: DENIMS[d].hex }} />{denimLabel(d, lang)}</span>}
            count={countBy(f, "denim", d)}
          />
        ))}
      </Group>
      <Group title={t.model} count={3} open={f.model.length > 0}>
        {(Object.keys(MODELS) as (keyof typeof MODELS)[]).map((m) => (
          <Check key={m} checked={f.model.includes(m)} onChange={() => toggle("model", m)} label={modelLabel(m, lang)} count={countBy(f, "model", m)} />
        ))}
      </Group>
      <Group title={t.insulation} open={f.insulated}>
        <Check checked={f.insulated} onChange={() => set("insulated", f.insulated ? undefined : "1")} label={t.insulatedAll} count={applyFilters({ ...f, insulated: true }).length} />
      </Group>
      {/* «Знову в наявності» — лише коли таке є (розмір повернувся на склад за останні два тижні). */}
      {(f.restocked || applyFilters({ ...f, restocked: true }).length > 0) && (
        <Group title={t.availability} open={f.restocked}>
          <Check checked={f.restocked} onChange={() => set("restocked", f.restocked ? undefined : "1")} label={t.restockChip} count={applyFilters({ ...f, restocked: true }).length} />
        </Group>
      )}
    </div>
  );
}

export function CatalogView({ title, subtitle, searchMode }: { title: string; subtitle?: string; searchMode?: boolean }) {
  useStore(); // перерахунок фільтрів, коли підтягнулись живі залишки
  const { f, page, set, reset, sp } = useFilters();
  const { lang, href } = useLang();
  const t = T[lang];
  const sorts = lang === "en" ? SORTS_EN : SORTS;
  const [sheet, setSheet] = useState(false);
  const sheetRef = useDialog<HTMLDivElement>(sheet, () => setSheet(false));
  const sheetP = usePresence(sheet, 260);
  const all = applyFilters(f);
  const pages = Math.max(1, Math.ceil(all.length / PER_PAGE));
  const cur = Math.min(page, pages);
  const items = all.slice((cur - 1) * PER_PAGE, cur * PER_PAGE);
  const chips = activeChips(f, lang);
  const pageHref = (n: number) => {
    const p = new URLSearchParams(sp.toString());
    if (n > 1) p.set("page", String(n));
    else p.delete("page");
    return `?${p.toString()}`;
  };

  return (
    <div className="container-ws pb-[var(--ws-section-y)]">
      {/* На телефоні замість ліду — кількість товарів: перша картка піднімається на рядок вище. */}
      <PageHead
        lang={lang}
        crumbs={[{ label: searchMode ? t.search : t.catalog }]}
        title={title}
        lead={<><span className="lg:hidden">{all.length} {itemsWord(all.length, lang)}</span>{subtitle && <span className="hidden lg:inline">{subtitle}</span>}</>}
      />

      {/* Телефон: липка смуга «Фільтри | Сортування» навпіл під рядком шапки (стрічка доставки на той час уже поїхала вгору). */}
      <div className="sticky top-[calc(var(--ws-header-bar-h)+1px)] z-30 -mx-(--ws-page-margin) mt-4 grid grid-cols-2 border-y border-line bg-bg lg:hidden">
        <button className="label-m flex h-11 items-center justify-center gap-2" onClick={() => setSheet(true)}>
          <Icon name="filter" size={18} /> {t.filters}{chips.length ? ` · ${chips.length}` : ""}
        </button>
        <label className="label-m relative flex h-11 items-center justify-center gap-1 border-l border-line">
          <span className="truncate">{sorts[f.sort]}</span>
          <Icon name="chevronDown" size={16} />
          <select value={f.sort} onChange={(e) => set("sort", e.target.value === "new" ? undefined : e.target.value)} aria-label={t.sort} className="absolute inset-0 cursor-pointer text-[16px] opacity-0">
            {(Object.keys(SORTS) as SortKey[]).map((k) => (
              <option key={k} value={k}>{sorts[k]}</option>
            ))}
          </select>
        </label>
      </div>

      <div className="mt-8 hidden flex-wrap items-center justify-between gap-3 lg:flex">
        <p className="body-s text-fg-muted">{all.length} {itemsWord(all.length, lang)}</p>
        <div className="flex items-center gap-2">
          <label className="body-s flex items-center gap-2">
            <span className="hidden text-fg-muted sm:inline">{t.sort}:</span>
            <select value={f.sort} onChange={(e) => set("sort", e.target.value === "new" ? undefined : e.target.value)} aria-label={t.sort} className="h-9 max-w-[160px] cursor-pointer rounded-s border border-line transition-colors hover:border-line-strong hover:bg-surface-alt bg-surface px-2 font-bold sm:max-w-none">
              {(Object.keys(SORTS) as SortKey[]).map((k) => (
                <option key={k} value={k}>{sorts[k]}</option>
              ))}
            </select>
          </label>
        </div>
      </div>

      <div className="mt-4 grid gap-10 lg:grid-cols-[260px_1fr]">
        <aside className="hidden lg:block">
          <FilterPanel />
        </aside>
        <div>
          {items.length > 0 ? (
            <ProductGrid products={items} cols={3} />
          ) : (
            <EmptyState
              className="anim-pop rounded-m border border-dashed border-line-strong"
              icon="search"
              title={searchMode && f.q ? t.nothingFor(f.q) : t.nothing}
              hint={t.nothingHint}
              actions={<>
                {chips.length > 0 && <button onClick={reset} className="btn btn-primary">{t.resetFilters}</button>}
                <Link href={href("/catalog")} className="btn btn-secondary">{t.allCatalog}</Link>
              </>}
            />
          )}
          {pages > 1 && (
            <nav aria-label={t.pages} className="mt-12 flex justify-center gap-2">
              {Array.from({ length: pages }, (_, i) => i + 1).map((n) => (
                <Link key={n} href={pageHref(n)} scroll className={`chip ${n === cur ? "border-primary bg-primary text-on-primary hover:border-primary" : ""}`} aria-current={n === cur ? "page" : undefined}>
                  {n}
                </Link>
              ))}
            </nav>
          )}
        </div>
      </div>

      {sheetP.mounted && (
        <div className={`fixed inset-0 z-(--z-drawer) lg:hidden ${sheetP.state === "closing" ? "pointer-events-none" : ""}`} role="dialog" aria-modal="true" aria-label={t.filters}>
          <div data-state={sheetP.state} className="anim-overlay absolute inset-0 bg-[var(--ws-overlay)]" onClick={() => setSheet(false)} />
          <div ref={sheetRef} data-state={sheetP.state} className="anim-sheet absolute inset-x-0 bottom-0 flex max-h-[88vh] flex-col rounded-t-m bg-surface">
            <div className="flex h-14 items-center justify-between border-b border-line px-4">
              <p className="h5">{t.filters}</p>
              <button className="icon-btn -mr-2" aria-label={t.close} onClick={() => setSheet(false)}><Icon name="close" size={22} /></button>
            </div>
            <div className="flex-1 overflow-y-auto px-4 pt-3"><FilterPanel /></div>
            <div className="border-t border-line p-4">
              <button className="btn btn-primary btn-l w-full" onClick={() => setSheet(false)}>{t.show} {all.length} {itemsWord(all.length, lang)}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function plural(n: number, one: string, few: string, many: string) {
  const a = n % 10, b = n % 100;
  if (a === 1 && b !== 11) return one;
  if (a >= 2 && a <= 4 && (b < 12 || b > 14)) return few;
  return many;
}
