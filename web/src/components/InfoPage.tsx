import Link from "next/link";
import { COMPANY } from "@/lib/company";
import { Icon } from "./Icon";
import { lhref, type Lang } from "@/lib/i18n";

export type TocItem = { id: string; title: string };

// Текстова сторінка: хлібні крихти, заголовок, необовʼязковий зміст збоку, типографіка для довгого тексту.
export function InfoPage({
  title, crumb, lead, toc, legal, lang = "uk", children,
}: { title: string; crumb: string; lead?: string; toc?: TocItem[]; legal?: boolean; lang?: Lang; children: React.ReactNode }) {
  const en = lang === "en";
  return (
    <div className="container-ws pb-[var(--ws-section-y)]">
      <nav aria-label={en ? "Breadcrumbs" : "Хлібні крихти"} className="caption flex items-center gap-2 py-5 text-fg-subtle">
        <Link href={lhref(lang, "/")}>{en ? "Home" : "Головна"}</Link> <Icon name="chevronRight" size={12} /> <span className="text-fg">{crumb}</span>
      </nav>
      <h1 className="h2 max-w-[860px]">{title}</h1>
      {lead && <p className="body-l mt-4 max-w-[720px] text-fg-muted">{lead}</p>}
      {legal && (
        <p className="caption mt-4 text-fg-subtle">
          {en ? "Version of" : "Редакція від"} {COMPANY.docsDate}
          {COMPANY.isDraft && <span className="ml-3 rounded-xs bg-accent-soft px-2 py-1 text-accent">{en ? "Test site: e-mail is a placeholder for now" : "Тестовий стенд: e-mail поки умовний"}</span>}
        </p>
      )}
      <div className={`mt-10 grid gap-10 ${toc ? "lg:grid-cols-[240px_1fr]" : ""}`}>
        {toc && (
          <nav aria-label={en ? "Contents" : "Зміст"} className="hidden lg:block">
            <div className="sticky top-[140px] space-y-2 border-l border-line pl-4">
              <p className="label-s mb-3 text-fg-subtle">{en ? "Contents" : "Зміст"}</p>
              {toc.map((t) => (
                <a key={t.id} href={`#${t.id}`} className="body-s block text-fg-muted hover:text-fg">{t.title}</a>
              ))}
            </div>
          </nav>
        )}
        <div className="prose-ws min-w-0 max-w-[760px]">{children}</div>
      </div>
    </div>
  );
}

export function Section({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section id={id} className="scroll-mt-[150px]">
      <h2>{title}</h2>
      {children}
    </section>
  );
}
