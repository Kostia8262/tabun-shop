"use client";

import Link from "next/link";
import { useState } from "react";
import { SIZES } from "@/lib/catalog";
import { getAttribution } from "@/lib/attribution";
import { trackPixel } from "@/components/Consent";
import { Icon } from "@/components/Icon";

const STEPS = [
  ["Ідея", "Надішліть фото або опис: ваш кінь, собака, гори з дитинства."],
  ["Ескіз за 2 дні", "Малюємо ескіз на вашій куртці й погоджуємо кольори ниток."],
  ["Вишивка 2–3 тижні", "Готуємо програму під ваш ескіз і вишиваємо на машині. Показуємо фото процесу."],
  ["Доставка", "Відправляємо Новою поштою, оплата — після погодження ескізу."],
];

export default function CustomPage() {
  const [done, setDone] = useState<string | null>(null);
  const [err, setErr] = useState<Record<string, string>>({});
  const [sending, setSending] = useState(false);

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const v = (k: string) => String(fd.get(k) || "").trim();
    const errs: Record<string, string> = {};
    if (v("name").length < 2) errs.name = "Вкажіть імʼя";
    if (v("phone").replace(/\D/g, "").length < 10) errs.phone = "Номер у форматі +380 XX XXX XX XX";
    if (v("idea").length < 10) errs.idea = "Опишіть ідею хоча б одним реченням";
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
          motif: v("motif"), idea: v("idea"), photoLink: v("photoLink"), website: v("website"), ref, attribution: getAttribution(),
        }),
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error || "Не вдалося надіслати");
      trackPixel("Lead", { content_name: "custom_embroidery" }, eventId);
      setDone(j.number);
    } catch (e2) {
      setErr({ form: (e2 as Error).message });
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="container-ws pb-[var(--ws-section-y)]">
      <nav aria-label="Хлібні крихти" className="caption flex items-center gap-2 py-5 text-fg-subtle">
        <Link href="/">Головна</Link> <Icon name="chevronRight" size={12} /> <span className="text-fg">Вишивка на замовлення</span>
      </nav>
      <div className="grid gap-12 lg:grid-cols-[1fr_480px]">
        <div>
          <p className="label-s text-accent">Вишивка на замовлення</p>
          <h1 className="h2 mt-3">Ваш мотив — на вашій куртці</h1>
          <p className="body-l mt-4 max-w-[560px] text-fg-muted">Вишиємо за фото чи ескізом на новій куртці TABUN або на вашій улюбленій джинсовці. Від 21 дня.</p>
          <ol className="mt-10 grid gap-6 sm:grid-cols-2">
            {STEPS.map(([t, d], i) => (
              <li key={t} className="border-t border-line-strong pt-4">
                <p className="h3 text-accent">0{i + 1}</p>
                <p className="body-s mt-2 font-semibold">{t}</p>
                <p className="body-s mt-1 text-fg-muted">{d}</p>
              </li>
            ))}
          </ol>
          <div className="mt-10 rounded-m bg-surface-alt p-6">
            <p className="body-s font-semibold">Скільки коштує</p>
            <p className="body-s mt-2 text-fg-muted">Вишивка на спинці — від 3 500 ₴, на кишенях або комірі — від 900 ₴. Куртка TABUN — від 2 400 ₴. Точну ціну назвемо після ескізу. Обміну й повернення немає: куртку зроблено під вас.</p>
          </div>
        </div>

        <div className="h-fit rounded-m border border-line bg-surface p-6 lg:sticky lg:top-[140px]">
          {done ? (
            <div className="py-10 text-center">
              <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-success/10 text-success"><Icon name="check" size={28} /></span>
              <p className="h4 mt-4">Заявку прийнято</p>
              <p className="body-s mt-2 text-fg-muted">Номер {done}. Ми напишемо вам протягом дня, щоб уточнити деталі й надіслати ескіз.</p>
              <Link href="/catalog" className="btn btn-secondary mt-6">До каталогу</Link>
            </div>
          ) : (
            <form onSubmit={submit} noValidate className="space-y-4">
              <p className="h5">Розкажіть про ідею</p>
              <label className="block"><span className="body-s mb-1.5 block font-medium">Імʼя</span><input name="name" className="input" aria-invalid={!!err.name} maxLength={80} />{err.name && <span className="caption text-error" role="alert">{err.name}</span>}</label>
              <label className="block"><span className="body-s mb-1.5 block font-medium">Телефон</span><input name="phone" type="tel" placeholder="+380" className="input" aria-invalid={!!err.phone} maxLength={20} />{err.phone && <span className="caption text-error" role="alert">{err.phone}</span>}</label>
              <label className="block"><span className="body-s mb-1.5 block font-medium">Де зручніше говорити</span>
                <select name="contact" className="input"><option value="telegram">Telegram</option><option value="viber">Viber</option><option value="phone">Дзвінок</option></select>
              </label>
              <div className="grid grid-cols-2 gap-3">
                <label className="block"><span className="body-s mb-1.5 block font-medium">Куртка</span>
                  <select name="base" className="input"><option value="tabun">Нова TABUN</option><option value="own">Моя куртка</option></select>
                </label>
                <label className="block"><span className="body-s mb-1.5 block font-medium">Розмір</span>
                  <select name="size" className="input"><option value="">Не знаю</option>{SIZES.map((s) => <option key={s}>{s}</option>)}</select>
                </label>
              </div>
              <label className="block"><span className="body-s mb-1.5 block font-medium">Мотив</span><input name="motif" placeholder="Кінь, вовк, гори, портрет пса…" className="input" maxLength={60} /></label>
              <label className="block"><span className="body-s mb-1.5 block font-medium">Ідея</span><textarea name="idea" rows={4} className="input" aria-invalid={!!err.idea} maxLength={2000} placeholder="Що вишити, де на куртці, які кольори" />{err.idea && <span className="caption text-error" role="alert">{err.idea}</span>}</label>
              <label className="block"><span className="body-s mb-1.5 block font-medium">Посилання на фото</span><input name="photoLink" type="url" placeholder="Google Диск, Instagram, Telegram" className="input" maxLength={400} /><span className="caption mt-1 block text-fg-subtle">Або надішлете фото в месенджер — майстриня напише першою</span></label>
              <input name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true" />
              {err.form && <p className="caption rounded-s bg-accent-soft p-3 text-error" role="alert">{err.form}</p>}
              <button className="btn btn-accent btn-l w-full" disabled={sending}>{sending ? "Надсилаємо…" : "Надіслати заявку"}</button>
              <p className="caption text-fg-subtle">Натискаючи кнопку, ви погоджуєтесь з <Link href="/legal/privacy" className="underline">політикою конфіденційності</Link>.</p>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
