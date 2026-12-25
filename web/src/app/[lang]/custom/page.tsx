"use client";

import Link from "next/link";
import { useState } from "react";
import { SIZES } from "@/lib/catalog";
import { getAttribution } from "@/lib/attribution";
import { metaPayload, trackPixel } from "@/components/Consent";
import { Icon } from "@/components/Icon";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { BackButton } from "@/components/BackButton";
import { useLang } from "@/components/LangProvider";

const T = {
  uk: {
    steps: [
      ["Ідея", "Надішліть фото або опис: ваш кінь, собака, гори з дитинства."],
      ["Ескіз за 2 дні", "Малюємо ескіз на вашій куртці й погоджуємо кольори ниток."],
      ["Вишивка 2–3 тижні", "Готуємо програму під ваш ескіз і вишиваємо на машині. Показуємо фото процесу."],
      ["Доставка", "Відправляємо Новою поштою, оплата — після погодження ескізу."],
    ],
    errName: "Вкажіть імʼя",
    errPhone: "Номер у форматі +380 XX XXX XX XX",
    errIdea: "Опишіть ідею хоча б одним реченням",
    errSend: "Не вдалося надіслати",
    label: "Вишивка на замовлення",
    h1: "Ваш мотив — на вашій куртці",
    lead: "Вишиємо за фото чи ескізом на новій куртці TABUN або на вашій улюбленій джинсовці. Від 21 дня.",
    priceTitle: "Скільки коштує",
    price: "Вишивка на спинці — від 3 500 ₴, на кишенях або комірі — від 900 ₴. Куртка TABUN — від 2 400 ₴. Точну ціну назвемо після ескізу. Обміну й повернення немає: куртку зроблено під вас.",
    doneTitle: "Заявку прийнято",
    done: (n: string) => `Номер ${n}. Ми напишемо вам протягом дня, щоб уточнити деталі й надіслати ескіз.`,
    toCatalog: "До каталогу",
    formTitle: "Розкажіть про ідею",
    name: "Імʼя",
    phone: "Телефон",
    contact: "Де зручніше говорити",
    call: "Дзвінок",
    base: "Куртка",
    baseTabun: "Нова TABUN",
    baseOwn: "Моя куртка",
    size: "Розмір",
    sizeUnknown: "Не знаю",
    motif: "Мотив",
    motifPh: "Кінь, вовк, гори, портрет пса…",
    idea: "Ідея",
    ideaPh: "Що вишити, де на куртці, які кольори",
    photo: "Посилання на фото",
    photoPh: "Google Диск, Instagram, Telegram",
    photoHint: "Або надішлете фото в месенджер — майстриня напише першою",
    sending: "Надсилаємо…",
    submit: "Надіслати заявку",
    consent: "Натискаючи кнопку, ви погоджуєтесь з ",
    privacy: "політикою конфіденційності",
  },
  en: {
    steps: [
      ["Your idea", "Send a photo or a description: your horse, your dog, the mountains you grew up with."],
      ["Sketch in 2 days", "We draw a sketch on your jacket and agree the thread colours with you."],
      ["Embroidery: 2–3 weeks", "We build a program for your sketch and embroider it by machine. We’ll send you photos as we go."],
      ["Delivery", "We ship with Nova Poshta; you pay once the sketch is approved."],
    ],
    errName: "Please enter your name",
    errPhone: "Use the format +380 XX XXX XX XX",
    errIdea: "Describe your idea in at least one sentence",
    errSend: "Couldn’t send your request. Please try again or message us.",
    label: "Custom embroidery",
    h1: "Your motif, on your jacket",
    lead: "We’ll embroider from your photo or sketch on a new TABUN jacket or on your own favourite denim jacket. From 21 days.",
    priceTitle: "How much it costs",
    price: "Embroidery on the back from 3 500 ₴, on the pockets or collar from 900 ₴. A TABUN jacket from 2 400 ₴. We’ll give you the exact price once the sketch is ready. Custom pieces can’t be exchanged or returned: the jacket is made for you.",
    doneTitle: "Request received",
    done: (n: string) => `Request No. ${n}. We’ll get in touch within a day to go over the details and send you a sketch.`,
    toCatalog: "Back to the catalogue",
    formTitle: "Tell us your idea",
    name: "Name",
    phone: "Phone",
    contact: "Best way to reach you",
    call: "Phone call",
    base: "Jacket",
    baseTabun: "New TABUN jacket",
    baseOwn: "My own jacket",
    size: "Size",
    sizeUnknown: "Not sure",
    motif: "Motif",
    motifPh: "Horse, wolf, mountains, your dog’s portrait…",
    idea: "Idea",
    ideaPh: "What to embroider, where on the jacket, which colours",
    photo: "Link to photos",
    photoPh: "Google Drive, Instagram, Telegram",
    photoHint: "Or send the photos in a messenger — our embroiderer will message you first",
    sending: "Sending…",
    submit: "Send request",
    consent: "By clicking the button, you agree to our ",
    privacy: "privacy policy",
  },
};

