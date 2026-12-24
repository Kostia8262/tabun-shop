import { asLang } from "@/lib/i18n";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }) {
  const lang = asLang((await params).lang);
  return { title: lang === "en" ? "Custom embroidery" : "Вишивка на замовлення" };
}
export default function L({ children }: { children: React.ReactNode }) { return children; }
