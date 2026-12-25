"use client";

import Link from "next/link";
import { CONSENT } from "@/lib/consent";
import { AttrField } from "./AttrField";
import { useLang } from "./LangProvider";

/**
 * Підписка на розсилку: звичайна HTML-форма на /api/subscribe (працює без JS).
 * Приховані поля: attr (перший дотик — utm, referrer), lang, пастка для ботів website. Під формою — текст згоди CONSENT[lang].
 * id="subscribe" — на нього веде /subscribed при помилці; другий екземпляр на сторінці — з іншим id.
 */
export function SubscribeForm({ id = "subscribe", className = "" }: { id?: string; className?: string }) {
  const { lang, href, t } = useLang();
  return (
    <div className={className}>
      <form id={id} className="mt-4 flex gap-2" action="/api/subscribe" method="post">
        <AttrField />
        <input type="hidden" name="lang" value={lang} />
        <input className="input" type="email" name="email" required placeholder={t({ uk: "Ваш e-mail", en: "Your e-mail" })} aria-label={t({ uk: "E-mail для розсилки", en: "E-mail for the newsletter" })} />
        <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="absolute -left-[9999px] h-px w-px opacity-0" />
        <button className="btn btn-primary shrink-0">{t({ uk: "Підписатися", en: "Subscribe" })}</button>
      </form>
      <p className="caption mt-2 text-fg-subtle">{CONSENT[lang].text} <Link href={href("/legal/privacy")} className="link-quiet">{t({ uk: "Конфіденційність", en: "Privacy" })}</Link></p>
    </div>
  );
}
