"use client";

import Link from "next/link";
import { formatPrice } from "@/lib/catalog";
import type { GiftLine } from "@/lib/gift-meta";
import { useStore } from "@/lib/store";
import { useLang } from "./LangProvider";
import { Icon, Logo } from "./Icon";

/** Сам сертифікат: темно-зелена картка з «стібком» по краю — як вишивка на куртці. */
export function GiftCardArt({ amount, toName, fromName, compact, className = "" }: { amount: number; toName?: string; fromName?: string; compact?: boolean; className?: string }) {
  const { t } = useLang();
  return (
    <div className={`relative isolate aspect-[8/5] w-full overflow-hidden rounded-m bg-primary text-on-primary ${className}`}>
      <span aria-hidden className={`pointer-events-none absolute rounded-s border border-dashed border-on-primary/35 ${compact ? "inset-1" : "inset-2.5"}`} />
      {compact ? (
        <span className="absolute inset-0 grid place-items-center"><Icon name="gift" size={22} /></span>
      ) : (
        <div className="absolute inset-0 flex flex-col justify-between p-5 sm:p-7">
          <div className="flex items-start justify-between gap-3">
            <Logo className="[&_svg]:[stroke:var(--ws-on-primary)]" />
            <span className="label-s text-on-primary/75">{t({ uk: "Подарунковий сертифікат", en: "Gift card" })}</span>
          </div>
          <div>
            <p className="tabular-nums" style={{ font: "var(--type-cormorant-32-36-medium)", fontSize: "clamp(40px, 9vw, 60px)", lineHeight: 1, letterSpacing: "var(--track-cormorant-32)" }}>{formatPrice(amount)}</p>
            {(toName || fromName) && (
              <p className="caption mt-3 truncate text-on-primary/80">
                {toName ? `${t({ uk: "Для", en: "For" })} ${toName}` : ""}{toName && fromName ? " · " : ""}{fromName ? `${t({ uk: "від", en: "from" })} ${fromName}` : ""}
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

/** Рядок сертифіката в кошику / міні-кошику. */
export function GiftLineRow({ line, compact }: { line: GiftLine; compact?: boolean }) {
  const { removeGift } = useStore();
  const { href, t } = useLang();
  const name = t({ uk: `Подарунковий сертифікат ${formatPrice(line.amount)}`, en: `Gift card ${formatPrice(line.amount)}` });
  return (
    <div className="flex gap-4 py-4">
      <Link href={href("/gift")} className={`${compact ? "w-20" : "w-28"} shrink-0`} aria-label={name}>
        <GiftCardArt amount={line.amount} compact />
      </Link>
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-start justify-between gap-3">
          <span className="body-s font-medium">{name}</span>
          <button className="text-fg-subtle hover:text-fg" aria-label={t({ uk: `Видалити ${name}`, en: `Remove ${name}` })} onClick={() => removeGift(line.id)}>
            <Icon name="trash" size={18} />
          </button>
        </div>
        <p className="caption mt-1 text-fg-subtle">
          {[line.toName && `${t({ uk: "Кому", en: "To" })}: ${line.toName}`, line.fromName && `${t({ uk: "Від", en: "From" })}: ${line.fromName}`].filter(Boolean).join(" · ") || t({ uk: "Електронний код — без доставки", en: "E-code, nothing to ship" })}
        </p>
        <div className="mt-auto flex items-center justify-between pt-3">
          <span className="caption text-fg-muted">{t({ uk: "Код — після оплати", en: "Code sent after payment" })}</span>
          <span className="body-s font-bold">{formatPrice(line.amount)}</span>
        </div>
      </div>
    </div>
  );
}
