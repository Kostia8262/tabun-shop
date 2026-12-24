"use client";

import { useState } from "react";
import { createManualOrder } from "@/app/admin/actions";
import { ActionForm, Field, Submit } from "@/components/admin/ui";
import { Icon } from "@/components/Icon";
import { SIZES } from "@/lib/catalog";
import { CARRIERS, CHANNELS, PAYMENTS } from "@/lib/shop-meta";

type P = { slug: string; name: string; price: number };
type Line = { key: number; slug: string; size: string; qty: number; price: string };

export function NewOrderForm({ products, stock, defaultChannel }: { products: P[]; stock: Record<string, number>; defaultChannel: string }) {
  const [lines, setLines] = useState<Line[]>([{ key: 0, slug: "", size: "", qty: 1, price: "" }]);
  const [channel, setChannel] = useState(defaultChannel);
  const upd = (k: number, patch: Partial<Line>) => setLines((ls) => ls.map((l) => (l.key === k ? { ...l, ...patch } : l)));
  const total = lines.reduce((n, l) => n + (Number(l.price) || products.find((p) => p.slug === l.slug)?.price || 0) * l.qty, 0);

  return (
    <ActionForm action={createManualOrder} className="space-y-6">
      <fieldset className="rounded-m border border-line bg-surface p-4 sm:p-5">
        <legend className="h5 px-1">Канал і оплата</legend>
        <div className="mt-2 grid gap-4 sm:grid-cols-2">
          <Field label="Канал продажу">
            <select name="channel" value={channel} onChange={(e) => setChannel(e.target.value)} className="input">
              {CHANNELS.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
            </select>
          </Field>
          <Field label={channel === "etsy" ? "Номер замовлення Etsy" : "Номер / посилання в каналі"} hint="Необовʼязково">
            <input name="external_id" className="input" />
          </Field>
          <Field label="Оплата">
            <select name="payment" defaultValue={channel === "etsy" ? "etsy" : "transfer"} key={channel} className="input">
              {PAYMENTS.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
            </select>
          </Field>
          <Field label="Статус">
            <select name="status" defaultValue="confirmed" className="input">
              <option value="new">Нове</option>
              <option value="confirmed">Підтверджене (резерв)</option>
              <option value="packed">Зібране (резерв)</option>
              <option value="shipped">Відправлене (списати)</option>
              <option value="delivered">Отримане / продано наживо (списати)</option>
            </select>
          </Field>
        </div>
        <label className="body-s mt-4 flex min-h-11 items-center gap-3"><input type="checkbox" name="paid" defaultChecked={channel === "etsy"} key={`paid-${channel}`} className="size-5 accent-[var(--ws-primary)]" /> Оплату вже отримано</label>
      </fieldset>

      <fieldset className="rounded-m border border-line bg-surface p-4 sm:p-5">
        <legend className="h5 px-1">Товари</legend>
        <ul className="mt-2 space-y-4">
          {lines.map((l, i) => {
            const p = products.find((x) => x.slug === l.slug);
            return (
              <li key={l.key} className="grid grid-cols-2 gap-3 border-b border-line pb-4 last:border-0 sm:grid-cols-[1fr_96px_72px_110px_auto] sm:items-end">
                <Field label="Модель" className="col-span-2 sm:col-span-1">
                  <select name={`item_slug_${i}`} value={l.slug} onChange={(e) => upd(l.key, { slug: e.target.value, size: "" })} className="input" required={i === 0}>
                    <option value="">— оберіть —</option>
                    {products.map((x) => <option key={x.slug} value={x.slug}>{x.name}</option>)}
                  </select>
                </Field>
                <Field label="Розмір">
                  <select name={`item_size_${i}`} value={l.size} onChange={(e) => upd(l.key, { size: e.target.value })} className="input" disabled={!l.slug} required={!!l.slug}>
                    <option value="">—</option>
                    {SIZES.map((s) => {
                      const a = stock[`${l.slug}-${s}`] ?? 0;
                      return <option key={s} value={s} disabled={a <= 0}>{s} · {a} шт.</option>;
                    })}
                  </select>
                </Field>
                <Field label="К-сть">
                  <input name={`item_qty_${i}`} type="number" min={1} max={Math.max(1, stock[`${l.slug}-${l.size}`] ?? 1)} value={l.qty} onChange={(e) => upd(l.key, { qty: Math.max(1, Number(e.target.value) || 1) })} className="input" inputMode="numeric" />
                </Field>
                <Field label="Ціна, ₴">
                  <input name={`item_price_${i}`} value={l.price} onChange={(e) => upd(l.key, { price: e.target.value.replace(/[^\d]/g, "") })} placeholder={p ? String(p.price) : ""} className="input" inputMode="numeric" />
                </Field>
                {lines.length > 1 && (
                  <button type="button" onClick={() => setLines((ls) => ls.filter((x) => x.key !== l.key))} className="btn btn-secondary btn-s col-span-2 sm:col-span-1" aria-label="Прибрати рядок">
                    <Icon name="trash" size={16} /> <span className="sm:hidden">Прибрати</span>
                  </button>
                )}
              </li>
            );
          })}
        </ul>
        {lines.length < 10 && (
          <button type="button" onClick={() => setLines((ls) => [...ls, { key: Date.now(), slug: "", size: "", qty: 1, price: "" }])} className="btn btn-secondary btn-s mt-2">
            <Icon name="plus" size={16} /> Ще товар
          </button>
        )}
        <div className="mt-4 grid grid-cols-2 items-end gap-3 border-t border-line pt-4">
          <Field label="Знижка, %"><input name="discount_percent" inputMode="numeric" className="input" placeholder="0" /></Field>
          <p className="text-right"><span className="caption block text-fg-subtle">Разом без знижки</span><span className="h4 tabular-nums">{total.toLocaleString("uk-UA")} ₴</span></p>
        </div>
      </fieldset>

      <fieldset className="rounded-m border border-line bg-surface p-4 sm:p-5">
        <legend className="h5 px-1">Покупець і доставка</legend>
        <div className="mt-2 grid gap-4 sm:grid-cols-2">
          <Field label="Імʼя"><input name="customer_name" required className="input" /></Field>
          <Field label="Телефон"><input name="customer_phone" inputMode="tel" className="input" /></Field>
          <Field label="E-mail"><input name="customer_email" inputMode="email" className="input" /></Field>
          <Field label="Перевізник">
            <select name="carrier" defaultValue={channel === "etsy" ? "intl" : "np"} key={`c-${channel}`} className="input">
              {CARRIERS.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
            </select>
          </Field>
          <Field label="Місто / країна"><input name="city" className="input" /></Field>
          <Field label="Відділення / адреса"><input name="branch" className="input" /></Field>
        </div>
        <Field label="Коментар" className="mt-4"><textarea name="comment" rows={2} className="input !h-auto py-2" /></Field>
      </fieldset>

      <div className="sticky bottom-20 z-10 lg:static">
        <Submit className="btn btn-primary btn-l w-full shadow-[0_8px_24px_#1f1b1626] lg:w-auto lg:shadow-none" pendingText="Створюю…">Створити замовлення</Submit>
      </div>
    </ActionForm>
  );
}
