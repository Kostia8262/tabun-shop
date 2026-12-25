"use client";

import { isPersonName, isUaMobile } from "@/lib/phone";
import Link from "next/link";
import { COMPANY } from "@/lib/company";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { COD_FEE, COD_FEE_EN, COD_PREPAY, FREE_SHIPPING_FROM, SHIP_ESTIMATE, SHIP_ESTIMATE_EN, formatPrice, getProduct, ptext } from "@/lib/catalog";
import { useStore } from "@/lib/store";
import { getAttribution } from "@/lib/attribution";
import { metaPayload, trackPixel } from "@/components/Consent";
import { ProductImage } from "@/components/ProductCard";
import { Icon } from "@/components/Icon";
import { NpAddress } from "@/components/NpAddress";
import { PageHead } from "@/components/PageHead";
import { EmptyState } from "@/components/EmptyState";
import { TrustList } from "@/components/TrustList";
import { useLang } from "@/components/LangProvider";
import { GiftCardArt } from "@/components/GiftCard";
import { GIFTS_ON } from "@/lib/gift-meta";
import { GatewayPicker, rememberPayToken, startOrderPay, type Gateway } from "@/components/OrderPay";

type DOpts = readonly (readonly ["np-branch" | "np-courier" | "up-branch", string, string])[];
const T = {
  uk: {
    errLast: "Вкажіть прізвище — як у паспорті, для накладної", errFirst: "Вкажіть імʼя", errPhone: "Український мобільний: +380 XX XXX XX XX", errEmail: "Перевірте e-mail", errCity: "Вкажіть місто",
    errAddress: "Вкажіть адресу", errBranch: "Вкажіть відділення", errAgree: "Потрібна згода з умовами",
    sendFail: "Не вдалося надіслати замовлення", retry: (phone: string) => `. Спробуйте ще раз або зателефонуйте ${phone}.`,
    cartEmpty: "Кошик порожній", cartEmptyHint: "Оберіть куртку в каталозі — і повертайтесь оформлювати.", toCatalog: "Перейти в каталог", title: "Оформлення замовлення", bag: "Кошик",
    contacts: "1. Контакти", returning: "Купували раніше? ", signIn: "Увійдіть", returningPost: " — підставимо дані й покажемо замовлення в кабінеті.",
    lastName: "Прізвище", firstName: "Імʼя", phone: "Телефон", phoneHint: "На нього прийде SMS від Нової пошти" as string | undefined,
    recToggle: "Отримувач — інша людина (подарунок)", recHint: "Посилку оформимо на отримувача, а дзвонитимемо вам", recPhone: "Телефон отримувача",
    errRecLast: "Вкажіть прізвище отримувача", errRecFirst: "Вкажіть імʼя отримувача", errRecPhone: "Телефон отримувача: +380 XX XXX XX XX",
    summaryTop: (n: number, sum: string) => `Ваше замовлення: ${n} шт. · ${sum}`, emailHint: "Необовʼязково — пришлемо номер ТТН",
    delivery: "2. Доставка", abroad: "Замовлення з-за кордону — напишіть нам, підберемо спосіб.",
    options: [["np-branch", "Нова пошта: відділення або поштомат", "1–3 дні"], ["np-courier", "Нова пошта: курʼєр", "1–3 дні"], ["up-branch", "Укрпошта: відділення", "3–5 днів"]] as DOpts,
    free: "безкоштовно", carrierRate: (s: string) => `за тарифом перевізника (${s})`, rate: (s: string) => `за тарифом (${s})`,
    payment: "3. Оплата", card: "Карткою онлайн", cardHint: "Apple Pay, Google Pay, Visa, Mastercard — одразу після оформлення, на сторінці банку", via: "Оплата через",
    cod: "При отриманні",
    codHint: (prepay: string, up: boolean, fee: string) =>
      `Передоплата ${prepay} на картку, решта — ${up ? `післяплатою Укрпошти (комісія ${fee})` : `накладеним платежем Нової пошти (комісія ${fee})`}. Передоплата покриває доставку туди й назад, якщо посилку не заберете`,
    comment: "Коментар до замовлення", yourOrder: "Ваше замовлення", pcs: "шт.",
    promo: GIFTS_ON ? "Промокод або сертифікат" : "Промокод", apply: "Застосувати", promoBad: "Промокод не діє або вже закінчився",
    giftBad: { notFound: "Такого промокоду чи сертифіката немає — перевірте код", pending: "Сертифікат ще не оплачено", used: "Сертифікат уже використано повністю", expired: "Строк дії сертифіката минув", void: "Сертифікат анульовано", tooMany: "Забагато спроб — зачекайте хвилину" } as Record<string, string>,
    giftOk: (left: string) => `Сертифікат застосовано · залишок після замовлення ${left}`, giftForGift: "Сертифікатом не можна оплатити інший сертифікат — приберіть його з кошика або введіть код в іншому замовленні",
    giftNoPromo: "Сертифікат не поєднується з промокодом", giftRow: "Сертифікат", giftName: (a: string) => `Подарунковий сертифікат ${a}`, giftSub: "Електронний код · без доставки",
    giftOnlyCard: "Сертифікат оплачується лише карткою онлайн", giftEmailHint: "Сюди надішлемо код сертифіката", payment2: "2. Оплата", noDelivery: "не потрібна",
    giftCallback: "Після оплати надішлемо код на e-mail або в месенджер", promoOk: (p: number) => `Знижка ${p}% застосована`, promoSale: "Промокод не діє на товари зі знижкою", promoOnlySale: "Промокод не діє на товари зі знижкою — у кошику лише вони",
    items: "Товари", discount: "Знижка", shipping: "Доставка", prepayNow: "Передоплата зараз", onDelivery: "При отриманні", plusFee: "+ комісія",
    toPay: "До сплати", agreePre: "Погоджуюсь з ", offer: "публічною офертою", and: " та ", privacy: "політикою конфіденційності", agreePost: "",
    sending: "Надсилаємо…", toBank: "Відкриваємо оплату…", confirm: "Підтвердити замовлення", confirmPay: "Оформити й оплатити", confirmPrepay: "Оформити й внести передоплату", callback: "Менеджер зателефонує протягом години в робочий час",
  },
  en: {
    errLast: "Enter your last name, as in your ID (for the waybill)", errFirst: "Enter your first name", errPhone: "A Ukrainian mobile: +380 XX XXX XX XX", errEmail: "Please check your email", errCity: "Enter your city",
    errAddress: "Enter your address", errBranch: "Enter the branch", errAgree: "Please accept the terms",
    sendFail: "Couldn't send your order", retry: (phone: string) => `. Try again or call us on ${phone}.`,
    cartEmpty: "Your bag is empty", cartEmptyHint: "Pick a jacket from the catalogue, then come back to check out.", toCatalog: "Go to the catalogue", title: "Checkout", bag: "Bag",
    contacts: "1. Contact details", returning: "Ordered before? ", signIn: "Sign in", returningPost: " and we'll fill in your details and show the order in your account.",
    lastName: "Last name", firstName: "First name", phone: "Phone", phoneHint: "Nova Poshta will text this number" as string | undefined,
    recToggle: "Someone else will collect it (a gift)", recHint: "We’ll ship to the recipient and call you", recPhone: "Recipient’s phone",
    errRecLast: "Enter the recipient’s last name", errRecFirst: "Enter the recipient’s first name", errRecPhone: "Recipient’s phone: +380 XX XXX XX XX",
    summaryTop: (n: number, sum: string) => `Your order: ${n} pcs · ${sum}`, emailHint: "Optional: we'll send you the tracking number",
    delivery: "2. Delivery", abroad: "Ordering from abroad? Message us and we'll find a way.",
    options: [["np-branch", "Nova Poshta: branch or parcel locker", "1–3 days"], ["np-courier", "Nova Poshta: courier", "1–3 days"], ["up-branch", "Ukrposhta: branch", "3–5 days"]] as DOpts,
    free: "free", carrierRate: (s: string) => `carrier rates (${s})`, rate: (s: string) => `carrier rates (${s})`,
    payment: "3. Payment", card: "Card online", cardHint: "Apple Pay, Google Pay, Visa, Mastercard, right after you place the order, on the bank's page", via: "Pay with",
    cod: "Pay on delivery",
    codHint: (prepay: string, up: boolean, fee: string) =>
      `${prepay} prepayment by card, the rest as ${up ? `Ukrposhta cash on delivery (fee ${fee})` : `Nova Poshta cash on delivery (fee ${fee})`}. The prepayment covers shipping both ways if the parcel isn't collected`,
    comment: "Order notes", yourOrder: "Your order", pcs: "pcs",
    promo: GIFTS_ON ? "Promo code or gift card" : "Promo code", apply: "Apply", promoBad: "This promo code isn't valid or has expired",
    giftBad: { notFound: "We can't find this promo code or gift card. Please check it", pending: "This gift card hasn't been paid for yet", used: "This gift card has been fully used", expired: "This gift card has expired", void: "This gift card has been cancelled", tooMany: "Too many attempts, please wait a minute" } as Record<string, string>,
    giftOk: (left: string) => `Gift card applied · ${left} left after this order`, giftForGift: "A gift card can't be used to buy another gift card. Remove it from your bag or use the code in a separate order",
    giftNoPromo: "A gift card can't be combined with a promo code", giftRow: "Gift card", giftName: (a: string) => `Gift card ${a}`, giftSub: "E-code · nothing to ship",
    giftOnlyCard: "Gift cards can only be paid by card online", giftEmailHint: "We'll send the gift card code here", payment2: "2. Payment", noDelivery: "not needed",
    giftCallback: "Once paid, we'll send the code to your email or messenger", promoOk: (p: number) => `${p}% discount applied`, promoSale: "Promo codes don't apply to discounted items", promoOnlySale: "Promo codes don't apply to discounted items, and your bag has only those",
    items: "Items", discount: "Discount", shipping: "Delivery", prepayNow: "Prepayment now", onDelivery: "On delivery", plusFee: "+ fee",
    toPay: "Total", agreePre: "I agree to the ", offer: "public offer", and: " and the ", privacy: "privacy policy", agreePost: "",
    sending: "Sending…", toBank: "Opening the payment…", confirm: "Place order", confirmPay: "Place order and pay", confirmPrepay: "Place order and pay the prepayment", callback: "Our manager will call you within an hour during working hours",
  },
};

