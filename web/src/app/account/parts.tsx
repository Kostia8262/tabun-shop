"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { formatPrice } from "@/lib/catalog";
import { carrierLabel, statusLabel, STATUS_COLOR, trackingUrl } from "@/lib/shop-meta";
import { useStore } from "@/lib/store";
import { Icon } from "@/components/Icon";
import { NpAddress } from "@/components/NpAddress";

async function post(url: string, body: unknown, method = "POST") {
  const r = await fetch(url, { method, headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || "Щось пішло не так. Спробуйте ще раз.");
  return j;
}

// ---------- Вхід: телефон → (перший раз — бот у Telegram) → код ----------

export function LoginFlow({ enabled }: { enabled: boolean }) {
  const router = useRouter();
  const { refreshAccount } = useStore();
  const [phone, setPhone] = useState("+380");
  const [step, setStep] = useState<{ mode: "code" | "link"; rid: string; link: string } | null>(null);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  const start = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true); setErr("");
    try { setStep(await post("/api/account/login", { phone })); setCode(""); } catch (x) { setErr((x as Error).message); }
    setBusy(false);
  };
  const verify = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true); setErr("");
    try {
      await post("/api/account/verify", { rid: step?.rid, code });
      await refreshAccount();
      router.refresh();
    } catch (x) { setErr((x as Error).message); setBusy(false); }
  };

  return (
    <div className="container-ws flex justify-center py-14">
      <div className="w-full max-w-[440px]">
        <h1 className="h2">Кабінет покупця</h1>
        <p className="body-m mt-3 text-fg-muted">Ваші замовлення й ТТН, дані для доставки, обране й кошик — на всіх пристроях.</p>
        {!enabled ? (
          <p className="note mt-6">Вхід у кабінет запрацює найближчим часом. Замовлення можна оформити й без нього — <Link href="/catalog" className="underline">до каталогу</Link>.</p>
        ) : !step ? (
          <form onSubmit={start} className="mt-8 space-y-4">
            <label className="block">
              <span className="body-s mb-1.5 block font-medium">Номер телефону</span>
              <input className="input" type="tel" inputMode="tel" autoComplete="tel" value={phone} onChange={(e) => setPhone(e.target.value)} aria-invalid={!!err} />
            </label>
            <button className="btn btn-primary btn-l w-full" disabled={busy}>{busy ? "Зачекайте…" : "Отримати код у Telegram"}</button>
            <p className="caption text-fg-subtle">Код надішле наш бот у Telegram. SMS не потрібні.</p>
          </form>
        ) : (
          <form onSubmit={verify} className="mt-8 space-y-4">
            {step.mode === "link" ? (
              <div className="rounded-m border border-line bg-surface p-5">
                <p className="body-s font-semibold">Перший вхід з цим номером</p>
                <ol className="body-s mt-2 list-decimal space-y-1 pl-5 text-fg-muted">
                  <li>Відкрийте бота й натисніть «Start».</li>
                  <li>Поділіться номером кнопкою в чаті — так ми переконаємося, що номер ваш.</li>
                  <li>Бот надішле 6 цифр — введіть їх нижче.</li>
                </ol>
                <a href={step.link} target="_blank" rel="noopener noreferrer" className="btn btn-secondary mt-4 w-full"><Icon name="telegram" size={18} /> Відкрити бота в Telegram</a>
              </div>
            ) : (
              <p className="body-s rounded-s bg-primary-soft p-4">Код надіслано в Telegram. Не прийшов? <a href={step.link} target="_blank" rel="noopener noreferrer" className="underline">Відкрийте бота</a>.</p>
            )}
            <label className="block">
              <span className="body-s mb-1.5 block font-medium">Код із Telegram</span>
              <input className="input text-center tracking-[0.4em] tabular-nums" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} aria-invalid={!!err} />
            </label>
            <button className="btn btn-primary btn-l w-full" disabled={busy || code.length !== 6}>{busy ? "Перевіряю…" : "Увійти"}</button>
            <button type="button" className="body-s w-full text-fg-muted underline underline-offset-4" onClick={() => { setStep(null); setErr(""); }}>Змінити номер</button>
          </form>
        )}
        {err && <p role="alert" className="body-s mt-4 flex items-center gap-2 text-error"><Icon name="alert" size={16} />{err}</p>}
      </div>
    </div>
  );
}

// ---------- Профіль ----------

type Order = {
  number: string; status: string; payment: string; paid: number; prepaid: number; carrier: string; city: string; branch: string;
  ttn: string | null; total: number; np_status: string | null; created_at: string; items: { slug: string; size: string; name: string; qty: number; price: number }[];
};
type Initial = { name: string; email: string; city: string; branch: string; cityRef: string; whRef: string };

