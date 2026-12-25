"use client";

import Link from "next/link";
import { useState } from "react";
import { formatPrice } from "@/lib/catalog";
import { GIFT_AMOUNTS, GIFT_LIMITS, GIFT_MAX_PER_ORDER, GIFT_VALID_MONTHS } from "@/lib/gift-meta";
import { useStore } from "@/lib/store";
import { useLang } from "./LangProvider";
import { PageHead } from "./PageHead";
import { GiftCardArt } from "./GiftCard";
import { Icon } from "./Icon";

const T = {
  uk: {
    crumb: "Подарунковий сертифікат", title: "Подарунковий сертифікат",
    lead: "Коли не знаєте розмір чи улюблений мотив — подаруйте вибір. Електронний код на будь-яку куртку з каталогу.",
    amount: "Номінал", to: "Кому", toPh: "Імʼя одержувача", from: "Від кого", fromPh: "Ваше імʼя", message: "Привітання", messagePh: "Кілька теплих слів — додамо до листа з кодом",
    recipient: "E-mail або телефон одержувача", recipientHint: "Необовʼязково — щоб ми передали код одержувачу напряму. Якщо не вкажете, код прийде вам, і ви вручите його самі.",
    buy: (a: string) => `Купити сертифікат · ${a}`, added: "Сертифікат у кошику", max: `В одному замовленні — до ${GIFT_MAX_PER_ORDER} сертифікатів`,
    howTitle: "Як це працює",
    how: [
      ["card", "Оплата карткою онлайн", "Оформіть замовлення як звичайне. Доставка не потрібна — сертифікат електронний."],
      ["mail", "Код після оплати", "Щойно оплата надійде, надішлемо код вигляду TABUN-XXXX-XXXX на ваш e-mail або в месенджер."],
      ["tag", "Знижка на суму сертифіката", "Одержувач вводить код під час оформлення в полі «Промокод або сертифікат»."],
    ] as [string, string, string][],
    termsTitle: "Умови",
    terms: [
      `Діє ${GIFT_VALID_MONTHS} місяців від дня оплати.`,
      "Можна витратити за кілька замовлень: залишок лишається на коді.",
      "Не поєднується з промокодом в одному замовленні.",
      "Сертифікатом не можна оплатити інший сертифікат.",
      "Якщо замовлення, оплачене сертифікатом, скасовано, сума повертається на код.",
    ],
    questions: "Питання щодо сертифіката?", contacts: "Напишіть нам",
  },
  en: {
    crumb: "Gift card", title: "Gift card",
    lead: "Not sure of their size or favourite design? Give them the choice. An e-code for any jacket in the catalogue.",
    amount: "Amount", to: "To", toPh: "Recipient's name", from: "From", fromPh: "Your name", message: "Message", messagePh: "A few warm words. We'll add them to the email with the code",
    recipient: "Recipient's email or phone", recipientHint: "Optional, so we can pass the code straight to them. Leave it empty and the code comes to you to hand over yourself.",
    buy: (a: string) => `Buy gift card · ${a}`, added: "Gift card added to your bag", max: `Up to ${GIFT_MAX_PER_ORDER} gift cards per order`,
    howTitle: "How it works",
    how: [
      ["card", "Pay by card online", "Check out as usual. Nothing to ship: the gift card is electronic."],
      ["mail", "Code after payment", "Once your payment arrives, we'll send a code like TABUN-XXXX-XXXX to your email or messenger."],
      ["tag", "Spend it on any jacket", "The recipient enters the code at checkout in the \"Promo code or gift card\" field."],
    ] as [string, string, string][],
    termsTitle: "Terms",
    terms: [
      `Valid for ${GIFT_VALID_MONTHS} months from the date of payment.`,
      "Can be spent across several orders: whatever's left stays on the code.",
      "Can't be combined with a promo code in the same order.",
      "Can't be used to buy another gift card.",
      "If an order paid with a gift card is cancelled, the amount goes back on the code.",
    ],
    questions: "Questions about gift cards?", contacts: "Message us",
  },
};

