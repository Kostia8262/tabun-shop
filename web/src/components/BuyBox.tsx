"use client";

import { useEffect, useRef, useState } from "react";
import { usePresence } from "@/lib/usePresence";
import { useDialog } from "@/lib/useDialog";
import { SIZES, SIZE_TABLE, formatPrice, getProduct, ptext, totalStock, type Size } from "@/lib/catalog";
import { useStore } from "@/lib/store";
import { useLang } from "./LangProvider";
import { Icon } from "./Icon";
import { FavoriteButton } from "./ProductCard";
import { Badge, badgeLabel, productBadges } from "./Badge";
import { TrustList } from "./TrustList";

export { SIZE_TABLE };

const T = {
  uk: {
    size: "Розмір", chest: "Груди, см", length: "Довжина, см", sleeve: "Рукав, см",
    soldOut: "Немає в наявності", embroidery: "Вишивка",
    sizeGuide: "Таблиця розмірів", lastOne: "остання", chooseSize: "Оберіть розмір", chooseCta: "Обрати розмір",
    lastLeft: "Залишилась остання куртка в цьому розмірі", add: "Додати в кошик", added: "Додано",
    customQ: "Хочете цей мотив на своїй куртці?", customLink: "Вишивка на замовлення від 21 дня",
    close: "Закрити",
    fits: (s: string, chest: string, len: string, sleeve: string) => `${s}: груди ${chest} см, довжина ${len} см, рукав ${sleeve} см.`,
    between: "Між розмірами — беріть більший: денім не тягнеться.",
    measure: "Міряйте по найширшій частині грудей. Між розмірами — беріть більший: денім не тягнеться.",
    fitTitle: "Посадка", fitSmall: "Маломірить", fitTrue: "В розмір", fitLarge: "Великомірить",
    fitNote: "Вільний вестерн-крій. Носитимете на светр чи худі — беріть більший.",
    fitNoteSherpa: "З утеплювачем куртка тісніша на пів розміру: між двома розмірами беріть більший.",
    facts: { denim: "Денім 12 oz, 100% бавовна", stitch: "Машинна вишивка гладдю", sherpa: "Утеплена шерпою" },
    tabTable: "Таблиця", tabHow: "Як зняти мірки", allSizes: "Уся таблиця розмірів",
    how: [["Груди", "сантиметр горизонтально через найширші точки, під пахвами. Не затягуйте."], ["Довжина спинки", "від шийного хребця (кісточка внизу шиї) до місця, де хочете бачити низ куртки."], ["Рукав", "від плечового шва до кісточки зап’ястя, рука трохи зігнута."]],
    notifyCta: "Повідомити про надходження", notifyTitle: (s: string) => `Розміру ${s} зараз немає`,
    notifyLead: "Залиште телефон або email — напишемо, щойно він з’явиться. Якщо входили в кабінет через Telegram, повідомить бот.",
    contact: "Телефон або email", notifyBtn: "Повідомити мене", sending: "Надсилаю…",
    notifyDone: (s: string) => `Готово. Напишемо, щойно розмір ${s} з’явиться.`, notifyErr: "Не вдалося зберегти. Спробуйте ще раз або напишіть нам.",
    pickSizeNotify: "Оберіть розмір — повідомимо, коли він з’явиться",
  },
  en: {
    size: "Size", chest: "Chest, cm", length: "Length, cm", sleeve: "Sleeve, cm",
    soldOut: "Out of stock", embroidery: "Embroidery",
    sizeGuide: "Size guide", lastOne: "last one", chooseSize: "Choose a size", chooseCta: "Choose a size",
    lastLeft: "Only one jacket left in this size", add: "Add to bag", added: "Added",
    customQ: "Want this design on your own jacket?", customLink: "Custom embroidery from 21 days",
    close: "Close",
    fits: (s: string, chest: string, len: string, sleeve: string) => `${s}: chest ${chest} cm, length ${len} cm, sleeve ${sleeve} cm.`,
    between: "Between sizes? Go up one: denim doesn't stretch.",
    measure: "Measure around the fullest part of your chest. Between sizes? Go up one: denim doesn't stretch.",
    fitTitle: "Fit", fitSmall: "Runs small", fitTrue: "True to size", fitLarge: "Runs large",
    fitNote: "Relaxed western cut. Wearing it over a jumper or hoodie? Size up.",
    fitNoteSherpa: "The lining makes it half a size snugger: between two sizes, go up one.",
    facts: { denim: "12 oz denim, 100% cotton", stitch: "Machine satin-stitch embroidery", sherpa: "Sherpa-lined" },
    tabTable: "Size chart", tabHow: "How to measure", allSizes: "Full size guide",
    how: [["Chest", "run the tape horizontally around the fullest part, under the arms. Don’t pull it tight."], ["Back length", "from the bone at the base of your neck down to where you’d like the jacket to end."], ["Sleeve", "from the shoulder seam to the wrist bone, with your arm slightly bent."]],
    notifyCta: "Notify me when available", notifyTitle: (s: string) => `Size ${s} is out of stock`,
    notifyLead: "Leave a phone number or email and we’ll let you know as soon as it’s back. If you signed in via Telegram, our bot will message you.",
    contact: "Phone or email", notifyBtn: "Notify me", sending: "Sending…",
    notifyDone: (s: string) => `Done. We’ll let you know when size ${s} is back.`, notifyErr: "Couldn’t save that. Try again or message us.",
    pickSizeNotify: "Choose a size and we’ll let you know when it’s back",
  },
};