type Errors = Partial<Record<"lastName" | "firstName" | "phone" | "email" | "city" | "branch" | "recLast" | "recFirst" | "recPhone" | "agree" | "form", string>>;

// Телефон: будь-який ввід (0671234567, 671234567, +38 067…, вставка поверх «+380 ») → «+380 67 123 45 67».
// Поле саме ставить «+380 », тож «067…», набране після префікса, і вставлений повний номер не мають подвоювати 380/0 (QA 25.12).
const phoneDigits = (raw: string) => {
  const d = raw.replace(/\D/g, "");
  if (!d) return "";
  let r = d.startsWith("380") ? d.slice(3) : d.startsWith("80") ? d.slice(2) : d;
  if (r.startsWith("380")) r = r.slice(3);
  else if (r.startsWith("80") && r.length > 9) r = r.slice(2);
  if (r.startsWith("0")) r = r.slice(1);
  return ("380" + r).slice(0, 12);
};
const fmtPhone = (raw: string) => {
  const d = phoneDigits(raw);
  if (!d) return "";
  const r = d.slice(3);
  return ["+380", r.slice(0, 2), r.slice(2, 5), r.slice(5, 7), r.slice(7, 9)].filter(Boolean).join(" ");
};
const phoneOk = (raw: string) => isUaMobile(phoneDigits(raw));
const nameOk = isPersonName;
const phoneProps = {
  type: "tel", inputMode: "tel" as const, maxLength: 20, placeholder: "+380 __ ___ __ __",
  onFocus: (e: React.FocusEvent<HTMLInputElement>) => { if (!e.currentTarget.value) e.currentTarget.value = "+380 "; },
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => { const el = e.currentTarget; const v = el.value;
    // Стирання: поки цифр не більше за префікс — не форматуємо, Backspace чистить поле до кінця.
    if ((e.nativeEvent as InputEvent).inputType?.startsWith("delete") && v.replace(/\D/g, "").length <= 4) return;
    el.value = fmtPhone(v); },
};