export default function CustomPage() {
  const { lang, href } = useLang();
  const t = T[lang];
  const [done, setDone] = useState<string | null>(null);
  const [err, setErr] = useState<Record<string, string>>({});
  const [sending, setSending] = useState(false);

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const v = (k: string) => String(fd.get(k) || "").trim();
    const errs: Record<string, string> = {};
    if (v("name").length < 2) errs.name = t.errName;
    if (v("phone").replace(/\D/g, "").length < 10) errs.phone = t.errPhone;
    if (v("idea").length < 10) errs.idea = t.errIdea;
    setErr(errs);
    if (Object.keys(errs).length) return;
    setSending(true);
    const eventId = crypto.randomUUID();
    const ref = new URLSearchParams(window.location.search).get("ref") || "";
    try {
      const r = await fetch("/api/custom", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          eventId, name: v("name"), phone: v("phone"), contact: v("contact"), size: v("size"), base: v("base"),
          motif: v("motif"), idea: v("idea"), photoLink: v("photoLink"), website: v("website"), ref, attribution: { ...getAttribution(), lang }, meta: metaPayload(),
        }),
      });
      const j = await r.json().catch(() => ({}));
      // Тексти помилок API — українською; на /en показуємо свій загальний текст.
      if (!r.ok) throw new Error(lang === "uk" ? j.error || t.errSend : t.errSend);
      trackPixel("Lead", { content_name: "custom_embroidery" }, eventId);
      setDone(j.number);
    } catch (e2) {
      setErr({ form: lang === "uk" ? (e2 as Error).message : t.errSend });
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="container-ws pb-[var(--ws-section-y)]">
      <Breadcrumbs lang={lang} crumbs={[{ label: t.label }]} />
      <div className="grid gap-12 lg:grid-cols-[1fr_480px]">
        <div>
          <p className="label-s text-accent">{t.label}</p>
          <div className="mt-3 flex items-start gap-3">
            <BackButton lang={lang} className="lg:mt-2" />
            <h1 className="h2 min-w-0">{t.h1}</h1>
          </div>
          <p className="body-l mt-4 max-w-(--measure-m) text-fg-muted">{t.lead}</p>
          <ol className="mt-10 grid gap-6 sm:grid-cols-2">
            {t.steps.map(([title, d], i) => (
              <li key={title} className="border-t border-line-strong pt-4">
                <p className="h3 text-accent">0{i + 1}</p>
                <p className="body-s mt-2 font-bold">{title}</p>
                <p className="body-s mt-1 text-fg-muted">{d}</p>
              </li>
            ))}
          </ol>
          <div className="mt-10 rounded-m bg-surface-alt p-6">
            <p className="body-s font-bold">{t.priceTitle}</p>
            <p className="body-s mt-2 text-fg-muted">{t.price}</p>
          </div>
        </div>

        <div className="h-fit rounded-m border border-line bg-surface p-6 lg:sticky lg:top-(--ws-sticky-top)">
          {done ? (
            <div className="py-10 text-center">
              <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-success/10 text-success"><Icon name="check" size={22} /></span>
              <p className="h4 mt-4">{t.doneTitle}</p>
              <p className="body-s mt-2 text-fg-muted">{t.done(done)}</p>
              <Link href={href("/catalog")} className="btn btn-secondary mt-6">{t.toCatalog}</Link>
            </div>
          ) : (
            <form onSubmit={submit} noValidate className="space-y-4">
              <p className="h5">{t.formTitle}</p>
              <label className="block"><span className="body-s mb-1.5 block font-medium">{t.name}</span><input name="name" autoComplete="name" className="input" aria-invalid={!!err.name} maxLength={80} />{err.name && <span className="caption text-error" role="alert">{err.name}</span>}</label>
              <label className="block"><span className="body-s mb-1.5 block font-medium">{t.phone}</span><input name="phone" type="tel" inputMode="tel" autoComplete="tel" placeholder="+380" className="input" aria-invalid={!!err.phone} maxLength={20} />{err.phone && <span className="caption text-error" role="alert">{err.phone}</span>}</label>
              <label className="block"><span className="body-s mb-1.5 block font-medium">{t.contact}</span>
                <select name="contact" className="input"><option value="telegram">Telegram</option><option value="viber">Viber</option><option value="phone">{t.call}</option></select>
              </label>
              <div className="grid grid-cols-2 gap-3">
                <label className="block"><span className="body-s mb-1.5 block font-medium">{t.base}</span>
                  <select name="base" className="input"><option value="tabun">{t.baseTabun}</option><option value="own">{t.baseOwn}</option></select>
                </label>
                <label className="block"><span className="body-s mb-1.5 block font-medium">{t.size}</span>
                  <select name="size" className="input"><option value="">{t.sizeUnknown}</option>{SIZES.map((s) => <option key={s}>{s}</option>)}</select>
                </label>
              </div>
              <label className="block"><span className="body-s mb-1.5 block font-medium">{t.motif}</span><input name="motif" placeholder={t.motifPh} className="input" maxLength={60} /></label>
              <label className="block"><span className="body-s mb-1.5 block font-medium">{t.idea}</span><textarea name="idea" rows={4} className="input" aria-invalid={!!err.idea} maxLength={2000} placeholder={t.ideaPh} />{err.idea && <span className="caption text-error" role="alert">{err.idea}</span>}</label>
              <label className="block"><span className="body-s mb-1.5 block font-medium">{t.photo}</span><input name="photoLink" type="url" placeholder={t.photoPh} className="input" maxLength={400} /><span className="caption mt-1 block text-fg-subtle">{t.photoHint}</span></label>
              <input name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true" />
              {err.form && <p className="caption rounded-s bg-accent-soft p-3 text-error" role="alert">{err.form}</p>}
              <button className="btn btn-primary btn-l w-full" disabled={sending}>{sending ? t.sending : t.submit}</button>
              <p className="caption text-fg-subtle">{t.consent}<Link href={href("/legal/privacy")} className="link-quiet">{t.privacy}</Link>.</p>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
