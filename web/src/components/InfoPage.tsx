import { COMPANY } from "@/lib/company";
import { PageHead } from "./PageHead";
import type { Lang } from "@/lib/i18n";

export type TocItem = { id: string; title: string };

// Текстова сторінка: хлібні крихти, заголовок, необовʼязковий зміст збоку, типографіка для довгого тексту.
export function InfoPage({
  title, crumb, lead, toc, legal, lang = "uk", children,
}: { title: string; crumb: string; lead?: string; toc?: TocItem[]; legal?: boolean; lang?: Lang; children: React.ReactNode }) {
  const en = lang === "en";
  return (
    <div className="container-ws pb-[var(--ws-section-y)]">
      <PageHead lang={lang} crumbs={[{ label: crumb }]} title={title} lead={lead}>
        {legal && (
          <p className="caption mt-4 text-fg-subtle">
            {en ? "Version of" : "Редакція від"} {COMPANY.docsDate}
            {COMPANY.isDraft && <span className="ml-3 rounded-xs bg-accent-soft px-2 py-1 text-accent">{en ? "Test site: e-mail is a placeholder for now" : "Тестовий стенд: e-mail поки умовний"}</span>}
          </p>
        )}
      </PageHead>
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
