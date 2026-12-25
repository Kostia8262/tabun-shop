"use client";
// Оплата замовлення (25.12.2026): кнопки plata by mono / WayForPay із сумою від сайту.
// Рахунок створює /api/pay/order — суму він бере з замовлення, з браузера приходять лише номер, токен і шлюз.
import { useEffect, useState } from "react";
import { formatPrice } from "@/lib/catalog";
import { useLang } from "./LangProvider";
import { Icon } from "./Icon";

export type Gateway = "mono" | "wfp";
export const GATEWAYS: { id: Gateway; name: string; logo: string; w: number }[] = [
  { id: "mono", name: "plata by mono", logo: "/pay/plata.svg", w: 77 },
  { id: "wfp", name: "WayForPay", logo: "/pay/wayforpay.png", w: 79 },
];

// Токен оплати — у sessionStorage вкладки, не в адресі: адресу сторінки бачить піксель Meta.
const KEY = (n: string) => `tabun_pay_${n}`;
export const rememberPayToken = (number: string, t: string) => { try { sessionStorage.setItem(KEY(number), t); } catch { /* приватний режим */ } };

// Створює рахунок і повертає адресу сторінки банку. Помилка — текстом для покупця.
export async function startOrderPay(o: { number: string; t: string; provider: Gateway; lang: string }) {
  const r = await fetch("/api/pay/order", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(o) }).catch(() => null);
  const j = r ? await r.json().catch(() => ({})) : {};
  if (!r?.ok || !/^https:\/\//.test(j.url || "")) throw new Error(j.error || (o.lang === "en" ? "Couldn't start the payment" : "Не вдалося створити оплату"));
  return j.url as string;
}

export function CardLogos({ className = "" }: { className?: string }) {
  const { t } = useLang();
  return (
    <div className={`flex flex-wrap items-center gap-1.5 ${className}`} aria-label={t({ uk: "Приймаємо картки", en: "Cards we accept" })}>
      {([["visa.svg", "Visa", 40], ["mc.svg", "Mastercard", 26], ["apple-pay.svg", "Apple Pay", 38], ["google-pay.svg", "Google Pay", 40]] as const).map(([f, alt, w]) => (
        <span key={f} className="grid h-7 place-items-center rounded-s border border-line bg-surface px-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`/pay/${f}`} alt={alt} width={w} height={14} className="h-3.5 w-auto" loading="lazy" />
        </span>
      ))}
    </div>
  );
}

// Вибір шлюзу в оформленні — дві плитки-радіокнопки в стилі сайту (4 px; обрана — рамка кольору тексту й галочка,
// без заливки: логотипи банків на темному фоні не читаються).
export function GatewayPicker({ value, onChange }: { value: Gateway; onChange: (g: Gateway) => void }) {
  const { t } = useLang();
  return (
    <div role="radiogroup" aria-label={t({ uk: "Платіжний сервіс", en: "Payment service" })} className="flex flex-wrap gap-2">
      {GATEWAYS.map((g) => (
        <button key={g.id} type="button" role="radio" aria-checked={value === g.id} onClick={() => onChange(g.id)}
          className={`inline-flex h-11 items-center gap-2 rounded-s border bg-surface px-4 transition-colors ${value === g.id ? "border-fg shadow-[inset_0_0_0_1px_var(--ws-fg)]" : "border-line hover:border-line-strong"}`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={g.logo} alt={g.name} width={g.w} height={16} className="h-4 w-auto" />
          {value === g.id && <Icon name="check" size={16} className="text-fg" />}
        </button>
      ))}
    </div>
  );
}

// Блок «Оплатити замовлення» — на сторінці «Дякуємо» і у відстеженні.
export function OrderPay({ number, token, amount, kind, className = "" }: { number: string; token: string; amount: number; kind: "full" | "prepay"; className?: string }) {
  const { lang, t } = useLang();
  const [busy, setBusy] = useState<Gateway | null>(null);
  const [error, setError] = useState("");
  const go = async (provider: Gateway) => {
    setBusy(provider); setError("");
    try {
      window.location.href = await startOrderPay({ number, t: token, provider, lang });
    } catch (x) {
      setError((x as Error).message);
      setBusy(null);
    }
  };
  return (
    <section className={`rounded-m border border-line bg-surface p-5 text-left sm:p-6 ${className}`} aria-labelledby={`pay-${number}`}>
      <p id={`pay-${number}`} className="h5">
        {kind === "prepay" ? t({ uk: "Передоплата", en: "Prepayment" }) : t({ uk: "До сплати", en: "Amount due" })} <span className="tabular-nums">{formatPrice(amount)}</span>
      </p>
      <p className="caption mt-1 text-fg-muted">
        {kind === "prepay"
          ? t({ uk: "Решту сплатите у відділенні при отриманні.", en: "You'll pay the rest at the branch on delivery." })
          : t({ uk: "Оберіть сервіс — відкриється сторінка банку.", en: "Choose a service and the bank's payment page opens." })}
      </p>
      <div className="mt-4 grid gap-2 sm:grid-cols-2">
        {GATEWAYS.map((g) => (
          <button key={g.id} type="button" disabled={!!busy} onClick={() => go(g.id)} className="btn btn-primary w-full gap-2.5">
            <span className="grid h-6 place-items-center rounded-xs bg-white px-1.5">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={g.logo} alt="" width={g.w} height={16} className="h-3.5 w-auto" />
            </span>
            {busy === g.id ? t({ uk: "Відкриваємо…", en: "Opening…" }) : <span>{t({ uk: "Оплатити", en: "Pay" })}<span className="sr-only"> {g.name}</span></span>}
          </button>
        ))}
      </div>
      {error && <p role="alert" className="caption mt-3 text-error">{error}</p>}
      <CardLogos className="mt-4" />
    </section>
  );
}

// «Дякуємо»: якщо оплату не завершено (банк не відкрився або покупець повернувся) — кнопки з сумою від сервера.
export function SuccessPay({ number }: { number: string }) {
  const { lang, t } = useLang();
  const [st, setSt] = useState<{ token: string; amount: number; kind: "full" | "prepay" } | null>(null);
  useEffect(() => {
    let token = "";
    try { token = sessionStorage.getItem(KEY(number)) || ""; } catch { /* немає сховища */ }
    if (!token) return;
    fetch("/api/pay/order", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ number, t: token, lang, check: true }) })
      .then((r) => (r.ok ? r.json() : null)).then((j) => j?.due && setSt({ token, amount: j.due, kind: j.kind })).catch(() => {});
  }, [number, lang]);
  if (!st) return null;
  return (
    <>
      <p className="body-m mt-6 font-bold">{t({ uk: "Оплату ще не отримано — її можна завершити тут.", en: "We haven't received the payment yet. You can complete it here." })}</p>
      <OrderPay number={number} token={st.token} amount={st.amount} kind={st.kind} className="mt-4 w-full max-w-[520px]" />
    </>
  );
}
