"use client";

import Link from "next/link";
import { useEffect } from "react";
import { useLang } from "@/components/LangProvider";

// Збій під час показу сторінки: шапка й підвал лишаються, людина може спробувати ще раз або піти в каталог.
export default function ShopError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const { t, href } = useLang();
  useEffect(() => { console.error(error); }, [error]);
  return (
    <section className="container-ws py-20 text-center">
      <p className="label-s text-fg-subtle">{t({ uk: "Помилка", en: "Error" })}</p>
      <h1 className="h2 mt-3">{t({ uk: "Щось пішло не так", en: "Something went wrong" })}</h1>
      <p className="body-m mx-auto mt-4 max-w-md text-fg-muted">
        {t({ uk: "Сторінка не завантажилась. Спробуйте ще раз — або напишіть нам, якщо помилка повторюється.", en: "The page didn't load. Please try again, or message us if it keeps happening." })}
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <button className="btn btn-primary" onClick={reset}>{t({ uk: "Спробувати ще раз", en: "Try again" })}</button>
        <Link href={href("/catalog")} className="btn btn-secondary">{t({ uk: "До каталогу", en: "Go to the shop" })}</Link>
        <Link href={href("/contacts")} className="btn btn-secondary">{t({ uk: "Контакти", en: "Contacts" })}</Link>
      </div>
      {error.digest && <p className="caption mt-6 text-fg-subtle">{t({ uk: "Код помилки", en: "Error code" })}: {error.digest}</p>}
    </section>
  );
}
