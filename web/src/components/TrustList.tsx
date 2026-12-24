import { Icon } from "./Icon";
import { COD_PREPAY, FREE_SHIPPING_FROM, RETURN_DAYS, formatPrice } from "@/lib/catalog";
import type { Lang, L10n } from "@/lib/i18n";

// Чотири обіцянки магазину. Числа — лише з констант catalog.ts, щоб не розходились зі сторінками доставки й повернення.
function items(): { icon: string; label: L10n }[] {
  return [
    { icon: "card", label: { uk: `Оплата карткою або при отриманні (передоплата ${formatPrice(COD_PREPAY)})`, en: `Pay by card or on delivery (${formatPrice(COD_PREPAY)} prepayment)` } },
    { icon: "truck", label: { uk: `Безкоштовна доставка від ${formatPrice(FREE_SHIPPING_FROM)}`, en: `Free delivery over ${formatPrice(FREE_SHIPPING_FROM)}` } },
    { icon: "return", label: { uk: `Обмін і повернення ${RETURN_DAYS} днів`, en: `${RETURN_DAYS}-day exchanges and returns` } },
    { icon: "box", label: { uk: "Відправка за 1–2 робочі дні", en: "Ships in 1–2 working days" } },
  ];
}

/**
 * full — сітка з іконками в колі (головна, кошик, оформлення); compact — стовпчик під кнопкою (картка товару, міні-кошик).
 */
export function TrustList({ lang, variant = "compact", className = "" }: { lang: Lang; variant?: "full" | "compact"; className?: string }) {
  const list = items();
  if (variant === "full") {
    return (
      <ul className={`grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4 ${className}`}>
        {list.map((i) => (
          <li key={i.icon} className="flex items-start gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-accent-soft text-accent">
              <Icon name={i.icon} size={18} />
            </span>
            <span className="body-s pt-2.5 font-semibold">{i.label[lang]}</span>
          </li>
        ))}
      </ul>
    );
  }
  return (
    <ul className={`space-y-2 body-s text-fg-muted ${className}`}>
      {list.map((i) => (
        <li key={i.icon} className="flex items-center gap-2">
          <Icon name={i.icon} size={18} className="shrink-0" /> {i.label[lang]}
        </li>
      ))}
    </ul>
  );
}
