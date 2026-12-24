"use client";
import Link from "next/link";
import { useLang } from "@/components/LangProvider";

// Тіло сторінки 404 (клієнтське — мова з LangProvider). Заголовок вкладки — у not-found.tsx.
export function NotFoundView() {
  const { href, t } = useLang();
  return (
    <div className="container-ws flex flex-col items-center py-24 text-center">
      <p className="h1 text-accent">404</p>
      <h1 className="h3 mt-4">{t({ uk: "Цієї сторінки немає — кінь утік у поле", en: "This page isn’t here — the horse has bolted" })}</h1>
      <p className="body-m mt-3 text-fg-muted">{t({ uk: "Можливо, куртку вже продано або посилання застаріло.", en: "The jacket may have sold out, or the link is out of date." })}</p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link href={href("/catalog")} className="btn btn-primary">{t({ uk: "Перейти в каталог", en: "Shop the catalogue" })}</Link>
        <Link href={href("/")} className="btn btn-secondary">{t({ uk: "На головну", en: "Back to home" })}</Link>
      </div>
    </div>
  );
}