export function SizeTable() {
  const { lang } = useLang();
  const t = T[lang];
  return (
    <table className="w-full body-s">
      <thead>
        <tr className="border-b border-line text-left caption text-fg-subtle">
          <th className="py-2 font-medium">{t.size}</th><th className="font-medium">UA</th><th className="font-medium">{t.chest}</th><th className="font-medium">{t.length}</th><th className="font-medium">{t.sleeve}</th>
        </tr>
      </thead>
      <tbody>
        {SIZE_TABLE.map((r) => (
          <tr key={r[0]} className="border-b border-line">
            {r.map((c, i) => <td key={i} className={`py-2.5 ${i === 0 ? "font-bold" : ""}`}>{c}</td>)}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

// Телефон: липка панель знизу з ціною й кнопкою. Її висоту пишемо в --ws-buybar-h на <html>,
// щоб кнопка месенджера й банер cookie піднялись над нею, а низ сторінки не ховався під панеллю.
const MOBILE = "(max-width: 1023.98px)";

export function BuyBox({ slug }: { slug: string }) {
  const p = getProduct(slug)!;
  const { lang, href } = useLang();
  const t = T[lang];
  const txt = ptext(p, lang);
  const { add } = useStore();
  const [size, setSize] = useState<Size | null>(null);
  const [err, setErr] = useState(false);
  const [guide, setGuide] = useState(false);
  const [tab, setTab] = useState<"table" | "how">("table");
  const [contact, setContact] = useState("");
  const [wait, setWait] = useState<{ state: "idle" | "sending" | "done" | "error"; msg?: string; size?: string }>({ state: "idle" });
  const contactRef = useRef<HTMLInputElement>(null);
  const guideRef = useDialog<HTMLDivElement>(guide, () => setGuide(false));
  const guideP = usePresence(guide, 260);
  const [added, setAdded] = useState(false); // кнопка на мить показує «Додано ✓»
  const [shake, setShake] = useState(0);
  const [barOn, setBarOn] = useState(false);
  const mainRef = useRef<HTMLDivElement>(null);
  const sizesRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const soldOut = totalStock(p) === 0;
  const row = size ? SIZE_TABLE.find((r) => r[0] === size) : undefined;
  const sizeOut = !!size && p.stock[size] <= 0; // обрано розмір, якого немає, — пропонуємо підписку
  const sherpa = p.model === "sherpa";

  useEffect(() => {
    if (!added) return;
    const id = window.setTimeout(() => setAdded(false), 1800);
    return () => window.clearTimeout(id);
  }, [added]);

  // Панель — щоразу, коли основної кнопки не видно: і до неї (на телефоні вона нижче першого екрана, ціна й «Купити»
  // мають бути під пальцем одразу, як у Rozetka і Prom), і після неї. Видно саму кнопку — панель ховається, щоб не дублювати.
  useEffect(() => {
    const el = mainRef.current;
    if (!el || soldOut) return;
    const io = new IntersectionObserver(([e]) => setBarOn(!e.isIntersecting), { threshold: 0 });
    io.observe(el);
    return () => io.disconnect();
  }, [soldOut]);

  useEffect(() => {
    const root = document.documentElement;
    const apply = () => {
      const h = barOn && window.matchMedia(MOBILE).matches ? barRef.current?.offsetHeight ?? 0 : 0;
      root.toggleAttribute("data-buybar", !!h); // поки панель видно, кругла кнопка чату схована — вона в самій панелі
      if (h) {
        root.style.setProperty("--ws-buybar-h", `${h}px`);
        document.body.style.paddingBottom = `${h}px`;
      } else {
        root.style.removeProperty("--ws-buybar-h");
        document.body.style.paddingBottom = "";
      }
    };
    apply();
    window.addEventListener("resize", apply);
    return () => {
      window.removeEventListener("resize", apply);
      root.style.removeProperty("--ws-buybar-h");
      root.removeAttribute("data-buybar");
      document.body.style.paddingBottom = "";
    };
  }, [barOn]);

  const askSize = () => {
    setErr(true);
    setShake((n) => n + 1);
  };

  const onAdd = () => {
    if (!size) return askSize();
    if (sizeOut) return contactRef.current?.focus();
    add(slug, size);
    setAdded(true);
  };

  const sendWait = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!size || wait.state === "sending") return;
    setWait({ state: "sending" });
    try {
      const r = await fetch("/api/waitlist", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ slug, size, contact, lang }) });
      const j = (await r.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (r.ok && j.ok) setWait({ state: "done", size });
      else setWait({ state: "error", msg: j.error || t.notifyErr });
    } catch {
      setWait({ state: "error", msg: t.notifyErr });
    }
  };

  // З панелі без розміру: ведемо до чипів і підсвічуємо їх.
  const fromBar = () => {
    if (size) return onAdd();
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    sizesRef.current?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "center" });
    askSize();
  };

  const addLabel = (withSize: boolean) =>
    added ? (
      <span key="added" className="anim-fade flex items-center gap-2"><Icon name="check" size={18} /> {t.added}</span>
    ) : (
      <span key="add" className="anim-fade flex items-center gap-2"><Icon name="bag" size={18} /> {soldOut ? t.soldOut : withSize && size ? `${t.add} · ${size}` : t.add}</span>
    );

  return (
    <div>
      <div className="flex flex-wrap gap-2">
        {productBadges(p, lang).map((b) => <Badge key={b.tone} tone={b.tone}>{b.label}</Badge>)}
        {!soldOut && <Badge tone="instock">{badgeLabel("instock", lang)}</Badge>}
      </div>
      <h1 className="h3 mt-4">{txt.name}</h1>
      <p className="body-s mt-2 text-fg-muted">{t.embroidery}: {txt.embroidery}</p>
      <ul className="body-s mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-fg-muted" aria-label={lang === "en" ? "Key details" : "Головне про куртку"}>
        <li className="flex items-center gap-1.5"><Icon name="needle" size={16} className="shrink-0 text-accent" /> {t.facts.stitch}</li>
        <li className="flex items-center gap-1.5"><Icon name="tag" size={16} className="shrink-0 text-accent" /> {t.facts.denim}</li>
        {p.insulated && <li className="flex items-center gap-1.5"><Icon name="check" size={16} className="shrink-0 text-accent" /> {t.facts.sherpa}</li>}
      </ul>
      <p className="h4 mt-4">
        <span className={p.oldPrice ? "text-accent" : ""}>{formatPrice(p.price)}</span>
        {p.oldPrice && <s className="body-m ml-3 text-fg-subtle">{formatPrice(p.oldPrice)}</s>}
      </p>

      <div ref={sizesRef}>
        <div className="mt-6 flex items-center justify-between">
          <p className="label-m">{t.size}{size ? `: ${size}` : ""}</p>
          <button className="link-arrow" onClick={() => setGuide(true)}>{t.sizeGuide} <Icon name="ruler" size={14} /></button>
        </div>
        <div
          className={`mt-3 flex flex-wrap items-start gap-2 rounded-s outline-offset-4 transition-[outline-color] duration-(--dur-base) ${err ? "outline-2 outline-error" : "outline-2 outline-transparent"}`}
          role="radiogroup"
          aria-label={t.size}
        >
          {SIZES.map((s) => {
            const out = p.stock[s] <= 0;
            const last = p.stock[s] === 1;
            return (
              <div key={s} className="flex flex-col items-center gap-1">
                <button
                  role="radio"
                  aria-checked={size === s}
                  aria-describedby={last ? `last-${s}` : undefined}
                  aria-label={out ? `${s} — ${t.soldOut.toLowerCase()}` : undefined}
                  data-out={out || undefined}
                  onClick={() => {
                    setSize(s);
                    setErr(false);
                    if (wait.size !== s) setWait({ state: "idle" });
                  }}
                  className="chip min-w-[52px]"
                >
                  {s}
                </button>
                {last && <span id={`last-${s}`} className="caption text-accent">{t.lastOne}</span>}
              </div>
            );
          })}
        </div>
        {err && <p key={shake} className="anim-notify caption mt-2 flex items-center gap-1 text-error" role="alert"><Icon name="alert" size={14} /> {soldOut ? t.pickSizeNotify : t.chooseSize}</p>}
        {size && p.stock[size] === 1 && <p className="caption mt-2 text-accent">{t.lastLeft}</p>}
        {row && !sizeOut && <p className="caption mt-3 font-bold text-fg">{t.fits(row[0], row[2], row[3], row[4])}</p>}

        {sizeOut && size && (
          <form onSubmit={sendWait} className="mt-4 rounded-m border border-line bg-surface-alt p-4" aria-live="polite">
            <p className="label-m">{t.notifyTitle(size)}</p>
            {wait.state === "done" && wait.size === size ? (
              <p className="body-s mt-2 flex items-start gap-2 text-success"><Icon name="check" size={18} className="mt-0.5 shrink-0" /> {t.notifyDone(size)}</p>
            ) : (
              <>
                <p className="caption mt-1 text-fg-muted">{t.notifyLead}</p>
                <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                  <label className="min-w-0 flex-1">
                    <span className="sr-only">{t.contact}</span>
                    <input ref={contactRef} value={contact} onChange={(e) => setContact(e.target.value)} required maxLength={120} autoComplete="tel" inputMode="email" placeholder={t.contact} className="input w-full" />
                  </label>
                  <button type="submit" className="btn btn-secondary shrink-0" disabled={wait.state === "sending"}>{wait.state === "sending" ? t.sending : t.notifyBtn}</button>
                </div>
                {wait.state === "error" && <p className="caption mt-2 text-error" role="alert">{wait.msg}</p>}
              </>
            )}
          </form>
        )}

        <FitScale sherpa={sherpa} t={t} />
      </div>

      <div ref={mainRef} className="mt-6 flex gap-3">
        {soldOut || sizeOut ? (
          <button className="btn btn-l btn-primary min-w-0 flex-1 whitespace-normal text-center leading-tight" onClick={onAdd}>
            <span className="flex min-w-0 items-center gap-2"><Icon name="bell" size={18} className="shrink-0" /> {t.notifyCta}</span>
          </button>
        ) : (
          <button className={`btn btn-l flex-1 ${added ? "btn-primary !bg-success" : "btn-primary"}`} onClick={onAdd} aria-live="polite">
            {addLabel(false)}
          </button>
        )}
        <FavoriteButton slug={slug} className="h-[52px] w-[52px] border border-line-strong" />
      </div>

      <p className="body-s mt-4 text-fg-muted">
        {t.customQ} <a href={href(`/custom?ref=${slug}`)} className="text-accent underline underline-offset-2">{t.customLink}</a>
      </p>

      <TrustList lang={lang} variant="compact" className="mt-6" />

      {!soldOut && (
        <div
          ref={barRef}
          aria-hidden={!barOn}
          inert={!barOn}
          className={`fixed inset-x-0 bottom-0 z-(--z-overlay) border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] transition-transform duration-(--dur-base) ease-(--ease-out) motion-reduce:transition-none lg:hidden ${barOn ? "translate-y-0" : "translate-y-full"}`}
        >
          <div className="container-ws flex items-center gap-3 py-3">
            <button
              type="button"
              data-msg-toggle
              onClick={() => window.dispatchEvent(new Event("tabun:messengers"))}
              aria-label={lang === "en" ? "Message us" : "Написати нам у месенджер"}
              className="grid h-11 w-11 shrink-0 place-items-center rounded-s border border-line-strong text-fg"
            >
              <Icon name="chat" size={20} />
            </button>
            {/* Лише ціна: з «Додати в кошик · XL» на назву лишалось ~55 px і вона різалась до кількох літер. */}
            <div className="min-w-0 flex-1">
              <p className="h5 whitespace-nowrap">
                <span className={p.oldPrice ? "text-accent" : ""}>{formatPrice(p.price)}</span>
                {p.oldPrice && <s className="caption ml-2 font-normal text-fg-subtle">{formatPrice(p.oldPrice)}</s>}
              </p>
            </div>
            <button className={`btn shrink-0 ${added ? "btn-primary !bg-success" : "btn-primary"}`} onClick={fromBar} aria-live="polite">
              {sizeOut ? <span className="flex items-center gap-2"><Icon name="bell" size={18} /> {t.notifyBtn}</span> : size ? addLabel(true) : <span className="flex items-center gap-2"><Icon name="ruler" size={18} /> {t.chooseCta}</span>}
            </button>
          </div>
        </div>
      )}

      {guideP.mounted && (
        <div className={`fixed inset-0 z-(--z-drawer) grid place-items-end sm:place-items-center ${guideP.state === "closing" ? "pointer-events-none" : ""}`} role="dialog" aria-modal="true" aria-label={t.sizeGuide}>
          <div data-state={guideP.state} className="anim-overlay absolute inset-0 bg-[var(--ws-overlay)]" onClick={() => setGuide(false)} />
          <div ref={guideRef} data-state={guideP.state} className="anim-sheet anim-sheet-pop relative w-full rounded-t-m bg-surface p-6 sm:max-w-[560px] sm:rounded-m">
            <div className="mb-4 flex items-center justify-between">
              <p className="h4">{t.sizeGuide}</p>
              <button className="icon-btn -mr-2" aria-label={t.close} onClick={() => setGuide(false)}><Icon name="close" size={22} /></button>
            </div>
            <div className="mb-4 grid grid-cols-2 gap-1 rounded-s bg-surface-alt p-1" role="tablist" aria-label={t.sizeGuide}>
              {([["table", t.tabTable], ["how", t.tabHow]] as const).map(([k, l]) => (
                <button key={k} role="tab" id={`sg-tab-${k}`} aria-selected={tab === k} aria-controls={`sg-panel-${k}`} onClick={() => setTab(k)}
                  className={`body-s h-10 rounded-xs transition-colors duration-(--dur-fast) ${tab === k ? "bg-surface font-bold text-fg" : "text-fg-muted hover:text-fg"}`}>{l}</button>
              ))}
            </div>
            {tab === "table" ? (
              <div role="tabpanel" id="sg-panel-table" aria-labelledby="sg-tab-table">
                <SizeTable />
                <p className="caption mt-4 text-fg-muted">{sherpa ? t.fitNoteSherpa : t.measure}</p>
              </div>
            ) : (
              <div role="tabpanel" id="sg-panel-how" aria-labelledby="sg-tab-how">
                <ol className="body-s list-decimal space-y-2 pl-5">
                  {t.how.map(([k, v]) => <li key={k}><b>{k}</b> — {v}</li>)}
                </ol>
                <p className="caption mt-4 text-fg-muted">{t.fitNote}</p>
              </div>
            )}
            <a href={href("/sizes")} className="link-arrow mt-4 inline-flex">{t.allSizes} <Icon name="arrowRight" size={14} /></a>
          </div>
        </div>
      )}
    </div>
  );
}

