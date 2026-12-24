import type { Metadata } from "next";
import { asLang } from "@/lib/i18n";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  return { title: asLang((await params).lang) === "en" ? "Cart" : "Кошик" };
}
export default function L({ children }: { children: React.ReactNode }) { return children; }
