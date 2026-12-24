"use client";

import Link from "next/link";
import { COMPANY } from "@/lib/company";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { COD_FEE, COD_PREPAY, FREE_SHIPPING_FROM, SHIP_ESTIMATE, formatPrice, getProduct } from "@/lib/catalog";
import { useStore } from "@/lib/store";
import { getAttribution } from "@/lib/attribution";
import { trackPixel } from "@/components/Consent";
import { ProductImage } from "@/components/ProductCard";
import { Icon } from "@/components/Icon";
import { NpAddress } from "@/components/NpAddress";

type Errors = Partial<Record<"name" | "phone" | "email" | "city" | "branch" | "agree" | "form", string>>;

function Field({ label, error, children, hint }: { label: string; error?: string; children: React.ReactNode; hint?: string }) {
  return (
    <label className="block">
      <span className="body-s mb-1.5 block font-medium">{label}</span>
      {children}
      {error ? <span className="caption mt-1 flex items-center gap-1 text-error" role="alert"><Icon name="alert" size={14} />{error}</span> : hint ? <span className="caption mt-1 block text-fg-subtle">{hint}</span> : null}
    </label>
  );
}

export default function CheckoutPage() {
  const router = useRouter();
  const { cart, subtotal, ready, clear, account } = useStore();
  const acc = account; // дані з кабінету підставляємо; поля перемальовуються, коли кабінет підтягнувся (key)
  const [delivery, setDelivery] = useState<"np-branch" | "np-courier" | "up-branch">("np-branch");
  const [payment, setPayment] = useState<"card" | "cod">("card");
  const [promo, setPromo] = useState("");
  const [promoState, setPromoState] = useState<{ code: string; percent: number } | "bad" | null>(null);
  const [errors, setErrors] = useState<Errors>({});
  const [sending, setSending] = useState(false);

  const discount = promoState && promoState !== "bad" ? Math.round((subtotal * promoState.percent) / 100) : 0;
  const total = subtotal - discount;

  const checkPromo = async () => {
    if (!promo.trim()) return;
    const r = await fetch("/api/promo", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ code: promo }) }).catch(() => null);
    const j = r && r.ok ? await r.json() : null;
    setPromoState(j?.percent ? { code: j.code, percent: j.percent } : "bad");
  };

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const v = (k: string) => String(fd.get(k) || "").trim();
    const errs: Errors = {};
    if (v("name").length < 2) errs.name = "Вкажіть імʼя та прізвище";
    if (v("phone").replace(/\D/g, "").length < 10) errs.phone = "Номер у форматі +380 XX XXX XX XX";
    if (v("email") && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v("email"))) errs.email = "Перевірте e-mail";
    if (!v("city")) errs.city = "Вкажіть місто";
    if (!v("branch")) errs.branch = delivery === "np-courier" ? "Вкажіть адресу" : "Вкажіть відділення";
    if (!fd.get("agree")) errs.agree = "Потрібна згода з умовами";
    setErrors(errs);
    if (Object.keys(errs).length) {
      document.querySelector('[role="alert"]')?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    setSending(true);
    const eventId = crypto.randomUUID();
    const body = {
      eventId,
      items: cart,
      customer: { name: v("name"), phone: v("phone"), email: v("email") },
      delivery: { type: delivery, city: v("city"), branch: v("branch"), npCityRef: v("npCityRef"), npWhRef: v("npWhRef") },
      payment,
      promo: promoState && promoState !== "bad" ? promoState.code : "",
      comment: v("comment"),
      website: v("website"), // пастка для ботів
      attribution: getAttribution(),
      page: window.location.pathname,
    };
    try {
      const r = await fetch("/api/orders", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error || "Не вдалося надіслати замовлення");
      trackPixel("Purchase", { value: j.total, currency: "UAH" }, eventId);
      clear();
      router.push(`/checkout/success?n=${encodeURIComponent(j.number)}`);
    } catch (err) {
      setErrors({ form: (err as Error).message + ". Спробуйте ще раз або зателефонуйте " + COMPANY.phone + "." });
      setSending(false);
    }
  };

  if (!ready) return <div className="container-ws py-20" />;
  if (cart.length === 0)
    return (
      <div className="container-ws py-20 text-center">
        <p className="h3">Кошик порожній</p>
        <Link href="/catalog" className="btn btn-primary mt-6">Перейти в каталог</Link>
      </div>
    );

  return (
    <div className="container-ws pb-[var(--ws-section-y)]">
      <h1 className="h2 py-8">Оформлення замовлення</h1>
      <form onSubmit={submit} noValidate className="grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1fr)_400px]">
        <div className="min-w-0 space-y-10">
          <fieldset className="space-y-4" key={acc ? "acc" : "anon"}>
            <legend className="h5 mb-4">1. Контакти</legend>
            {!acc && <p className="caption -mt-2 text-fg-subtle">Купували раніше? <Link href="/account" className="underline">Увійдіть</Link> — підставимо дані й покажемо замовлення в кабінеті.</p>}
            <Field label="Імʼя та прізвище" error={errors.name}><input name="name" defaultValue={acc?.name ?? ""} autoComplete="name" className="input" aria-invalid={!!errors.name} maxLength={80} /></Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Телефон" error={errors.phone}><input name="phone" type="tel" defaultValue={acc ? `+${acc.phone}` : ""} autoComplete="tel" placeholder="+380" className="input" aria-invalid={!!errors.phone} maxLength={20} /></Field>
              <Field label="E-mail" error={errors.email} hint="Необовʼязково — пришлемо номер ТТН"><input name="email" type="email" defaultValue={acc?.email ?? ""} autoComplete="email" className="input" aria-invalid={!!errors.email} maxLength={120} /></Field>
            </div>
          </fieldset>

          <fieldset className="space-y-4">
            <legend className="h5 mb-4">2. Доставка</legend>
            <div className="grid gap-3 sm:grid-cols-3">
              {([["np-branch", "Нова пошта: відділення або поштомат", "1–3 дні"], ["np-courier", "Нова пошта: курʼєр", "1–3 дні"], ["up-branch", "Укрпошта: відділення", "3–5 днів"]] as const).map(([k, t, d]) => (
                <label key={k} className={`flex cursor-pointer gap-3 rounded-s border p-4 ${delivery === k ? "border-primary bg-primary-soft" : "border-line bg-surface"}`}>
                  <input type="radio" name="delivery" checked={delivery === k} onChange={() => setDelivery(k)} className="mt-1 accent-[var(--ws-primary)]" />
                  <span><span className="body-s block font-semibold">{t}</span><span className="caption text-fg-subtle">{d} · {subtotal >= FREE_SHIPPING_FROM ? "безкоштовно" : `за тарифом перевізника (${SHIP_ESTIMATE[k]})`}</span></span>
                </label>
              ))}
            </div>
            <NpAddress key={acc ? "acc" : "anon"} mode={delivery} errors={{ city: errors.city, branch: errors.branch }}
              initial={acc && delivery === "np-branch" ? { city: acc.city ?? "", branch: acc.branch ?? "", cityRef: acc.npCityRef ?? "", whRef: acc.npWhRef ?? "" } : undefined} />
          </fieldset>

          <fieldset className="space-y-3">
            <legend className="h5 mb-4">3. Оплата</legend>
            {([["card", "Карткою онлайн", "Apple Pay, Google Pay, Visa, Mastercard — після підтвердження менеджером"], ["cod", "При отриманні", `Передоплата ${formatPrice(COD_PREPAY)} на картку, решта — ${delivery === "up-branch" ? `післяплатою Укрпошти (комісія ${COD_FEE.up})` : `накладеним платежем Нової пошти (комісія ${COD_FEE.np})`}. Передоплата покриває доставку туди й назад, якщо посилку не заберете`]] as const).map(([k, t, d]) => (
              <label key={k} className={`flex cursor-pointer gap-3 rounded-s border p-4 ${payment === k ? "border-primary bg-primary-soft" : "border-line bg-surface"}`}>
                <input type="radio" name="payment" checked={payment === k} onChange={() => setPayment(k)} className="mt-1 accent-[var(--ws-primary)]" />
                <span><span className="body-s block font-semibold">{t}</span><span className="caption text-fg-subtle">{d}</span></span>
              </label>
            ))}
          </fieldset>

          <Field label="Коментар до замовлення"><textarea name="comment" rows={3} maxLength={1000} className="input" /></Field>
          <input name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true" />
        </div>

        <aside className="h-fit min-w-0 space-y-4 rounded-m border border-line bg-surface p-6 lg:sticky lg:top-[140px]">
          <p className="h5">Ваше замовлення</p>
          <ul className="divide-y divide-line">
            {cart.map((l) => {
              const p = getProduct(l.slug)!;
              return (
                <li key={l.slug + l.size} className="flex gap-3 py-3">
                  <span className="h-16 w-12 shrink-0 overflow-hidden rounded-xs bg-surface-alt"><ProductImage product={p} /></span>
                  <span className="min-w-0 flex-1"><span className="body-s block truncate">{p.name}</span><span className="caption text-fg-subtle">{l.size} · {l.qty} шт.</span></span>
                  <span className="body-s font-semibold">{formatPrice(p.price * l.qty)}</span>
                </li>
              );
            })}
          </ul>
          <div>
            <div className="flex gap-2">
              <input
                value={promo}
                onChange={(e) => {
                  setPromo(e.target.value.toUpperCase());
                  setPromoState(null);
                }}
                placeholder="Промокод"
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    checkPromo();
                  }
                }}
                aria-label="Промокод"
                aria-invalid={promoState === "bad"}
                maxLength={30}
                className="input h-10"
              />
              <button type="button" onClick={checkPromo} className="btn btn-secondary btn-s h-10">Застосувати</button>
            </div>
            {promoState === "bad" && <p className="caption mt-1 flex items-center gap-1 text-error" role="alert"><Icon name="alert" size={14} />Промокод не діє або вже закінчився</p>}
            {promoState && promoState !== "bad" && <p className="caption mt-1 text-success">Знижка {promoState.percent}% застосована</p>}
          </div>
          <div className="space-y-2 border-t border-line pt-4 body-s">
            <div className="flex justify-between"><span>Товари</span><span>{formatPrice(subtotal)}</span></div>
            {discount > 0 && <div className="flex justify-between text-success"><span>Знижка</span><span>−{formatPrice(discount)}</span></div>}
            <div className="flex justify-between"><span>Доставка</span><span className="text-fg-muted">{subtotal >= FREE_SHIPPING_FROM ? "безкоштовно" : `за тарифом (${SHIP_ESTIMATE[delivery]})`}</span></div>
            {payment === "cod" && <div className="flex justify-between"><span>Передоплата зараз</span><span>{formatPrice(COD_PREPAY)}</span></div>}
            {payment === "cod" && <div className="flex justify-between"><span>При отриманні</span><span>{formatPrice(Math.max(0, total - COD_PREPAY))} + комісія</span></div>}
          </div>
          <div className="flex justify-between border-t border-line pt-4"><span className="body-m font-semibold">До сплати</span><span className="h4">{formatPrice(total)}</span></div>
          <label className="flex gap-3 caption text-fg-muted">
            <input type="checkbox" name="agree" className="mt-0.5 h-4 w-4 shrink-0 accent-[var(--ws-primary)]" aria-invalid={!!errors.agree} />
            <span>Погоджуюсь з <Link href="/legal/offer" className="underline">публічною офертою</Link> та <Link href="/legal/privacy" className="underline">політикою конфіденційності</Link></span>
          </label>
          {errors.agree && <p className="caption flex items-center gap-1 text-error" role="alert"><Icon name="alert" size={14} />{errors.agree}</p>}
          {errors.form && <p className="caption rounded-s bg-accent-soft p-3 text-error" role="alert">{errors.form}</p>}
          <button className="btn btn-primary btn-l w-full" disabled={sending}>{sending ? "Надсилаємо…" : "Підтвердити замовлення"}</button>
          <p className="caption text-center text-fg-subtle">Менеджер зателефонує протягом години в робочий час</p>
        </aside>
      </form>
    </div>
  );
}