// Шкала посадки: «Маломірить — В розмір — Великомірить». Дані — зі сторінки розмірів і FAQ:
// вестерн-крій сідає вільно, в розмір; «Шерпа» з утеплювачем тісніша на пів розміру.
function FitScale({ sherpa, t }: { sherpa: boolean; t: (typeof T)["uk"] }) {
  const pos = sherpa ? 25 : 50;
  const label = sherpa ? `${t.fitSmall}: ½` : t.fitTrue;
  return (
    <div className="mt-5">
      <p className="label-m">{t.fitTitle}<span className="sr-only">: {label}</span></p>
      <div className="relative mt-3 h-1 rounded-full bg-line" aria-hidden="true">
        <span className="absolute top-1/2 size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-surface bg-primary" style={{ left: `${pos}%` }} />
      </div>
      <div className="caption mt-2 grid grid-cols-3 text-fg-subtle" aria-hidden="true">
        <span className={sherpa ? "font-bold text-fg" : ""}>{t.fitSmall}</span>
        <span className={`text-center ${sherpa ? "" : "font-bold text-fg"}`}>{t.fitTrue}</span>
        <span className="text-right">{t.fitLarge}</span>
      </div>
      <p className="caption mt-2 text-fg-muted">{sherpa ? t.fitNoteSherpa : t.fitNote}</p>
    </div>
  );
}
