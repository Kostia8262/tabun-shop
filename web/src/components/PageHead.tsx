import { Breadcrumbs, type Crumb } from "./Breadcrumbs";
import { BackButton } from "./BackButton";
import type { Lang } from "@/lib/i18n";

/**
 * Голова внутрішньої сторінки: крихти → стрілка «назад» + H1 (стиль .h2) → лід. children — під лідом (дата редакції, кнопки тощо).
 * Та сама розмітка, що в InfoPage, — щоб кошик, оформлення, кабінет і текстові сторінки починались однаково.
 */
export function PageHead({
  lang, crumbs, title, lead, children, className = "",
}: { lang: Lang; crumbs: Crumb[]; title: React.ReactNode; lead?: React.ReactNode; children?: React.ReactNode; className?: string }) {
  return (
    <div className={className}>
      <Breadcrumbs lang={lang} crumbs={crumbs} />
      <div className="flex max-w-[860px] items-start gap-3">
        <BackButton lang={lang} fallback={[...crumbs].reverse().find((c) => c.href)?.href ?? "/"} className="lg:mt-2" />
        <h1 className="h2 min-w-0">{title}</h1>
      </div>
      {lead && <p className="body-l mt-4 max-w-(--measure-l) text-fg-muted">{lead}</p>}
      {children}
    </div>
  );
}
