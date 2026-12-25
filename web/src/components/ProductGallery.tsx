"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import { getProduct, ptext } from "@/lib/catalog";
import { Icon } from "./Icon";
import { useLang } from "./LangProvider";
import { PhotoCarousel } from "./PhotoCarousel";

const Viewer3D = dynamic(() => import("./Viewer3D").then((m) => m.Viewer3D), { ssr: false });

export function ProductGallery({ slug }: { slug: string }) {
  const p = getProduct(slug)!;
  const { lang, t } = useLang();
  const [mode, setMode] = useState<"photo" | "3d">("photo");

  return (
    <div>
      {p.model3d && (
        <div className="mb-3 inline-flex rounded-s border border-line bg-surface p-1" role="tablist">
          <button role="tab" aria-selected={mode === "photo"} onClick={() => setMode("photo")} className={`btn btn-s rounded-xs ${mode === "photo" ? "btn-primary" : "hover:bg-surface-alt"}`}>{t({ uk: "Фото", en: "Photos" })}</button>
          <button role="tab" aria-selected={mode === "3d"} onClick={() => setMode("3d")} className={`btn btn-s rounded-xs ${mode === "3d" ? "btn-primary" : "hover:bg-surface-alt"}`}>
            <Icon name="cube" size={18} /> {t({ uk: "3D-примірка", en: "3D view" })}
          </button>
        </div>
      )}

      {mode === "3d" && p.model3d ? (
        <div key="3d" className="anim-photo aspect-square max-h-[48svh] w-full overflow-hidden rounded-s lg:aspect-auto lg:max-h-none lg:h-[min(78vh,760px)]">
          <Viewer3D src={p.model3d} title={ptext(p, lang).name} />
        </div>
      ) : (
        // Карусель: стрілки, перетягування, лупа (25.12.2026). Рамка рівно 4:5, як самі фото 960×1200, — інакше object-cover
        // обрізає кадр з усіх боків. Задаємо висоту, ширина — з пропорції. Телефон — до половини екрана, щоб назва й ціна
        // були в першому екрані; комп'ютер — до 520 px (у 1,5 раза менше за колишні 780, рішення власника 25.12).
        <PhotoCarousel key="photo" product={p} className="anim-photo mx-auto aspect-[4/5] h-[min(50svh,calc((100vw-32px)*1.25))] w-auto max-w-full lg:h-[min(64vh,520px)]" />
      )}
    </div>
  );
}
