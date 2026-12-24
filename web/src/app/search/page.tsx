import { Suspense } from "react";
import type { Metadata } from "next";
import { CatalogView } from "@/components/CatalogView";

export const metadata: Metadata = { title: "Пошук" };

export default async function SearchPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q } = await searchParams;
  const term = (q || "").slice(0, 80);
  return (
    <Suspense>
      <CatalogView searchMode title={term ? `Пошук: «${term}»` : "Пошук"} />
    </Suspense>
  );
}
