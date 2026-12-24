"use client";

import { useState } from "react";
import { changeStatus, saveOrder } from "@/app/admin/actions";
import { ActionForm, Field, Submit } from "@/components/admin/ui";
import { Icon } from "@/components/Icon";
import { CARRIERS, NEXT_STATUS, ORDER_STATUSES, statusLabel } from "@/lib/shop-meta";
import type { OrderRow } from "@/lib/shop";

export function StatusControls({ number, status }: { number: string; status: string }) {
  const next = NEXT_STATUS[status];
  const [confirming, setConfirming] = useState<string | null>(null);
  const others = ORDER_STATUSES.filter((s) => s.id !== status && s.id !== next);
  return (
    <ActionForm action={changeStatus} onOk={() => setConfirming(null)}>
      <input type="hidden" name="number" value={number} />
      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
        {next && (
          <Submit className="btn btn-primary w-full sm:w-auto" name="status" value={next} pendingText="Змінюю…">
            {statusLabel(next)} <Icon name="arrowRight" size={16} />
          </Submit>
        )}
        <div className="flex flex-wrap gap-2">
          {others.map((s) =>
            confirming === s.id ? (
              <span key={s.id} className="flex items-center gap-2">
                <Submit className="btn btn-accent btn-s" name="status" value={s.id}>Так, «{s.label}»</Submit>
                <button type="button" className="btn btn-secondary btn-s" onClick={() => setConfirming(null)}>Ні</button>
              </span>
            ) : (
              <button key={s.id} type="button" className="btn btn-secondary btn-s" onClick={() => setConfirming(s.id)}>{s.label}</button>
            ),
          )}
        </div>
      </div>
      <p className="caption mt-3 text-fg-subtle">
        Склад рахується сам: «Нове», «Підтверджене», «Зібране» — товар у резерві; «Відправлене» — списано; «Скасоване» чи «Повернення» — повертається на склад.
      </p>
    </ActionForm>
  );
}

export function OrderEditForm({ o }: { o: OrderRow }) {
  return (
    <ActionForm action={saveOrder} className="space-y-4">
      <input type="hidden" name="number" value={o.number} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Перевізник">
          <select name="carrier" defaultValue={o.carrier} className="input">
            {CARRIERS.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
          </select>
        </Field>
        <Field label="Номер ТТН / ШК">
          <input name="ttn" defaultValue={o.ttn ?? ""} inputMode="numeric" className="input" placeholder="20450000000000" />
        </Field>
        <Field label="Місто"><input name="city" defaultValue={o.city} className="input" /></Field>
        <Field label="Відділення / адреса"><input name="branch" defaultValue={o.branch} className="input" /></Field>
        <Field label="Імʼя покупця"><input name="customer_name" defaultValue={o.customer_name} className="input" /></Field>
        <Field label="Телефон"><input name="customer_phone" defaultValue={o.customer_phone} inputMode="tel" className="input" /></Field>
        <Field label="E-mail"><input name="customer_email" defaultValue={o.customer_email ?? ""} inputMode="email" className="input" /></Field>
        <Field label="№ у каналі (Etsy тощо)"><input name="external_id" defaultValue={o.external_id ?? ""} className="input" /></Field>
        <Field label="Доставка нам коштувала, ₴" hint="Для маржі: фактичний тариф перевізника"><input name="shipping_cost" defaultValue={o.shipping_cost || ""} inputMode="numeric" className="input" /></Field>
        <Field label="Комісії, ₴" hint="Еквайринг, накладений платіж, Etsy"><input name="fees" defaultValue={o.fees || ""} inputMode="numeric" className="input" /></Field>
      </div>
      <Field label="Нотатка менеджера"><textarea name="manager_note" defaultValue={o.manager_note ?? ""} rows={3} className="input !h-auto py-2" /></Field>
      <label className="body-s flex min-h-11 items-center gap-3">
        <input type="checkbox" name="paid" defaultChecked={!!o.paid} className="size-5 accent-[var(--ws-primary)]" /> Оплату отримано
      </label>
      <Submit>Зберегти</Submit>
    </ActionForm>
  );
}

export function CopyButton({ text }: { text: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      className="btn btn-secondary btn-s shrink-0"
      onClick={() => navigator.clipboard.writeText(text).then(() => { setDone(true); setTimeout(() => setDone(false), 1500); })}
    >
      <Icon name={done ? "check" : "copy"} size={16} /> {done ? "Скопійовано" : "Копіювати"}
    </button>
  );
}
