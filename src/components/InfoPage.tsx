import Link from "next/link";
import { Icon } from "./Icon";

export function InfoPage({ title, crumb, children }: { title: string; crumb: string; children: React.ReactNode }) {
  return (
    <div className="container-ws pb-[var(--ws-section-y)]">
      <nav aria-label="Хлібні крихти" className="caption flex items-center gap-2 py-5 text-fg-subtle">
        <Link href="/">Головна</Link> <Icon name="chevronRight" size={12} /> <span className="text-fg">{crumb}</span>
      </nav>
      <h1 className="h2">{title}</h1>
      <div className="mt-8 max-w-[760px] space-y-8 body-m text-fg-muted [&_h2]:h4 [&_h2]:text-fg [&_h2]:mb-3 [&_b]:text-fg">{children}</div>
    </div>
  );
}
