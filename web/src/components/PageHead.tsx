import { Breadcrumbs, type Crumb } from "./Breadcrumbs";
import type { Lang } from "@/lib/i18n";

/**
 * Голова внутрішньої сторінки: крихти → H1 (стиль .h2) → лід. children — під лідом (дата редакції, кнопки тощо).
 * Та сама розмітка, що в InfoPage, — щоб кошик, оформлення, кабінет і текстові сторінки починались однаково.
 */
export function PageHead({
  lang, crumbs, title, lead, children, className = "",
}: { lang: Lang; crumbs: Crumb[]; title: React.ReactNode; lead?: React.ReactNode; children?: React.ReactNode; className?: string }) {
  return (
    <div className={className}>
      <Breadcrumbs lang={lang} crumbs={crumbs} />
      <h1 className="h2 max-w-[860px]">{title}</h1>
      {lead && <p className="body-l mt-4 max-w-(--measure-l) text-fg-muted">{lead}</p>}
      {children}
    </div>
  );
}
