import type { Metadata, Viewport } from "next";
import { Inter, Playfair_Display } from "next/font/google";
import "./globals.css";
import { StoreProvider } from "@/lib/store";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { MiniCart } from "@/components/MiniCart";
import { Consent } from "@/components/Consent";

const inter = Inter({ subsets: ["latin", "cyrillic"], variable: "--font-inter", display: "swap" });
const playfair = Playfair_Display({ subsets: ["latin", "cyrillic"], weight: ["500"], style: ["normal", "italic"], variable: "--font-playfair", display: "swap" });

export const metadata: Metadata = {
  title: { default: "TABUN — джинсові куртки з ручною вишивкою", template: "%s · TABUN" },
  description: "Джинсові куртки з ручною вишивкою: коні, вовки, птахи й гори. Готові моделі S–XXL і вишивка на замовлення.",
  robots: { index: false, follow: false }, // тестовий стенд
};

export const viewport: Viewport = { themeColor: "#f6f1e9" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="uk" className={`${inter.variable} ${playfair.variable}`}>
      <body className="min-h-screen">
        <StoreProvider>
          <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[80] focus:rounded-s focus:bg-surface focus:p-3">
            До вмісту
          </a>
          <Header />
          <main id="main">{children}</main>
          <Footer />
          <MiniCart />
          <Consent />
        </StoreProvider>
      </body>
    </html>
  );
}
