"use client";

import { useState } from "react";
import { badgeSettingsAction, productMetaAction } from "@/app/admin/actions";
import { ActionForm, Field, Submit } from "@/components/admin/ui";
import { Icon } from "@/components/Icon";
import { JacketArt } from "@/components/JacketArt";
import { Badge, productBadges } from "@/components/Badge";
import { totalStock, type Product } from "@/lib/catalog";
import { LABEL_MAX, discountPct, effectivePrice, isNewNow, newDaysLeft, type BadgeSettings, type NewMode } from "@/lib/badge-rules";
import { money } from "@/components/admin/format";

export type Item = {
  product: Product;
  newMode: NewMode;
  addedAt: string;
  salePrice: number | null;
  labelUk: string;
  labelEn: string;
  sold: number; // продано за останні hitDays днів, без скасованих і повернень
};

const MODES: { id: NewMode; label: string }[] = [
  { id: "auto", label: "Авто" },
  { id: "on", label: "Так" },
  { id: "off", label: "Ні" },
];

const FILTERS = [
  { id: "all", label: "Усі" },
  { id: "new", label: "Новинки" },
  { id: "sale", label: "Знижки" },
  { id: "hit", label: "Хіти" },
  { id: "label", label: "Свої мітки" },
] as const;
type FilterId = (typeof FILTERS)[number]["id"];

const days = (n: number) => `${n} ${n % 10 === 1 && n % 100 !== 11 ? "день" : [2, 3, 4].includes(n % 10) && ![12, 13, 14].includes(n % 100) ? "дні" : "днів"}`;
const pieces = (n: number) => `${n} ${n % 10 === 1 && n % 100 !== 11 ? "штуку" : [2, 3, 4].includes(n % 10) && ![12, 13, 14].includes(n % 100) ? "штуки" : "штук"}`;

export function BadgeSettingsForm({ st }: { st: BadgeSettings }) {
  return (
    <ActionForm action={badgeSettingsAction} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="«Новинка», днів після появи" hint="Режим «Авто»: стільки днів від дати появи товару.">
          <input name="new_days" defaultValue={st.newDays} inputMode="numeric" className="input" required />
        </Field>
        <Field label="«Хіт»: продано, штук" hint="0 — мітку «Хіт» вимкнено.">
          <input name="hit_sold" defaultValue={st.hitSold} inputMode="numeric" className="input" required />
        </Field>
        <Field label="«Хіт»: за останні, днів" hint="Скасовані й повернені замовлення не рахуються.">
          <input name="hit_days" defaultValue={st.hitDays} inputMode="numeric" className="input" required />
        </Field>
      </div>
      <label className="body-s flex min-h-11 items-center gap-3">
        <input type="checkbox" name="last" defaultChecked={st.last} className="size-5 accent-[var(--ws-primary)]" />
        Показувати «Остання», коли лишилась 1 куртка моделі
      </label>
      <Submit>Зберегти правила</Submit>
    </ActionForm>
  );
}

export function ProductsBoard({ items, st, today }: { items: Item[]; st: BadgeSettings; today: string }) {
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<FilterId>("all");
  const shown = items.filter((it) => {
    if (q && !it.product.name.toLowerCase().includes(q.toLowerCase())) return false;
    if (filter === "all") return true;
    const m = live(it, it, st, today);
    if (filter === "new") return m.isNew;
    if (filter === "sale") return !!m.oldPrice;
    if (filter === "hit") return m.isHit;
    return !!(it.labelUk || it.labelEn);
  });
  return (
    <section aria-labelledby="products-list">
      <h2 id="products-list" className="h5 mb-3">Моделі</h2>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <label className="relative min-w-0 flex-1 sm:max-w-[320px]">
          <span className="sr-only">Пошук моделі</span>
          <Icon name="search" size={18} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-fg-subtle" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Пошук моделі" className="input !pl-10" />
        </label>
        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:px-0" role="group" aria-label="Показати">
          {FILTERS.map((f) => (
            <button key={f.id} type="button" onClick={() => setFilter(f.id)} aria-pressed={filter === f.id}
              className={`body-s min-h-9 shrink-0 rounded-full border px-3.5 ${filter === f.id ? "border-primary bg-primary text-on-primary" : "border-line bg-surface text-fg-muted hover:border-line-strong"}`}>
              {f.label}
            </button>
          ))}
        </div>
      </div>
      <ul className="space-y-3">
        {shown.map((it) => <ProductRow key={it.product.slug} it={it} st={st} today={today} />)}
        {shown.length === 0 && <li className="body-s rounded-m border border-dashed border-line-strong p-8 text-center text-fg-subtle">Нічого не знайдено</li>}
      </ul>
    </section>
  );
}

