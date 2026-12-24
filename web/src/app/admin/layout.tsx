import type { Metadata, Viewport } from "next";
import "../globals.css";
import { fontVars } from "@/lib/fonts";

// Окремий кореневий макет адмінки: вітрина живе в app/[lang] зі своїм <html lang>.
export const metadata: Metadata = { title: { default: "Адмінка · TABUN", template: "%s · TABUN" }, robots: { index: false, follow: false } };
export const viewport: Viewport = { themeColor: "#f6f1e9" };

export default function AdminRoot({ children }: { children: React.ReactNode }) {
  return (
    <html lang="uk" className={fontVars}>
      <body className="min-h-screen">{children}</body>
    </html>
  );
}
