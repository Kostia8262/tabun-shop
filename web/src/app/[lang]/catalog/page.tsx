import { Suspense } from "react";
import type { Metadata } from "next";
import { CatalogView } from "@/components/CatalogView";
import { asLang } from "@/lib/i18n";

const T = {
  uk: { meta: "Каталог курток з вишивкою", title: "Куртки з вишивкою", subtitle: "Машинна вишивка гладдю · розміри S\u2060–\u2060XXL" },
  en: { meta: "Embroidered jackets catalogue", title: "Embroidered jackets", subtitle: "Machine satin-stitch embroidery · sizes S\u2060–\u2060XXL" },
};

type P = { params: Promise<{ lang: string }> };

export async function generateMetadata({ params }: P): Promise<Metadata> {
  return { title: T[asLang((await params).lang)].meta };
}

export default async function CatalogPage({ params }: P) {
  const t = T[asLang((await params).lang)];
  return (
    <Suspense>
      <CatalogView title={t.title} subtitle={t.subtitle} />
    </Suspense>
  );
}
