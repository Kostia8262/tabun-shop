import { Icon } from "./Icon";

export type AccordionItem = { id?: string; q: React.ReactNode; a: React.ReactNode };

// Плавне розкриття: ::details-content анімує висоту там, де браузер це вміє (interpolate-size); інакше відкривається миттєво.
// Група названа (group/acc), щоб акордеон усередині іншої .group (картка товару) не реагував на чужий стан.
const DETAILS =
  "group/acc border-b border-line [interpolate-size:allow-keywords] " +
  "[&::details-content]:h-0 [&::details-content]:overflow-hidden [&::details-content]:transition-[height,content-visibility] [&::details-content]:duration-300 [&::details-content]:ease-out [&::details-content]:[transition-behavior:allow-discrete] " +
  "[&[open]::details-content]:h-auto motion-reduce:[&::details-content]:transition-none";

const SUMMARY =
  "flex cursor-pointer list-none items-start justify-between gap-4 text-fg transition-colors hover:text-accent [&::-webkit-details-marker]:hidden " +
  "focus-visible:rounded-xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus";

const V = {
  // Часті питання, довгі відповіді.
  default: { summary: "py-4", q: "body-m font-bold", icon: 18, iconCls: "mt-1", a: "pb-5 pr-8" },
  // Характеристики в картці товару: компактніше, заголовок — label-m.
  spec: { summary: "py-3", q: "label-m", icon: 18, iconCls: "", a: "body-s pb-4 pr-6 text-fg-muted" },
} as const;

/**
 * Акордеон на <details>: працює без JS, Ctrl+F знаходить текст у закритих пунктах.
 * defaultOpen — id або індекси пунктів, відкритих спочатку.
 */
export function Accordion({
  items, variant = "default", defaultOpen = [], className = "",
}: { items: AccordionItem[]; variant?: "default" | "spec"; defaultOpen?: (string | number)[]; className?: string }) {
  const v = V[variant];
  return (
    <div className={`border-t border-line ${className}`}>
      {items.map((it, i) => (
        <details key={it.id ?? i} id={it.id} open={defaultOpen.includes(i) || (it.id !== undefined && defaultOpen.includes(it.id)) || undefined} className={DETAILS}>
          <summary className={`${SUMMARY} ${v.summary}`}>
            <span className={v.q}>{it.q}</span>
            <Icon name="chevronDown" size={v.icon} className={`${v.iconCls} shrink-0 text-fg-subtle transition-transform duration-300 group-open/acc:rotate-180 motion-reduce:transition-none`} />
          </summary>
          <div className={v.a}>{it.a}</div>
        </details>
      ))}
    </div>
  );
}
