"use client";

// Онлайн-оплата карткою у футері — як у My Computer Academy: дві кнопки (plata by mono, WayForPay),
// віконце «сума + призначення», далі сторінка банку. Рахунок створює /api/pay/create.
import { useRef, useState } from "react";
import { useLang } from "./LangProvider";

type Provider = "mono" | "wfp";
const NAMES: Record<Provider, string> = { mono: "plata by mono", wfp: "WayForPay" };

export function PayButtons() {
  const { lang, t } = useLang();
  const dlg = useRef<HTMLDialogElement>(null);
  const [provider, setProvider] = useState<Provider>("mono");
  const [amount, setAmount] = useState("");
  const [purpose, setPurpose] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const open = (p: Provider) => { setProvider(p); setError(""); dlg.current?.showModal(); };
  async function pay(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setError("");
    try {
      const r = await fetch("/api/pay/create", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ provider, amount: Number(amount), purpose, lang }) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok || !j.url) throw new Error(j.error || t({ uk: "Не вдалося створити оплату", en: "Couldn't start the payment" }));
      window.location.href = j.url;
    } catch (x) {
      setError((x as Error).message);
      setBusy(false);
    }
  }

  const label = t({ uk: "Онлайн-оплата карткою", en: "Pay online by card" });
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-2">
        {(["mono", "wfp"] as const).map((p) => (
          <button key={p} type="button" onClick={() => open(p)} className="inline-flex h-10 items-center gap-2.5 rounded-full border border-line bg-surface px-4 caption font-bold text-fg transition-colors hover:border-primary">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={p === "mono" ? "/pay/plata.svg" : "/pay/wayforpay.png"} alt={NAMES[p]} width={p === "mono" ? 77 : 79} height={16} className="h-4 w-auto" />
            <span>{label}</span>
          </button>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-1.5" aria-label={t({ uk: "Приймаємо картки", en: "Cards we accept" })}>
        {[["visa.svg", "Visa", 40], ["mc.svg", "Mastercard", 26], ["apple-pay.svg", "Apple Pay", 38], ["google-pay.svg", "Google Pay", 40]].map(([f, alt, w]) => (
          <span key={f as string} className="grid h-7 place-items-center rounded-s border border-line bg-surface px-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/pay/${f}`} alt={alt as string} width={w as number} height={14} className="h-3.5 w-auto" loading="lazy" />
          </span>
        ))}
      </div>

      <dialog ref={dlg} className="m-auto w-[min(420px,calc(100vw-32px))] rounded-m border border-line bg-surface p-0 text-fg backdrop:bg-black/40">
        <form onSubmit={pay} className="space-y-4 p-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="h4">{t({ uk: "Оплата через", en: "Pay with" })} {NAMES[provider]}</p>
              <p className="caption mt-1 text-fg-muted">{t({ uk: "Введіть суму й призначення — далі відкриється сторінка банку.", en: "Enter the amount and what it's for. The bank's payment page opens next." })}</p>
            </div>
            <button type="button" onClick={() => dlg.current?.close()} aria-label={t({ uk: "Закрити", en: "Close" })} className="caption -mr-2 -mt-2 rounded-s px-2 py-1 text-fg-muted hover:text-fg">✕</button>
          </div>
          <label className="block">
            <span className="caption mb-1 block text-fg-muted">{t({ uk: "Сума, грн", en: "Amount, UAH" })}</span>
            <input className="input w-full tabular-nums" type="number" inputMode="decimal" min={1} max={100000} step="0.01" required value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="2400" />
          </label>
          <label className="block">
            <span className="caption mb-1 block text-fg-muted">{t({ uk: "Призначення", en: "What it's for" })}</span>
            <input className="input w-full" required maxLength={120} value={purpose} onChange={(e) => setPurpose(e.target.value)} placeholder={t({ uk: "Замовлення T-1024", en: "Order T-1024" })} />
          </label>
          {error && <p role="alert" className="caption text-error">{error}</p>}
          <button type="submit" disabled={busy} className="btn btn-primary w-full">{busy ? t({ uk: "Створюємо оплату…", en: "Starting the payment…" }) : t({ uk: "Перейти до оплати →", en: "Go to payment →" })}</button>
          <p className="caption text-center text-fg-subtle">{t({ uk: "Оплата на рахунок ФОП, будь-якою карткою, зокрема іноземного банку.", en: "Paid to the sole proprietor's account. Any card works, including foreign banks." })}</p>
        </form>
      </dialog>
    </div>
  );
}