export function GiftView() {
  const { lang, href } = useLang();
  const t = T[lang];
  const { addGift, gifts, ready } = useStore();
  const [amount, setAmount] = useState<number>(GIFT_AMOUNTS[1]);
  const [toName, setTo] = useState("");
  const [fromName, setFrom] = useState("");
  const [message, setMessage] = useState("");
  const [recipient, setRecipient] = useState("");
  const [note, setNote] = useState<string | null>(null);
  const full = ready && gifts.length >= GIFT_MAX_PER_ORDER;

  const buy = (e: React.FormEvent) => {
    e.preventDefault();
    const ok = addGift({ amount, toName: toName.trim(), fromName: fromName.trim(), message: message.trim(), recipient: recipient.trim() });
    setNote(ok ? t.added : t.max);
    if (ok) {
      setTo("");
      setMessage("");
      setRecipient("");
    }
  };

  return (
    <div className="container-ws pb-[var(--ws-section-y)]">
      <PageHead lang={lang} crumbs={[{ label: t.crumb }]} title={t.title} lead={t.lead} className="mb-10" />
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-16">
        <div className="min-w-0 lg:sticky lg:top-(--ws-sticky-top) lg:h-fit">
          <GiftCardArt amount={amount} toName={toName.trim()} fromName={fromName.trim()} className="mx-auto max-w-[560px] lg:mx-0" />
          {message.trim() && <p className="body-s mx-auto mt-4 max-w-[560px] whitespace-pre-line rounded-m bg-surface-alt p-4 text-fg-muted lg:mx-0">{message.trim()}</p>}
        </div>

        <form onSubmit={buy} className="min-w-0 space-y-6">
          <fieldset>
            <legend className="body-s mb-2 font-medium">{t.amount}</legend>
            <div role="radiogroup" aria-label={t.amount} className="flex flex-wrap gap-2">
              {GIFT_AMOUNTS.map((a) => (
                <button key={a} type="button" role="radio" aria-checked={amount === a} onClick={() => setAmount(a)} className="chip tabular-nums">{formatPrice(a)}</button>
              ))}
            </div>
          </fieldset>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block"><span className="body-s mb-1.5 block font-medium">{t.to}</span><input value={toName} onChange={(e) => setTo(e.target.value)} placeholder={t.toPh} maxLength={GIFT_LIMITS.name} className="input" autoComplete="off" /></label>
            <label className="block"><span className="body-s mb-1.5 block font-medium">{t.from}</span><input value={fromName} onChange={(e) => setFrom(e.target.value)} placeholder={t.fromPh} maxLength={GIFT_LIMITS.name} className="input" autoComplete="given-name" /></label>
          </div>
          <label className="block">
            <span className="body-s mb-1.5 flex justify-between font-medium"><span>{t.message}</span><span className="caption tabular-nums text-fg-subtle">{message.length}/{GIFT_LIMITS.message}</span></span>
            <textarea value={message} onChange={(e) => setMessage(e.target.value)} placeholder={t.messagePh} maxLength={GIFT_LIMITS.message} rows={3} className="input !h-auto py-2.5" />
          </label>
          <label className="block">
            <span className="body-s mb-1.5 block font-medium">{t.recipient}</span>
            <input value={recipient} onChange={(e) => setRecipient(e.target.value)} maxLength={GIFT_LIMITS.recipient} className="input" autoComplete="off" inputMode="email" />
            <span className="caption mt-1 block text-fg-subtle">{t.recipientHint}</span>
          </label>
          <button className="btn btn-primary btn-l w-full" disabled={full}>
            <Icon name="gift" size={18} /> {t.buy(formatPrice(amount))}
          </button>
          {(note || full) && <p className="caption flex items-center gap-1 text-fg-muted" role="status">{full ? t.max : note}</p>}

          <section className="border-t border-line pt-8">
            <h2 className="h4 mb-5">{t.howTitle}</h2>
            <ol className="space-y-5">
              {t.how.map(([icon, title, d]) => (
                <li key={title} className="flex gap-4">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-accent-soft text-accent"><Icon name={icon} size={18} /></span>
                  <span><span className="body-s block font-bold">{title}</span><span className="caption text-fg-muted">{d}</span></span>
                </li>
              ))}
            </ol>
          </section>
          <section className="rounded-m bg-surface-alt p-5">
            <h2 className="h5 mb-3">{t.termsTitle}</h2>
            <ul className="caption list-disc space-y-1.5 pl-5 text-fg-muted">
              {t.terms.map((x) => <li key={x}>{x}</li>)}
            </ul>
            <p className="caption mt-4">{t.questions} <Link href={href("/contacts")} className="font-bold underline underline-offset-2">{t.contacts}</Link></p>
          </section>
        </form>
      </div>
    </div>
  );
}
