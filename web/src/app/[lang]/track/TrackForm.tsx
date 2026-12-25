"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/Icon";
import { useLang } from "@/components/LangProvider";
import { formatPrice } from "@/lib/catalog";
import { LOCALE } from "@/lib/i18n";
import { STATUS_COLOR } from "@/lib/shop-meta";
import { OrderPay } from "@/components/OrderPay";

type Result = {
  number: string; createdAt: string; status: string; statusLabel: string; carrier: string; carrierLabel: string;
  ttn: string; trackUrl: string; npStatus: string; payment: string; paid: boolean; prepaid: number; due: number; total: number;
  items: { name: string; size: string; qty: number }[];
  t?: string; payDue?: number; payKind?: "full" | "prepay";
};

// Приклад номера — у форматі newNumber() з lib/shop.ts: T-РРММДД-XXXX.
const T = {
  uk: {
    number: "Номер замовлення", numberPh: "T-261224-A3F9", phone: "Телефон", phonePh: "+380 XX XXX XX XX",
    submit: "Знайти замовлення", wait: "Шукаємо…", generic: "Щось пішло не так. Спробуйте ще раз.",
    order: "Замовлення №", from: "від", delivery: "Доставка", ttn: "ТТН", parcel: "Посилка",
    notShipped: "Номер накладної зʼявиться після відправки.", trackNp: "Відстежити на сайті Нової пошти", trackUp: "Відстежити на сайті Укрпошти",
    payment: "Оплата", paid: "оплачено", prepaid: (s: string) => `передоплата ${s} отримана`, due: (s: string) => `при отриманні ${s}`, notPaid: "ще не оплачено",
    total: "Разом", items: "Склад замовлення", again: "Перевірити інше замовлення",
    accountPre: "Щоб бачити всі свої замовлення й ТТН в одному місці, ", accountLink: "увійдіть у кабінет", accountPost: " за номером телефону.",
  },
  en: {
    number: "Order number", numberPh: "T-261224-A3F9", phone: "Phone", phonePh: "+380 XX XXX XX XX",
    submit: "Find my order", wait: "Searching…", generic: "Something went wrong. Please try again.",
    order: "Order No.", from: "placed", delivery: "Delivery", ttn: "Tracking", parcel: "Parcel",
    notShipped: "The tracking number will appear once the parcel is sent.", trackNp: "Track on the Nova Poshta website", trackUp: "Track on the Ukrposhta website",
    payment: "Payment", paid: "paid", prepaid: (s: string) => `${s} prepayment received`, due: (s: string) => `${s} to pay on delivery`, notPaid: "not paid yet",
    total: "Total", items: "Items", again: "Check another order",
    accountPre: "To see all your orders and tracking numbers in one place, ", accountLink: "sign in to your account", accountPost: " with your phone number.",
  },
};

