import type { Metadata } from "next";
import { asLang } from "@/lib/i18n";
import { NotFoundView } from "./NotFoundView";

// Next 15 бере metadata з not-found.tsx (resolve-metadata: errorConvention "not-found"), тому файл серверний,
// а тіло — у NotFoundView. Без цього вкладка 404 показувала загальний заголовок сайту.
export async function generateMetadata(props: { params?: Promise<{ lang?: string }> }): Promise<Metadata> {
  const lang = asLang((await props.params)?.lang);
  return { title: lang === "en" ? "Page not found" : "Сторінку не знайдено" };
}

export default function NotFound() {
  return <NotFoundView />;
}