// Чернетка форми в sessionStorage: пішли в кошик і повернулись «назад» — введене на місці (UX-аудит 25.12.2026).
const DRAFT = "tabun_checkout_draft_v1";
const DRAFT_KEYS = ["lastName", "firstName", "phone", "email", "city", "branch", "npCityRef", "npWhRef", "recLast", "recFirst", "recPhone", "comment"] as const;
type Draft = Partial<Record<(typeof DRAFT_KEYS)[number] | "rec", string>>;
function readDraft(): Draft {
  try { return JSON.parse(sessionStorage.getItem(DRAFT) || "{}"); } catch { return {}; }
}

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
  const { lang, href } = useLang();
  const t = T[lang];
  const SHIP = lang === "en" ? SHIP_ESTIMATE_EN : SHIP_ESTIMATE;
  const FEE = lang === "en" ? COD_FEE_EN : COD_FEE;
  const { cart, subtotal, ready, clear, account, gifts, giftsTotal } = useStore();
  const hasGifts = gifts.length > 0, giftsOnly = hasGifts && cart.length === 0; // лише сертифікати — посилки немає
  const acc = account; // дані з кабінету підставляємо; поля перемальовуються, коли кабінет підтягнувся (key)
  const [delivery, setDelivery] = useState<"np-branch" | "np-courier" | "up-branch">("np-branch");
  const [payment, setPayment] = useState<"card" | "cod">("card");
  const [gw, setGw] = useState<Gateway>("mono");
  const [promo, setPromo] = useState("");
  const [promoState, setPromoState] = useState<{ kind: "promo"; code: string; percent: number } | { kind: "gift"; code: string; balance: number } | { kind: "bad"; msg: string } | null>(null);
  const pay = hasGifts ? "card" : payment; // сертифікат — лише карткою онлайн
  const [errors, setErrors] = useState<Errors>({});
  const [sending, setSending] = useState<false | "order" | "bank">(false);
  const formRef = useRef<HTMLFormElement>(null);
  const [errTick, setErrTick] = useState(0);
  const draft = useMemo(() => (ready ? readDraft() : {}), [ready]);
  const [rec, setRec] = useState(false);
  useEffect(() => { if (draft.rec === "1") setRec(true); }, [draft]);
  // Імʼя з кабінету — «Імʼя Прізвище» (так його читає накладна НП).
  const accFirst = acc?.name?.trim().split(/\s+/)[0] ?? "", accLast = acc?.name?.trim().split(/\s+/).slice(1).join(" ") ?? "";

  // Після невдалої відправки — до першого поля з помилкою: прокрутка й фокус (раніше шукали [role=alert] до перемальовки й не знаходили).
  useEffect(() => {
    if (!errTick) return;
    const f = formRef.current;
    const bad = f?.querySelector<HTMLElement>('[aria-invalid="true"]') ?? f?.querySelector<HTMLElement>('[role="alert"]');
    if (!bad) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    bad.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "center" });
    if (bad.matches("input, textarea, select")) bad.focus({ preventScroll: true });
  }, [errTick]);

  // Чернетка: раз на секунду, поки сторінка відкрита (місто й відділення обирають кліком — події input тоді немає).
  useEffect(() => {
    if (!ready) return;
    const id = window.setInterval(() => {
      const f = formRef.current;
      if (!f) return;
      const fd = new FormData(f);
      const d: Draft = { rec: rec ? "1" : "" };
      for (const k of DRAFT_KEYS) { const v = fd.get(k); if (typeof v === "string" && v) d[k] = v; }
      try { sessionStorage.setItem(DRAFT, JSON.stringify(d)); } catch {}
    }, 1000);
    return () => window.clearInterval(id);
  }, [ready, rec]);

  // Промокод — лише на товари за повною ціною (як на сервері у createOrder); акційні не знижуються вдруге.
  const promoBase = cart.reduce((n, l) => { const p = getProduct(l.slug); return n + (p && !(p.oldPrice && p.oldPrice > p.price) ? p.price * l.qty : 0); }, 0);
  const hasSale = cart.some((l) => { const p = getProduct(l.slug); return !!(p?.oldPrice && p.oldPrice > p.price); });
  const discount = promoState?.kind === "promo" ? Math.round((promoBase * promoState.percent) / 100) : 0;
  // Сертифікат списує не більше суми товарів; залишок лишається на коді. Купити ним інший сертифікат не можна.
  const giftUse = promoState?.kind === "gift" && !hasGifts ? Math.min(promoState.balance, subtotal) : 0;
  const total = subtotal + giftsTotal - discount - giftUse;

  const checkPromo = async () => {
    if (!promo.trim()) return;
    const r = await fetch("/api/promo", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ code: promo }) }).catch(() => null);
    const j = r ? await r.json().catch(() => null) : null;
    if (j?.kind === "promo") setPromoState({ kind: "promo", code: j.code, percent: j.percent });
    else if (j?.kind === "gift") setPromoState(hasGifts ? { kind: "bad", msg: t.giftForGift } : { kind: "gift", code: j.code, balance: j.balance });
    else setPromoState({ kind: "bad", msg: t.giftBad[j?.reason] || (r?.status === 429 ? t.giftBad.tooMany : t.promoBad) });
  };

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const v = (k: string) => String(fd.get(k) || "").trim();
    const errs: Errors = {};
    if (!nameOk(v("lastName"))) errs.lastName = t.errLast;
    if (!nameOk(v("firstName"))) errs.firstName = t.errFirst;
    if (!phoneOk(v("phone"))) errs.phone = t.errPhone;
    if (rec && !giftsOnly) {
      if (!nameOk(v("recLast"))) errs.recLast = t.errRecLast;
      if (!nameOk(v("recFirst"))) errs.recFirst = t.errRecFirst;
      if (!phoneOk(v("recPhone"))) errs.recPhone = t.errRecPhone;
    }
    if (v("email") && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v("email"))) errs.email = t.errEmail;
    if (!giftsOnly && !v("city")) errs.city = t.errCity;
    if (!giftsOnly && !v("branch")) errs.branch = delivery === "np-courier" ? t.errAddress : t.errBranch;
    if (!fd.get("agree")) errs.agree = t.errAgree;
    setErrors(errs);
    if (Object.keys(errs).length) { setErrTick((n) => n + 1); return; }
    setSending("order");
    const eventId = crypto.randomUUID();
    const body = {
      eventId,
      items: cart,
      gifts: gifts.map(({ amount, toName, fromName, message, recipient }) => ({ amount, toName, fromName, message, recipient })),
      customer: { name: `${v("firstName")} ${v("lastName")}`, phone: v("phone"), email: v("email") },
      delivery: giftsOnly ? {} : {
        type: delivery, city: v("city"), branch: v("branch"), npCityRef: v("npCityRef"), npWhRef: v("npWhRef"),
        ...(rec ? { recipient: { name: `${v("recFirst")} ${v("recLast")}`, phone: v("recPhone") } } : {}),
      },
      payment: pay,
      promo: promoState?.kind === "promo" ? promoState.code : "",
      giftCode: giftUse > 0 && promoState?.kind === "gift" ? promoState.code : "",
      comment: v("comment"),
      website: v("website"), // пастка для ботів
      attribution: { ...getAttribution(), lang }, // мова сторінки — у джерелі замовлення
      lang,
      page: window.location.pathname,
      meta: metaPayload(), // fbp/fbc/адреса — для Purchase з сервера (Conversions API), той самий eventId
    };
    try {
      const r = await fetch("/api/orders", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error || t.sendFail);
      trackPixel("Purchase", { value: j.total, currency: "UAH" }, eventId);
      try { sessionStorage.removeItem(DRAFT); } catch {}
      clear();
      const done = href(`/checkout/success?n=${encodeURIComponent(j.number)}${hasGifts ? `&g=${giftsOnly ? 2 : 1}` : ""}`);
      if (j.t) rememberPayToken(j.number, j.t); // не в адресі: адресу сторінки бачить піксель Meta (аудит, Гігієна 3)
      // Замовлення є — одразу на сторінку банку; сума — з замовлення на сервері. Банк не відповів — на «Дякуємо» з кнопкою «Оплатити».
      if (j.t && j.due > 0) {
        setSending("bank");
        try { window.location.href = await startOrderPay({ number: j.number, t: j.t, provider: gw, lang }); return; } catch { /* нижче — «Дякуємо» з кнопкою */ }
      }
      router.push(done);
    } catch (err) {
      setErrors({ form: (err as Error).message + t.retry(COMPANY.phone) });
      setSending(false);
    }
  };

  const head = <PageHead lang={lang} crumbs={[{ href: "/cart", label: t.bag }, { label: t.title }]} title={t.title} className="mb-8" />;

  // Поки кошик читається з localStorage — та сама голова й сірі заготовки замість порожнечі.
  if (!ready)
    return (
      <div className="container-ws pb-[var(--ws-section-y)]" aria-busy="true">
        {head}
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1fr)_400px]">
          <div className="space-y-4">
            <span className="skeleton block h-6 w-40 rounded-xs" />
            <span className="skeleton block h-12 rounded-s" />
            <span className="skeleton block h-12 rounded-s" />
            <span className="skeleton mt-10 block h-6 w-40 rounded-xs" />
            <span className="skeleton block h-24 rounded-s" />
          </div>
          <span className="skeleton block h-80 rounded-m" />
        </div>
      </div>
    );
  if (cart.length === 0 && !hasGifts)
    return (
      <div className="container-ws pb-[var(--ws-section-y)]">
        {head}
        <EmptyState
          className="rounded-m border border-dashed border-line-strong"
          icon="bag"
          title={t.cartEmpty}
          hint={t.cartEmptyHint}
          actions={<Link href={href("/catalog")} className="btn btn-primary">{t.toCatalog}</Link>}
        />
      </div>
    );

  return (
    <div className="container-ws pb-[var(--ws-section-y)]">
      {head}
      <form ref={formRef} onSubmit={submit} noValidate className="grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1fr)_400px]">
        <div className="min-w-0 space-y-10">
          {/* Телефон: підсумок нагорі — сума видно одразу, сам кошик і кнопка внизу форми. */}
          <a href="#order-summary" className="-mt-4 flex items-center justify-between rounded-s border border-line bg-surface px-4 py-3 body-s lg:hidden">
            <span>{t.summaryTop(cart.reduce((n, l) => n + l.qty, 0) + gifts.length, formatPrice(total))}</span>
            <Icon name="chevronDown" size={16} />
          </a>
          <fieldset className="space-y-4" key={acc ? "acc" : "anon"}>
            <legend className="h5 mb-4">{t.contacts}</legend>
            {!acc && <p className="caption -mt-2 text-fg-subtle">{t.returning}<Link href={href("/account")} className="link-quiet">{t.signIn}</Link>{t.returningPost}</p>}
            {/* Телефон першим (як у Prom): з ним швидше передзвонити, а автозаповнення телефону підставить і решту. */}
            <Field label={t.phone} error={errors.phone} hint={t.phoneHint}><input name="phone" {...phoneProps} defaultValue={fmtPhone(draft.phone || (acc ? `+${acc.phone}` : ""))} autoComplete="tel" className="input" aria-invalid={!!errors.phone} /></Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label={t.lastName} error={errors.lastName}><input name="lastName" defaultValue={draft.lastName ?? accLast} autoComplete="family-name" autoCapitalize="words" className="input" aria-invalid={!!errors.lastName} maxLength={40} /></Field>
              <Field label={t.firstName} error={errors.firstName}><input name="firstName" defaultValue={draft.firstName ?? accFirst} autoComplete="given-name" autoCapitalize="words" className="input" aria-invalid={!!errors.firstName} maxLength={40} /></Field>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="E-mail" error={errors.email} hint={hasGifts ? t.giftEmailHint : t.emailHint}><input name="email" type="email" inputMode="email" defaultValue={draft.email ?? acc?.email ?? ""} autoComplete="email" className="input" aria-invalid={!!errors.email} maxLength={120} /></Field>
            </div>
          </fieldset>

          {!giftsOnly && <fieldset className="space-y-4">
            <legend className="h5 mb-4">{t.delivery}</legend>
            {t.abroad && <p className="caption -mt-2 text-fg-subtle">{t.abroad}</p>}
            <div className="grid gap-3 sm:grid-cols-3">
              {t.options.map(([k, label, d]) => (
                <label key={k} className={`flex cursor-pointer gap-3 rounded-s border p-4 ${delivery === k ? "border-primary bg-primary-soft" : "border-line bg-surface"}`}>
                  <input type="radio" name="delivery" checked={delivery === k} onChange={() => setDelivery(k)} className="mt-1 accent-[var(--ws-primary)]" />
                  <span><span className="body-s block font-bold">{label}</span><span className="caption text-fg-subtle">{d} · {subtotal >= FREE_SHIPPING_FROM ? t.free : t.carrierRate(SHIP[k])}</span></span>
                </label>
              ))}
            </div>
            <NpAddress key={acc ? "acc" : "anon"} mode={delivery} errors={{ city: errors.city, branch: errors.branch }}
              initial={draft.city ? { city: draft.city, branch: draft.branch ?? "", cityRef: draft.npCityRef ?? "", whRef: draft.npWhRef ?? "" }
                : acc && delivery === "np-branch" ? { city: acc.city ?? "", branch: acc.branch ?? "", cityRef: acc.npCityRef ?? "", whRef: acc.npWhRef ?? "" } : undefined} />
            <label className="flex min-h-11 cursor-pointer items-center gap-3 body-s">
              <input type="checkbox" checked={rec} onChange={(e) => setRec(e.target.checked)} className="h-5 w-5 shrink-0 accent-[var(--ws-primary)]" />
              <span>{t.recToggle}</span>
            </label>
            {rec && (
              <div className="anim-fade space-y-4 rounded-m border border-line bg-surface-alt p-4">
                <p className="caption text-fg-muted">{t.recHint}</p>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label={t.lastName} error={errors.recLast}><input name="recLast" defaultValue={draft.recLast ?? ""} autoComplete="off" autoCapitalize="words" className="input" aria-invalid={!!errors.recLast} maxLength={40} /></Field>
                  <Field label={t.firstName} error={errors.recFirst}><input name="recFirst" defaultValue={draft.recFirst ?? ""} autoComplete="off" autoCapitalize="words" className="input" aria-invalid={!!errors.recFirst} maxLength={40} /></Field>
                </div>
                <Field label={t.recPhone} error={errors.recPhone}><input name="recPhone" {...phoneProps} defaultValue={fmtPhone(draft.recPhone ?? "")} autoComplete="off" className="input" aria-invalid={!!errors.recPhone} /></Field>
              </div>
            )}
          </fieldset>}

          <fieldset className="space-y-3">
            <legend className="h5 mb-4">{giftsOnly ? t.payment2 : t.payment}</legend>
            {hasGifts && <p className="caption -mt-2 text-fg-subtle">{t.giftOnlyCard}</p>}
            {([["card", t.card, t.cardHint], ["cod", t.cod, t.codHint(formatPrice(COD_PREPAY), delivery === "up-branch", delivery === "up-branch" ? FEE.up : FEE.np)]] as const).filter(([k]) => !hasGifts || k === "card").map(([k, label, d]) => (
              <label key={k} className={`flex cursor-pointer gap-3 rounded-s border p-4 ${pay === k ? "border-primary bg-primary-soft" : "border-line bg-surface"}`}>
                <input type="radio" name="payment" checked={pay === k} onChange={() => setPayment(k)} className="mt-1 accent-[var(--ws-primary)]" />
                <span><span className="body-s block font-bold">{label}</span><span className="caption text-fg-subtle">{d}</span></span>
              </label>
            ))}
            <div className="pt-1">
              <p className="caption mb-2 text-fg-muted">{t.via}{pay === "cod" ? ` · ${formatPrice(Math.min(COD_PREPAY, total))}` : ""}</p>
              <GatewayPicker value={gw} onChange={setGw} />
            </div>
          </fieldset>

          <Field label={t.comment}><textarea name="comment" defaultValue={draft.comment ?? ""} rows={3} maxLength={1000} className="input" /></Field>
          <input name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true" />
        </div>

        <aside id="order-summary" className="h-fit min-w-0 scroll-mt-20 space-y-4 rounded-m border border-line bg-surface p-6 lg:sticky lg:top-(--ws-sticky-top)">
          <p className="h5">{t.yourOrder}</p>
          <ul className="divide-y divide-line">
            {cart.map((l) => {
              const p = getProduct(l.slug)!;
              return (
                <li key={l.slug + l.size} className="flex gap-3 py-3">
                  <span className="h-16 w-12 shrink-0 overflow-hidden rounded-xs bg-surface-alt"><ProductImage product={p} /></span>
                  <span className="min-w-0 flex-1"><span className="body-s block truncate">{ptext(p, lang).name}</span><span className="caption text-fg-subtle">{l.size} · {l.qty} {t.pcs}</span></span>
                  <span className="body-s font-bold">{formatPrice(p.price * l.qty)}</span>
                </li>
              );
            })}
            {gifts.map((g) => (
              <li key={g.id} className="flex gap-3 py-3">
                <span className="w-16 shrink-0 self-center"><GiftCardArt amount={g.amount} compact /></span>
                <span className="min-w-0 flex-1"><span className="body-s block truncate">{t.giftName(formatPrice(g.amount))}</span><span className="caption text-fg-subtle">{t.giftSub}</span></span>
                <span className="body-s font-bold">{formatPrice(g.amount)}</span>
              </li>
            ))}
          </ul>
          <div>
            <div className="flex gap-2">
              <input
                value={promo}
                onChange={(e) => {
                  setPromo(e.target.value.toUpperCase());
                  setPromoState(null);
                }}
                placeholder={t.promo}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    checkPromo();
                  }
                }}
                aria-label={t.promo}
                aria-invalid={promoState?.kind === "bad"}
                maxLength={30}
                className="input h-10"
              />
              <button type="button" onClick={checkPromo} className="btn btn-secondary btn-m">{t.apply}</button>
            </div>
            {promoState?.kind === "bad" && <p className="caption mt-1 flex items-center gap-1 text-error" role="alert"><Icon name="alert" size={14} />{promoState.msg}</p>}
            {promoState?.kind === "gift" && <p className="caption mt-1 text-success">{t.giftOk(formatPrice(promoState.balance - giftUse))} · {t.giftNoPromo.toLowerCase()}</p>}
            {promoState?.kind === "promo" && (promoBase > 0
              ? <p className="caption mt-1 text-success">{t.promoOk(promoState.percent)}{hasSale ? ` · ${t.promoSale.toLowerCase()}` : ""}</p>
              : <p className="caption mt-1 text-fg-muted">{t.promoOnlySale}</p>)}
            {!promoState && hasSale && <p className="caption mt-1 text-fg-subtle">{t.promoSale}</p>}
          </div>
          <div className="space-y-2 border-t border-line pt-4 body-s">
            <div className="flex justify-between"><span>{t.items}</span><span>{formatPrice(subtotal + giftsTotal)}</span></div>
            {discount > 0 && <div className="flex justify-between text-success"><span>{t.discount}</span><span>−{formatPrice(discount)}</span></div>}
            {giftUse > 0 && <div className="flex justify-between text-success"><span>{t.giftRow}</span><span>−{formatPrice(giftUse)}</span></div>}
            <div className="flex justify-between"><span>{t.shipping}</span><span className="text-fg-muted">{giftsOnly ? t.noDelivery : subtotal >= FREE_SHIPPING_FROM ? t.free : t.rate(SHIP[delivery])}</span></div>
            {pay === "cod" && <div className="flex justify-between"><span>{t.prepayNow}</span><span>{formatPrice(COD_PREPAY)}</span></div>}
            {pay === "cod" && <div className="flex justify-between"><span>{t.onDelivery}</span><span>{formatPrice(Math.max(0, total - COD_PREPAY))} {t.plusFee}</span></div>}
          </div>
          <div className="flex justify-between border-t border-line pt-4"><span className="body-m font-bold">{t.toPay}</span><span className="body-l font-bold">{formatPrice(total)}</span></div>
          {/* Уся підпис — зона натискання (≥44 px), галочка 20 px: без неї замовлення не йде. */}
          <label className="-my-2 flex cursor-pointer gap-3 py-2 caption text-fg-muted">
            <input type="checkbox" name="agree" className="mt-px h-5 w-5 shrink-0 accent-[var(--ws-primary)]" aria-invalid={!!errors.agree} />
            <span>{t.agreePre}<Link href={href("/legal/offer")} className="link-quiet">{t.offer}</Link>{t.and}<Link href={href("/legal/privacy")} className="link-quiet">{t.privacy}</Link>{t.agreePost}</span>
          </label>
          {errors.agree && <p className="caption flex items-center gap-1 text-error" role="alert"><Icon name="alert" size={14} />{errors.agree}</p>}
          {errors.form && <p className="caption rounded-s bg-accent-soft p-3 text-error" role="alert">{errors.form}</p>}
          <button className="btn btn-primary btn-l w-full" disabled={!!sending}>{sending === "bank" ? t.toBank : sending ? t.sending : total <= 0 ? t.confirm : pay === "cod" ? t.confirmPrepay : t.confirmPay}</button>
          <p className="caption text-center text-fg-subtle">{giftsOnly ? t.giftCallback : t.callback}</p>
          {!giftsOnly && <TrustList lang={lang} variant="compact" className="border-t border-line pt-4" />}
        </aside>
      </form>
    </div>
  );
}
