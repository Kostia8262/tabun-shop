import Link from "next/link";
import { Icon } from "./Icon";
import { lhref, type Lang } from "@/lib/i18n";

export type Crumb = { href?: string; label: React.ReactNode };

/**
 * Хлібні крихти: «Головна › … › поточна». «Головну» додаємо самі; останній пункт — поточна сторінка (без посилання).
 * href — шлях без мовного префікса, lhref додає /en сам. Працює і в серверних, і в клієнтських компонентах.
 */
export function Breadcrumbs({ lang, crumbs, className = "" }: { lang: Lang; crumbs: Crumb[]; className?: string }) {
  const en = lang === "en";
  const all: Crumb[] = [{ href: "/", label: en ? "Home" : "Головна" }, ...crumbs];
  return (
    <nav aria-label={en ? "Breadcrumbs" : "Хлібні крихти"} className={`caption py-5 text-fg-subtle ${className}`}>
      <ol className="flex flex-wrap items-center gap-2">
        {all.map((c, i) => {
          const last = i === all.length - 1;
          return (
            <li key={i} className="flex items-center gap-2">
              {i > 0 && <Icon name="chevronRight" size={12} />}
              {last || !c.href ? (
                <span className={last ? "text-fg" : undefined} aria-current={last ? "page" : undefined}>{c.label}</span>
              ) : (
                <Link href={lhref(lang, c.href)} className="hover:text-fg">{c.label}</Link>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