export function TrackForm() {
  const { lang, href } = useLang();
  const t = T[lang];
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [res, setRes] = useState<Result | null>(null);
  const head = useRef<HTMLHeadingElement>(null);
  // Після пошуку переводимо фокус на заголовок картки, щоб читач екрана одразу почув результат.
  useEffect(() => { if (res) head.current?.focus(); }, [res]);
  // Прийшли зі сторінки «Дякуємо» (?n=T-…) — номер уже в полі, лишається телефон.
  const numRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const n = new URLSearchParams(location.search).get("n");
    if (n && numRef.current && !numRef.current.value) numRef.current.value = n.replace(/[^A-Z0-9-]/gi, "").slice(0, 20).toUpperCase();
  }, []);

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true); setErr("");
    try {
      const r = await fetch("/api/track", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ number: String(f.get("number") || ""), phone: String(f.get("phone") || ""), lang }),
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error || t.generic);
      setRes(j as Result);
    } catch (x) {
      setErr((x as Error).message || t.generic);
    }
    setBusy(false);
  };

  const pay = (o: Result) => {
    if (o.paid) return t.paid;
    const parts = [];
    if (o.prepaid > 0) parts.push(t.prepaid(formatPrice(o.prepaid)));
    if (o.due > 0) parts.push(t.due(formatPrice(o.due)));
    return parts.length ? parts.join(", ") : t.notPaid;
  };

  if (res) {
    const color = STATUS_COLOR[res.status] ?? "var(--ws-fg-subtle)";
    return (
      <div className="mt-8 motion-safe:animate-[tabun-rise_.35s_ease-out]">
        <article className="rounded-m border border-line bg-surface p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 ref={head} tabIndex={-1} className="h5 outline-none">{t.order} {res.number}</h2>
            <span className="caption rounded-xs px-2 py-0.5 font-bold" style={{ color, background: `color-mix(in srgb, ${color} 12%, transparent)` }}>{res.statusLabel}</span>
          </div>
          <p className="caption mt-1 text-fg-subtle">{t.from} {new Date(res.createdAt).toLocaleDateString(LOCALE[lang])}</p>

          <dl className="body-s mt-5 grid grid-cols-[auto_1fr] gap-x-6 gap-y-2">
            {res.carrierLabel && <><dt className="text-fg-muted">{t.delivery}</dt><dd>{res.carrierLabel}</dd></>}
            <dt className="text-fg-muted">{t.ttn}</dt>
            <dd>{res.ttn ? <span className="tabular-nums">{res.ttn}</span> : <span className="text-fg-muted">{t.notShipped}</span>}</dd>
            {res.npStatus && <><dt className="text-fg-muted">{t.parcel}</dt><dd>{res.npStatus}</dd></>}
            <dt className="text-fg-muted">{t.payment}</dt>
            <dd>{res.payment} · {pay(res)}</dd>
          </dl>

          <div className="mt-5 border-t border-line pt-4">
            <p className="label-s text-fg-subtle">{t.items}</p>
            <ul className="body-s mt-2 space-y-1">
              {res.items.map((i, k) => (
                <li key={k}>{i.name}, {i.size}{i.qty > 1 ? ` × ${i.qty}` : ""}</li>
              ))}
            </ul>
            <p className="body-s mt-4">{t.total} <b>{formatPrice(res.total)}</b></p>
          </div>

          {res.trackUrl && (
            <a href={res.trackUrl} target="_blank" rel="noopener noreferrer" className="btn btn-primary mt-6 w-full">
              <Icon name="truck" size={18} /> {res.carrier === "ukrposhta" ? t.trackUp : t.trackNp}
            </a>
          )}
        </article>

        {res.t && res.payDue ? <OrderPay number={res.number} token={res.t} amount={res.payDue} kind={res.payKind || "full"} className="mt-5" /> : null}

        <p className="body-s mt-5 text-fg-muted">{t.accountPre}<Link href={href("/account")} className="underline underline-offset-4">{t.accountLink}</Link>{t.accountPost}</p>
        <button type="button" onClick={() => { setRes(null); setErr(""); }} className="btn btn-secondary mt-5">{t.again}</button>
      </div>
    );
  }

  return (
    <>
      <form onSubmit={submit} className="mt-8 space-y-4">
        <label className="block">
          <span className="body-s mb-1.5 block font-medium">{t.number}</span>
          <input ref={numRef} name="number" required className="input uppercase placeholder:normal-case" placeholder={t.numberPh} autoComplete="off" spellCheck={false} maxLength={40} aria-invalid={!!err} />
        </label>
        <label className="block">
          <span className="body-s mb-1.5 block font-medium">{t.phone}</span>
          <input name="phone" required type="tel" inputMode="tel" autoComplete="tel" className="input" placeholder={t.phonePh} maxLength={30} aria-invalid={!!err} />
        </label>
        <button className="btn btn-primary btn-l w-full" disabled={busy}>{busy ? t.wait : t.submit}</button>
        {err && <p role="alert" className="body-s flex items-center gap-2 text-error"><Icon name="alert" size={18} />{err}</p>}
      </form>
      <p className="body-s mt-8 text-fg-muted">{t.accountPre}<Link href={href("/account")} className="underline underline-offset-4">{t.accountLink}</Link>{t.accountPost}</p>
    </>
  );
}
