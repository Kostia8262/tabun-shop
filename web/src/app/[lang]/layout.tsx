import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import "../globals.css";
import { fontVars } from "@/lib/fonts";
import { StoreProvider } from "@/lib/store";
import { ShopChrome } from "@/components/ShopChrome";
import { LangProvider } from "@/components/LangProvider";
import { LANGS, isLang } from "@/lib/i18n";

export const generateStaticParams = () => LANGS.map((lang) => ({ lang }));

const META = {
  uk: { title: "TABUN — джинсові куртки з вишивкою", description: "Джинсові куртки з вишивкою: коні, вовки, птахи й гори. Готові моделі S–XXL і вишивка на замовлення." },
  en: { title: "TABUN — embroidered denim jackets", description: "Denim jackets with satin-stitch embroidery: horses, wolves, birds and mountains. Ready-made S–XXL and custom embroidery. Made in Ukraine." },
};

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  const m = META[isLang(lang) ? lang : "uk"];
  return {
    metadataBase: new URL(process.env.SITE_URL || "https://tabun.mycomputer.education"),
    title: { default: m.title, template: "%s · TABUN" },
    description: m.description,
    openGraph: { siteName: "TABUN", type: "website", locale: lang === "en" ? "en_GB" : "uk_UA", title: m.title, description: m.description },
    robots: { index: false, follow: false }, // тестовий стенд
  };
}

export const viewport: Viewport = { themeColor: "#f4efe6" };

export default async function RootLayout({ children, params }: { children: React.ReactNode; params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  return (
    <html lang={lang} className={fontVars}>
      <body className="min-h-screen">
        <LangProvider lang={lang}>
          <StoreProvider>
            <ShopChrome>{children}</ShopChrome>
          </StoreProvider>
        </LangProvider>
      </body>
    </html>
  );
}
