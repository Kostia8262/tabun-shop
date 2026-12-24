"use client";

import { useLang } from "./LangProvider";
import { Header } from "./Header";
import { Footer } from "./Footer";
import { MiniCart } from "./MiniCart";
import { Consent } from "./Consent";
import { MessengerWidget } from "./MessengerWidget";
import { Reveal } from "./Reveal";

// Каркас вітрини: шапка, підвал, кошик, віджет і банер. Адмінка має свій кореневий макет (app/admin/layout.tsx).
export function ShopChrome({ children }: { children: React.ReactNode }) {
  const { t } = useLang();
  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[80] focus:rounded-s focus:bg-surface focus:p-3">
        {t({ uk: "До вмісту", en: "Skip to content" })}
      </a>
      <Header />
      <main id="main">{children}</main>
      <Footer />
      <MiniCart />
      <MessengerWidget />
      <Consent />
      <Reveal />
    </>
  );
}
