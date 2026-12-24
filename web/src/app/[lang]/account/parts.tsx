"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { formatPrice, getProduct, ptext } from "@/lib/catalog";
import { carrierLabel, statusLabel, STATUS_COLOR, trackingUrl } from "@/lib/shop-meta";
import { useStore } from "@/lib/store";
import { Icon } from "@/components/Icon";
import { NpAddress } from "@/components/NpAddress";
import { PageHead } from "@/components/PageHead";
import { EmptyState } from "@/components/EmptyState";
import { useLang } from "@/components/LangProvider";
import { LOCALE } from "@/lib/i18n";

const T = {
  uk: {
    generic: "Щось пішло не так. Спробуйте ще раз.",
    title: "Кабінет покупця", lead: "Ваші замовлення й ТТН, дані для доставки, обране й кошик — на всіх пристроях.",
    soonPre: "Вхід у кабінет запрацює найближчим часом. Замовлення можна оформити й без нього — ", soonLink: "до каталогу", soonPost: ".",
    phone: "Номер телефону", phoneHint: "", wait: "Зачекайте…", getCode: "Отримати код у Telegram", codeNote: "Код надішле наш бот у Telegram. SMS не потрібні.",
    firstTime: "Перший вхід з цим номером",
    steps: ["Відкрийте бота й натисніть «Start».", "Поділіться номером кнопкою в чаті — так ми переконаємося, що номер ваш.", "Бот надішле 6 цифр — введіть їх нижче."],
    openBot: "Відкрити бота в Telegram", sentPre: "Код надіслано в Telegram. Не прийшов? ", sentLink: "Відкрийте бота", sentPost: ".",
    codeLabel: "Код із Telegram", checking: "Перевіряю…", signIn: "Увійти", changePhone: "Змінити номер",
    saved: "Збережено", cabinet: "Кабінет", favorites: "Обране", logout: "Вийти", myOrders: "Мої замовлення",
    noOrders: "Замовлень з цим номером ще немає.", toCatalog: "Перейти в каталог", total: "Разом", onDelivery: "при отриманні", ttn: "ТТН",
    shipData: "Дані для доставки", shipHint: "Підставимо в оформлення замовлення.", name: "Імʼя та прізвище", save: "Зберегти",
  },
  en: {
    generic: "Something went wrong. Please try again.",
    title: "Your account", lead: "Your orders and tracking numbers, delivery details, favourites and bag, on every device.",
    soonPre: "Sign-in will be available soon. You can still place an order without an account: ", soonLink: "go to the catalogue", soonPost: ".",
    phone: "Phone number", phoneHint: "Ukrainian number, starting with +380", wait: "Please wait…", getCode: "Get a code in Telegram", codeNote: "Our Telegram bot will send you the code. No SMS needed.",
    firstTime: "First sign-in with this number",
    steps: ["Open the bot and tap Start.", "Share your number with the button in the chat, so we know the number is yours.", "The bot will send you 6 digits. Enter them below."],
    openBot: "Open the bot in Telegram", sentPre: "We've sent the code to Telegram. Didn't get it? ", sentLink: "Open the bot", sentPost: ".",
    codeLabel: "Code from Telegram", checking: "Checking…", signIn: "Sign in", changePhone: "Change number",
    saved: "Saved", cabinet: "Account", favorites: "Favourites", logout: "Sign out", myOrders: "My orders",
    noOrders: "No orders with this number yet.", toCatalog: "Go to the catalogue", total: "Total", onDelivery: "on delivery", ttn: "Tracking",
    shipData: "Delivery details", shipHint: "We'll fill them in at checkout.", name: "First and last name", save: "Save",
  },
};

