import { Suspense } from "react";
import type { Metadata } from "next";
import { CatalogView } from "@/components/CatalogView";
import { asLang } from "@/lib/i18n";

const T = {
  uk: { title: "Пошук", term: (q: string) => `Пошук: «${q}»` },
  en: { title: "Search", term: (q: string) => `Search: “${q}”` },
};

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  return { title: T[asLang((await params).lang)].title };
}

export default async function SearchPage({ params, searchParams }: { params: Promise<{ lang: string }>; searchParams: Promise<{ q?: string }> }) {
  const t = T[asLang((await params).lang)];
  const { q } = await searchParams;
  const term = (q || "").slice(0, 80);
  return (
    <Suspense>
      <CatalogView searchMode title={term ? t.term(term) : t.title} />
    </Suspense>
  );
}
