import Link from "next/link";
import { getDb } from "@/lib/db";
import { markAllRead } from "@/app/admin/actions";
import { PageTitle } from "@/components/admin/blocks";
import { dtFull } from "@/components/admin/format";
import { BrowserNotify } from "./BrowserNotify";
import { requireAdmin } from "@/lib/auth";

export const metadata = { title: "Сповіщення" };

type N = { id: number; at: string; kind: string; title: string; body: string | null; link: string | null; read_at: string | null };

export default async function Notifications() {
  await requireAdmin(); // перевірка в самій сторінці: RSC-запит може оминути layout
  const rows = getDb().prepare("SELECT * FROM notifications ORDER BY id DESC LIMIT 100").all() as N[];
  const unread = rows.filter((r) => !r.read_at).length;
  return (
    <div className="max-w-[760px]">
      <PageTitle title="Сповіщення">
        {unread > 0 && <form action={markAllRead}><button className="btn btn-secondary btn-s">Позначити всі прочитаними</button></form>}
      </PageTitle>
      <BrowserNotify />
      {rows.length === 0 && <p className="body-s rounded-m border border-dashed border-line-strong p-10 text-center text-fg-subtle">Поки тихо. Тут зʼявляться нові замовлення, заявки на вишивку й розміри, що закінчуються.</p>}
      <ul className="divide-y divide-line overflow-hidden rounded-m border border-line bg-surface">
        {rows.map((r) => {
          const inner = (
            <>
              <span className={`mt-1.5 size-2 shrink-0 rounded-full ${r.read_at ? "bg-transparent" : "bg-accent"}`} aria-hidden />
              <span className="min-w-0 flex-1">
                <span className={`body-s block ${r.read_at ? "" : "font-semibold"}`}>{r.title}</span>
                {r.body && <span className="caption mt-0.5 block line-clamp-3 whitespace-pre-line text-fg-muted">{r.body}</span>}
                <span className="caption mt-1 block text-fg-subtle">{dtFull(r.at)}</span>
              </span>
            </>
          );
          return (
            <li key={r.id}>
              {r.link ? <Link href={r.link} className="flex gap-3 p-4 hover:bg-bg">{inner}</Link> : <div className="flex gap-3 p-4">{inner}</div>}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
