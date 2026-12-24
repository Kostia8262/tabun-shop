import { DENIMS, ptext, type Product } from "@/lib/catalog";
import type { Lang } from "@/lib/i18n";

// Ілюстрація-заглушка, поки немає фото товару: силует джинсової куртки зі спини
// в кольорі деніму і «вишивкою» мотиву кольором нитки.
const MOTIF_SHAPES: Record<Product["motif"], React.ReactNode> = {
  koni: <path d="M-30 18c4-14 12-22 24-26l8-12 4 8c10 2 16 10 18 20l-6 2-4-8-6 4 2 16h-6l-4-14-14 6-2 12h-6l2-16Z" />,
  vovky: <path d="M-24 22-18 0l-10-16 14 6 8-10 8 10 14-6-10 16 6 22-12-8-6 6-6-6Z" />,
  ptakhy: <path d="M0 6C-10-8-26-10-38-4c10 0 18 6 22 14-8-2-14 0-18 6 12-4 24 0 34 6 10-6 22-10 34-6-4-6-10-8-18-6 4-8 12-14 22-14C26-10 10-8 0 6Z" />,
  hory: <path d="M-40 22-16-14-4 4 8-10 40 22Z" />,
  lysytsia: <path d="M-22 20c-4-14 2-26 14-30l-4-14 12 10 12-10-4 14c12 4 18 16 14 30-10-6-18-6-22 0-4-6-12-6-22 0Z" />,
  kvity: <path d="M0 20V-6M0 4c-8-2-14-8-14-16 8 0 14 6 14 16Zm0-6c8-2 14-8 14-16-8 0-14 6-14 16ZM0-6a8 8 0 1 1 0-16 8 8 0 1 1 0 16Zm-22 10a6 6 0 1 1 0-12 6 6 0 1 1 0 12Zm44 0a6 6 0 1 1 0-12 6 6 0 1 1 0 12Z" />,
};

// lang — пропсом: компонент рендериться і на сервері (головна), і всередині клієнтських карток.
export function JacketArt({ product, className = "", lang = "uk" }: { product: Product; className?: string; lang?: Lang }) {
  const denim = DENIMS[product.denim].hex;
  return (
    <svg viewBox="0 0 300 375" className={className} role="img" aria-label={`${ptext(product, lang).name} — ${lang === "en" ? "illustration" : "ілюстрація"}`} preserveAspectRatio="xMidYMid slice">
      <rect width="300" height="375" fill="var(--ws-surface-alt)" />
      <g transform="translate(150 196)">
        <path
          d="M-62-118h124l52 22 26 150-28 8-22-104 4 150h-188l4-150-22 104-28-8 26-150Z"
          fill={denim}
          stroke="#00000026"
          strokeWidth="1.5"
        />
        {product.model === "sherpa" && <path d="M-62-118h124l-14 18h-96Z" fill="#efe6d6" />}
        <path d="M-80-92h160" stroke="#ffffff40" strokeDasharray="3 3" />
        <path d="M-82 98h164" stroke="#ffffff40" strokeDasharray="3 3" />
        <g fill={product.thread} transform="translate(0 6) scale(1.3)" opacity="0.95">
          {MOTIF_SHAPES[product.motif]}
        </g>
        <circle cx="0" cy="6" r="58" fill="none" stroke={product.thread} strokeOpacity=".5" strokeDasharray="2 4" />
      </g>
    </svg>
  );
}
