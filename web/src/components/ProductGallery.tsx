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
          <button role="tab" aria-selected={mode === "photo"} onClick={() => setMode("photo")} className={`btn btn-s rounded-xs ${mode === "photo" ? "btn-primary" : ""}`}>{t({ uk: "Фото", en: "Photos" })}</button>
          <button role="tab" aria-selected={mode === "3d"} onClick={() => setMode("3d")} className={`btn btn-s rounded-xs ${mode === "3d" ? "btn-primary" : ""}`}>
            <Icon name="cube" size={18} /> {t({ uk: "3D-примірка", en: "3D view" })}
          </button>
        </div>
      )}

      {mode === "3d" && p.model3d ? (
        <div key="3d" className="anim-photo aspect-square max-h-[48svh] w-full overflow-hidden rounded-s lg:aspect-auto lg:max-h-none lg:h-[min(78vh,760px)]">
          <Viewer3D src={p.model3d} title={ptext(p, lang).name} />
        </div>
      ) : (
        // Карусель: стрілки, перетягування, лупа (25.12.2026). Телефон — квадрат не вище половини екрана, щоб назва й ціна
        // були в першому екрані; комп'ютер — 4:5 до висоти вікна.
        <PhotoCarousel key="photo" product={p} className="anim-photo aspect-square max-h-[48svh] w-full lg:aspect-[4/5] lg:max-h-[min(80vh,780px)]" />
      )}
    </div>
  );
}
