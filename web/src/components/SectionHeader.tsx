import Link from "next/link";
import { Icon } from "./Icon";
import { lhref, type Lang } from "@/lib/i18n";

/** Заголовок секції (.h2) і посилання «Дивитися всі» праворуч. href — шлях без мовного префікса. */
export function SectionHeader({
  lang, title, href, linkLabel, id, className = "",
}: { lang: Lang; title: React.ReactNode; href?: string; linkLabel?: React.ReactNode; id?: string; className?: string }) {
  return (
    <div className={`flex flex-wrap items-end justify-between gap-x-6 gap-y-3 ${className}`}>
      <h2 id={id} className="h2">{title}</h2>
      {href && (
        <Link href={lhref(lang, href)} className="link-arrow">
          {linkLabel ?? (lang === "en" ? "See all" : "Дивитися всі")} <Icon name="arrowRight" size={14} />
        </Link>
      )}
    </div>
  );
}
