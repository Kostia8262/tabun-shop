"use client";

import { usePathname } from "next/navigation";
import { Header } from "./Header";
import { Footer } from "./Footer";
import { MiniCart } from "./MiniCart";
import { Consent } from "./Consent";
import { MessengerWidget } from "./MessengerWidget";

// Шапка, підвал, кошик і банер — тільки на вітрині. Адмінка (/admin) малює свій каркас.
export function ShopChrome({ children }: { children: React.ReactNode }) {
  const admin = usePathname().startsWith("/admin");
  if (admin) return <>{children}</>;
  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[80] focus:rounded-s focus:bg-surface focus:p-3">
        До вмісту
      </a>
      <Header />
      <main id="main">{children}</main>
      <Footer />
      <MiniCart />
      <MessengerWidget />
      <Consent />
    </>
  );
}
