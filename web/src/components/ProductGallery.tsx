"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import { getProduct, ptext } from "@/lib/catalog";
import { Icon } from "./Icon";
import { useLang } from "./LangProvider";
import { ProductImage } from "./ProductCard";

const Viewer3D = dynamic(() => import("./Viewer3D").then((m) => m.Viewer3D), { ssr: false });

export function ProductGallery({ slug }: { slug: string }) {
  const p = getProduct(slug)!;
  const { lang, t } = useLang();
  const count = p.images?.length || 1;
  const [mode, setMode] = useState<"photo" | "3d">("photo");
  const [idx, setIdx] = useState(0);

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
          <Viewer3D src={p.model3d} title={ptext(p, lang).name} lift={p.model3dLift} />
        </div>
      ) : (
        <>
          {/* Телефон: квадрат не вище половини екрана, щоб назва й ціна були в першому екрані; комп'ютер: сітка 2×2 як у макеті */}
          <div key="photo" className="anim-photo lg:hidden">
            <div className="relative aspect-square max-h-[48svh] w-full overflow-hidden rounded-s bg-surface-alt">
              <ProductImage key={idx} product={p} index={idx} className="anim-photo" />
              {count > 1 && (
                <div className="absolute inset-x-0 bottom-3 flex justify-center gap-2">
                  {Array.from({ length: count }, (_, i) => (
                    <button key={i} onClick={() => setIdx(i)} aria-label={`${t({ uk: "Фото", en: "Photo" })} ${i + 1}`} className={`h-2 w-6 origin-center rounded-full transition-[scale,background-color] duration-[250ms] ${i === idx ? "bg-fg" : "scale-x-[.34] bg-fg/30"}`} />
                  ))}
                </div>
              )}
            </div>
          </div>
          <div className={`anim-photo hidden gap-3 lg:grid ${count > 1 ? "grid-cols-2" : ""}`}>
            {Array.from({ length: count }, (_, i) => (
              <div key={i} className="aspect-[4/5] overflow-hidden rounded-s bg-surface-alt">
                <ProductImage product={p} index={i} />
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
