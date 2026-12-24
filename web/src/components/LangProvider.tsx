"use client";
import { createContext, useContext } from "react";
import { lhref, type L10n, type Lang } from "@/lib/i18n";

const Ctx = createContext<Lang>("uk");

export function LangProvider({ lang, children }: { lang: Lang; children: React.ReactNode }) {
  return <Ctx.Provider value={lang}>{children}</Ctx.Provider>;
}

/** lang, href(шлях) з префіксом мови і t({ uk, en }) для рядків у клієнтських компонентах. */
export function useLang() {
  const lang = useContext(Ctx);
  return { lang, href: (p: string) => lhref(lang, p), t: <T,>(v: L10n<T>) => v[lang] };
}