type Draft = { newMode: NewMode; addedAt: string; sale: string; labelUk: string; labelEn: string };

// Що побачить покупець з цими налаштуваннями (до збереження — за чернеткою з форми).
function live(it: Item, d: Pick<Item, "newMode" | "addedAt" | "labelUk" | "labelEn"> & { sale?: string; salePrice?: number | null }, st: BadgeSettings, today: string) {
  const p = it.product;
  const saleNum = d.sale !== undefined ? (d.sale.trim() === "" ? null : Number(d.sale)) : d.salePrice ?? null;
  const { price, oldPrice } = effectivePrice(p.price, p.oldPrice, saleNum != null && Number.isInteger(saleNum) ? saleNum : null);
  const uk = d.labelUk.trim(), en = d.labelEn.trim();
  return {
    price, oldPrice,
    isNew: isNewNow(d.newMode, d.addedAt, st.newDays, today),
    isHit: st.hitSold > 0 && it.sold >= st.hitSold,
    label: uk || en ? { uk: uk || en, en: en || uk } : undefined,
  };
}

function ProductRow({ it, st, today }: { it: Item; st: BadgeSettings; today: string }) {
  const p = it.product;
  const [d, setD] = useState<Draft>({ newMode: it.newMode, addedAt: it.addedAt, sale: it.salePrice != null ? String(it.salePrice) : "", labelUk: it.labelUk, labelEn: it.labelEn });
  const set = (x: Partial<Draft>) => setD((v) => ({ ...v, ...x }));
  const m = live(it, d, st, today);
  const badges = productBadges({ ...p, ...m }, "uk", { last: st.last });
  const left = newDaysLeft(d.addedAt, st.newDays, today);
  const saleNum = d.sale.trim() === "" ? null : Number(d.sale);
  const saleBad = saleNum != null && !(Number.isInteger(saleNum) && saleNum >= 1 && saleNum < p.price);
  const pct = discountPct(m.price, m.oldPrice);
  const dirty = d.newMode !== it.newMode || d.addedAt !== it.addedAt || d.sale !== (it.salePrice != null ? String(it.salePrice) : "") || d.labelUk !== it.labelUk || d.labelEn !== it.labelEn;
  const autoText = left > 0 ? `зараз нова ще ${days(left)}` : "зараз не нова";
  const hitText = st.hitSold > 0 ? `Продано ${pieces(it.sold)} за ${days(st.hitDays)}${m.isHit ? " — «Хіт»" : ` (хіт — від ${st.hitSold})`}` : "«Хіт» вимкнено";
  const total = totalStock(p);

  return (
    <li className="rounded-m border border-line bg-surface p-3 sm:p-4">
      <ActionForm action={productMetaAction}>
        <input type="hidden" name="slug" value={p.slug} />
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)_minmax(0,0.8fr)_minmax(0,1fr)] lg:gap-5">
          {/* Товар і превʼю плашок */}
          <div className="flex min-w-0 gap-3">
            <div className="relative aspect-[4/5] w-16 shrink-0 overflow-hidden rounded-s bg-surface-alt sm:w-20">
              {p.images?.[0] ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={p.images[0]} alt="" loading="lazy" className="h-full w-full object-cover" />
              ) : (
                <JacketArt product={p} className="h-full w-full" />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <p className="body-s font-semibold">{p.name}</p>
              <p className="caption mt-0.5 text-fg-subtle">
                Базова ціна {money(p.price)}{p.oldPrice ? ` · стара ціна в коді ${money(p.oldPrice)}` : ""} · {total ? `в наявності ${total} шт.` : "немає в наявності"}
              </p>
              <p className="caption mt-0.5 text-fg-subtle">{hitText}</p>
              <div className="mt-2 flex flex-wrap items-center gap-1" aria-label="Плашки на сайті">
                {badges.length ? badges.map((b, i) => (
                  <Badge key={b.tone} tone={b.tone} className={i > 1 ? "opacity-45" : ""}>{b.label}</Badge>
                )) : <span className="caption text-fg-subtle">Без плашок</span>}
              </div>
              {badges.length > 2 && <p className="caption mt-1 text-fg-subtle">На фото в картці — перші дві, решта — на сторінці товару.</p>}
            </div>
          </div>

          {/* Новинка */}
          <fieldset className="min-w-0">
            <legend className="caption mb-1.5 font-medium text-fg-muted">«Новинка»</legend>
            <div className="grid grid-cols-3 gap-1 rounded-s border border-line bg-bg p-1">
              {MODES.map((x) => (
                <label key={x.id} className={`body-s flex min-h-9 cursor-pointer items-center justify-center rounded-xs px-2 ${d.newMode === x.id ? "bg-primary font-semibold text-on-primary" : "text-fg-muted hover:bg-surface-alt"}`}>
                  <input type="radio" name="new_mode" value={x.id} checked={d.newMode === x.id} onChange={() => set({ newMode: x.id })} className="sr-only" />
                  {x.label}
                </label>
              ))}
            </div>
            <p className="caption mt-1 text-fg-subtle">{d.newMode === "auto" ? `Авто: ${autoText}` : d.newMode === "on" ? `Вручну: завжди новинка (авто — ${autoText})` : `Вручну: не новинка (авто — ${autoText})`}</p>
            <Field label="Дата появи" className="mt-3">
              <input type="date" name="added_at" value={d.addedAt} max={today} onChange={(e) => set({ addedAt: e.target.value })} className="input" required />
            </Field>
          </fieldset>

          {/* Акційна ціна */}
          <div className="min-w-0">
            <Field label="Акційна ціна, ₴" hint={saleBad ? `Від 1 до ${p.price - 1} ₴` : pct ? `Знижка −${pct}% · було ${money(m.oldPrice!)}` : "Порожньо — без знижки"}>
              <input name="sale_price" value={d.sale} onChange={(e) => set({ sale: e.target.value.replace(/[^\d]/g, "") })} inputMode="numeric" placeholder="—"
                aria-invalid={saleBad || undefined} className={`input ${saleBad ? "!border-error" : ""}`} />
            </Field>
          </div>

          {/* Своя мітка */}
          <div className="min-w-0 space-y-3">
            <Field label="Своя мітка, укр." hint={`До ${LABEL_MAX} символів. Напр.: «Лімітка», «Під замовлення»`}>
              <input name="label_uk" value={d.labelUk} onChange={(e) => set({ labelUk: e.target.value })} maxLength={LABEL_MAX} className="input" placeholder="—" />
            </Field>
            <Field label="Своя мітка, англ." hint="Порожньо — на /en покажемо українську">
              <input name="label_en" value={d.labelEn} onChange={(e) => set({ labelEn: e.target.value })} maxLength={LABEL_MAX} className="input" placeholder="—" />
            </Field>
          </div>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-line pt-3">
          <Submit className="btn btn-primary btn-s">Зберегти</Submit>
          {dirty && <span className="caption text-accent">Є незбережені зміни</span>}
        </div>
      </ActionForm>
    </li>
  );
}
