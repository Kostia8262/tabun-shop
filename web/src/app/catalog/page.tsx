import { Suspense } from "react";
import type { Metadata } from "next";
import { CatalogView } from "@/components/CatalogView";

export const metadata: Metadata = { title: "Каталог курток з вишивкою" };

export default function CatalogPage() {
  return (
    <Suspense>
      <CatalogView title="Куртки з вишивкою" subtitle="Машинна вишивка гладдю · розміри S–XXL" />
    </Suspense>
  );
}