export function Profile({ phone, initial, orders }: { phone: string; initial: Initial; orders: Order[] }) {
  const router = useRouter();
  const { refreshAccount, favorites } = useStore();
  const [saved, setSaved] = useState("");
  const [err, setErr] = useState("");

  const save = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setSaved(""); setErr("");
    try {
      await post("/api/account/profile", Object.fromEntries(["name", "email", "city", "branch", "npCityRef", "npWhRef"].map((k) => [k, String(f.get(k) || "")])), "PUT");
      setSaved("Збережено");
      refreshAccount();
    } catch (x) { setErr((x as Error).message); }
  };
  const logout = async () => {
    await post("/api/account/logout", {}).catch(() => {});
    await refreshAccount();
    router.refresh();
  };

  return (
    <div className="container-ws pb-[var(--ws-section-y)]">
      <div className="flex flex-wrap items-end justify-between gap-4 py-8">
        <div>
          <h1 className="h2">Кабінет</h1>
          <p className="body-m mt-2 tabular-nums text-fg-muted">{phone}</p>
        </div>
        <div className="flex gap-2">
          <Link href="/favorites" className="btn btn-secondary btn-s"><Icon name="heart" size={16} /> Обране{favorites.length ? ` · ${favorites.length}` : ""}</Link>
          <button onClick={logout} className="btn btn-secondary btn-s">Вийти</button>
        </div>
      </div>

      <div className="grid gap-10 lg:grid-cols-[1fr_380px]">
        <section>
          <h2 className="h4 mb-4">Мої замовлення</h2>
          {orders.length === 0 ? (
            <div className="rounded-m border border-dashed border-line-strong px-6 py-12 text-center">
              <p className="body-m">Замовлень з цим номером ще немає.</p>
              <Link href="/catalog" className="btn btn-primary mt-5">Перейти в каталог</Link>
            </div>
          ) : (
            <ul className="space-y-3">
              {orders.map((o) => {
                const track = o.ttn ? trackingUrl(o.carrier, o.ttn) : null;
                const due = o.payment === "cod" && !o.paid ? o.total - (o.prepaid || 0) : 0;
                return (
                  <li key={o.number} className="rounded-m border border-line bg-surface p-4 sm:p-5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="body-s font-semibold">№ {o.number}</span>
                      <span className="caption rounded-xs px-2 py-0.5 font-semibold" style={{ color: STATUS_COLOR[o.status], background: `${STATUS_COLOR[o.status] ?? "#7a716a"}1f` }}>{statusLabel(o.status)}</span>
                    </div>
                    <p className="caption mt-1 text-fg-subtle">{new Date(o.created_at).toLocaleDateString("uk-UA")} · {carrierLabel(o.carrier)}: {o.city}, {o.branch}</p>
                    <ul className="body-s mt-3 space-y-1">
                      {o.items.map((i) => (
                        <li key={i.slug + i.size} className="flex justify-between gap-3">
                          <Link href={`/product/${i.slug}`} className="min-w-0 truncate hover:underline">{i.name}, {i.size}{i.qty > 1 ? ` × ${i.qty}` : ""}</Link>
                          <span className="shrink-0">{formatPrice(i.price * i.qty)}</span>
                        </li>
                      ))}
                    </ul>
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
                      <span className="body-s">Разом <b>{formatPrice(o.total)}</b>{due > 0 && <span className="text-fg-muted"> · при отриманні {formatPrice(due)}</span>}</span>
                      {o.ttn && (track
                        ? <a href={track} target="_blank" rel="noopener noreferrer" className="caption font-semibold text-primary underline underline-offset-2">ТТН {o.ttn}{o.np_status ? ` · ${o.np_status}` : ""}</a>
                        : <span className="caption">ТТН {o.ttn}</span>)}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <aside className="h-fit rounded-m border border-line bg-surface p-5">
          <h2 className="h5">Дані для доставки</h2>
          <p className="caption mt-1 text-fg-subtle">Підставимо в оформлення замовлення.</p>
          <form onSubmit={save} className="mt-4 space-y-3">
            <label className="block"><span className="body-s mb-1 block">Імʼя та прізвище</span><input name="name" defaultValue={initial.name} autoComplete="name" className="input" /></label>
            <label className="block"><span className="body-s mb-1 block">E-mail</span><input name="email" type="email" defaultValue={initial.email} autoComplete="email" className="input" /></label>
            <NpAddress mode="np-branch" initial={{ city: initial.city, branch: initial.branch, cityRef: initial.cityRef, whRef: initial.whRef }} />
            <button className="btn btn-primary w-full">Зберегти</button>
            {saved && <p role="status" className="body-s text-success">{saved}</p>}
            {err && <p role="alert" className="body-s text-error">{err}</p>}
          </form>
        </aside>
      </div>
    </div>
  );
}