async function post(url: string, body: unknown, method = "POST", generic = T.uk.generic) {
  const r = await fetch(url, { method, headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || generic);
  return j;
}

// ---------- Вхід: телефон → (перший раз — бот у Telegram) → код ----------

export function LoginFlow({ enabled }: { enabled: boolean }) {
  const router = useRouter();
  const { refreshAccount } = useStore();
  const { lang, href } = useLang();
  const t = T[lang];
  const [phone, setPhone] = useState("+380");
  const [step, setStep] = useState<{ mode: "code" | "link"; rid: string; link: string } | null>(null);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  const start = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true); setErr("");
    try { setStep(await post("/api/account/login", { phone }, "POST", t.generic)); setCode(""); } catch (x) { setErr((x as Error).message); }
    setBusy(false);
  };
  const verify = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true); setErr("");
    try {
      await post("/api/account/verify", { rid: step?.rid, code }, "POST", t.generic);
      await refreshAccount();
      router.refresh();
    } catch (x) { setErr((x as Error).message); setBusy(false); }
  };

  return (
    <div className="container-ws pb-[var(--ws-section-y)]">
      <PageHead lang={lang} crumbs={[{ label: t.cabinet }]} title={t.title} lead={t.lead} />
      <div className="w-full max-w-(--measure-s)">
        {!enabled ? (
          <p className="note mt-6">{t.soonPre}<Link href={href("/catalog")} className="underline">{t.soonLink}</Link>{t.soonPost}</p>
        ) : !step ? (
          <form onSubmit={start} className="mt-8 space-y-4">
            <label className="block">
              <span className="body-s mb-1.5 block font-medium">{t.phone}</span>
              <input className="input" type="tel" inputMode="tel" autoComplete="tel" value={phone} onChange={(e) => setPhone(e.target.value)} aria-invalid={!!err} />
              {t.phoneHint && <span className="caption mt-1 block text-fg-subtle">{t.phoneHint}</span>}
            </label>
            <button className="btn btn-primary btn-l w-full" disabled={busy}>{busy ? t.wait : t.getCode}</button>
            <p className="caption text-fg-subtle">{t.codeNote}</p>
          </form>
        ) : (
          <form onSubmit={verify} className="mt-8 space-y-4">
            {step.mode === "link" ? (
              <div className="rounded-m border border-line bg-surface p-5">
                <p className="body-s font-semibold">{t.firstTime}</p>
                <ol className="body-s mt-2 list-decimal space-y-1 pl-5 text-fg-muted">
                  {t.steps.map((s) => <li key={s}>{s}</li>)}
                </ol>
                <a href={step.link} target="_blank" rel="noopener noreferrer" className="btn btn-secondary mt-4 w-full"><Icon name="telegram" size={18} /> {t.openBot}</a>
              </div>
            ) : (
              <p className="body-s rounded-s bg-primary-soft p-4">{t.sentPre}<a href={step.link} target="_blank" rel="noopener noreferrer" className="underline">{t.sentLink}</a>{t.sentPost}</p>
            )}
            <label className="block">
              <span className="body-s mb-1.5 block font-medium">{t.codeLabel}</span>
              <input className="input text-center tracking-[0.4em] tabular-nums" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} aria-invalid={!!err} />
            </label>
            <button className="btn btn-primary btn-l w-full" disabled={busy || code.length !== 6}>{busy ? t.checking : t.signIn}</button>
            <button type="button" className="body-s w-full text-fg-muted underline underline-offset-4" onClick={() => { setStep(null); setErr(""); }}>{t.changePhone}</button>
          </form>
        )}
        {err && <p role="alert" className="body-s mt-4 flex items-center gap-2 text-error"><Icon name="alert" size={18} />{err}</p>}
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
  const { lang, href } = useLang();
  const t = T[lang];
  const [saved, setSaved] = useState("");
  const [err, setErr] = useState("");

  const save = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setSaved(""); setErr("");
    try {
      await post("/api/account/profile", Object.fromEntries(["name", "email", "city", "branch", "npCityRef", "npWhRef"].map((k) => [k, String(f.get(k) || "")])), "PUT", t.generic);
      setSaved(t.saved);
      refreshAccount();
    } catch (x) { setErr((x as Error).message); }
  };
  // Назва з замовлення збережена українською; на /en показуємо поточну англійську назву товару.
  const itemName = (slug: string, name: string) => { const p = lang === "en" ? getProduct(slug) : undefined; return p ? ptext(p, lang).name : name; };
  const logout = async () => {
    await post("/api/account/logout", {}).catch(() => {});
    await refreshAccount();
    router.refresh();
  };

  return (
    <div className="container-ws pb-[var(--ws-section-y)]">
      <PageHead lang={lang} crumbs={[{ label: t.cabinet }]} title={t.cabinet} className="mb-8">
        <div className="mt-3 flex flex-wrap items-center justify-between gap-4">
          <p className="body-m tabular-nums text-fg-muted">{phone}</p>
          <div className="flex gap-2">
            <Link href={href("/favorites")} className="btn btn-secondary btn-m"><Icon name="heart" size={18} /> {t.favorites}{favorites.length ? ` · ${favorites.length}` : ""}</Link>
            <button onClick={logout} className="btn btn-secondary btn-m">{t.logout}</button>
          </div>
        </div>
      </PageHead>

      <div className="grid gap-10 lg:grid-cols-[1fr_380px]">
        <section>
          <h2 className="h4 mb-4">{t.myOrders}</h2>
          {orders.length === 0 ? (
            <EmptyState
              className="rounded-m border border-dashed border-line-strong"
              icon="box"
              title={t.noOrders}
              actions={<Link href={href("/catalog")} className="btn btn-primary">{t.toCatalog}</Link>}
            />
          ) : (
            <ul className="space-y-3">
              {orders.map((o) => {
                const track = o.ttn ? trackingUrl(o.carrier, o.ttn) : null;
                const due = o.payment === "cod" && !o.paid ? o.total - (o.prepaid || 0) : 0;
                return (
                  <li key={o.number} className="rounded-m border border-line bg-surface p-4 sm:p-5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="body-s font-semibold">{lang === "en" ? "No." : "№"} {o.number}</span>
                      <span className="caption rounded-xs px-2 py-0.5 font-semibold" style={{ color: STATUS_COLOR[o.status] ?? "var(--ws-fg-subtle)", background: `color-mix(in srgb, ${STATUS_COLOR[o.status] ?? "var(--ws-fg-subtle)"} 12%, transparent)` }}>{statusLabel(o.status, lang)}</span>
                    </div>
                    <p className="caption mt-1 text-fg-subtle">{new Date(o.created_at).toLocaleDateString(LOCALE[lang])} · {carrierLabel(o.carrier, lang)}: {o.city}, {o.branch}</p>
                    <ul className="body-s mt-3 space-y-1">
                      {o.items.map((i) => (
                        <li key={i.slug + i.size} className="flex justify-between gap-3">
                          <Link href={href(`/product/${i.slug}`)} className="min-w-0 truncate hover:underline">{itemName(i.slug, i.name)}, {i.size}{i.qty > 1 ? ` × ${i.qty}` : ""}</Link>
                          <span className="shrink-0">{formatPrice(i.price * i.qty)}</span>
                        </li>
                      ))}
                    </ul>
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
                      <span className="body-s">{t.total} <b>{formatPrice(o.total)}</b>{due > 0 && <span className="text-fg-muted"> · {t.onDelivery} {formatPrice(due)}</span>}</span>
                      {o.ttn && (track
                        ? <a href={track} target="_blank" rel="noopener noreferrer" className="caption font-semibold text-primary underline underline-offset-2">{t.ttn} {o.ttn}{o.np_status ? ` · ${o.np_status}` : ""}</a>
                        : <span className="caption">{t.ttn} {o.ttn}</span>)}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <aside className="h-fit rounded-m border border-line bg-surface p-5">
          <h2 className="h5">{t.shipData}</h2>
          <p className="caption mt-1 text-fg-subtle">{t.shipHint}</p>
          <form onSubmit={save} className="mt-4 space-y-3">
            <label className="block"><span className="body-s mb-1 block">{t.name}</span><input name="name" defaultValue={initial.name} autoComplete="name" className="input" /></label>
            <label className="block"><span className="body-s mb-1 block">E-mail</span><input name="email" type="email" defaultValue={initial.email} autoComplete="email" className="input" /></label>
            <NpAddress mode="np-branch" initial={{ city: initial.city, branch: initial.branch, cityRef: initial.cityRef, whRef: initial.whRef }} />
            <button className="btn btn-primary w-full">{t.save}</button>
            {saved && <p role="status" className="body-s text-success">{saved}</p>}
            {err && <p role="alert" className="body-s text-error">{err}</p>}
          </form>
        </aside>
      </div>
    </div>
  );
}
