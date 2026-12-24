import { getDb } from "@/lib/db";
import { CUSTOM_STATUSES, customStatusLabel } from "@/lib/shop-meta";
import { PageTitle } from "@/components/admin/blocks";
import { dtFull } from "@/components/admin/format";
import { CustomEdit } from "./CustomEdit";
import { requireAdmin } from "@/lib/auth";

export const metadata = { title: "Вишивка на замовлення" };

type Req = { id: number; number: string; status: string; name: string; phone: string; contact: string; size: string; base: string; motif: string; idea: string; photo_link: string; manager_note: string | null; created_at: string };

export default async function Custom({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  await requireAdmin(); // перевірка в самій сторінці: RSC-запит може оминути layout
  const status = (await searchParams).status ?? "";
  const rows = (status
    ? getDb().prepare("SELECT * FROM custom_requests WHERE status = ? ORDER BY id DESC LIMIT 200").all(status)
    : getDb().prepare("SELECT * FROM custom_requests ORDER BY id DESC LIMIT 200").all()) as Req[];

  return (
    <div>
      <PageTitle title="Вишивка на замовлення" />
      <div className="-mx-4 mb-4 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:px-0">
        {[{ id: "", label: "Усі" }, ...CUSTOM_STATUSES].map((c) => (
          <a key={c.id || "all"} href={c.id ? `/admin/custom?status=${c.id}` : "/admin/custom"} className={`body-s shrink-0 rounded-full border px-3.5 py-1.5 ${status === c.id ? "border-primary bg-primary text-on-primary" : "border-line bg-surface text-fg-muted"}`}>{c.label}</a>
        ))}
      </div>
      {rows.length === 0 && <p className="body-s rounded-m border border-dashed border-line-strong p-10 text-center text-fg-subtle">Заявок поки немає. Вони приходять з форми «Вишивка на замовлення» на сайті.</p>}
      <ul className="grid gap-3 lg:grid-cols-2">
        {rows.map((r) => (
          <li key={r.id} className="rounded-m border border-line bg-surface p-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="body-s font-semibold">{r.number} · {r.name}</p>
                <p className="caption text-fg-subtle">{dtFull(r.created_at)}</p>
              </div>
              <span className={`caption shrink-0 rounded-xs px-1.5 py-0.5 ${r.status === "new" ? "bg-accent-soft text-accent" : "bg-surface-alt text-fg-subtle"}`}>{customStatusLabel(r.status)}</span>
            </div>
            <p className="body-s mt-3 whitespace-pre-line">{r.idea}</p>
            <p className="caption mt-2 text-fg-subtle">{[r.base && `Основа: ${r.base}`, r.motif && `Мотив: ${r.motif}`, r.size && `Розмір: ${r.size}`, r.contact && `Звʼязок: ${r.contact}`].filter(Boolean).join(" · ")}</p>
            {r.photo_link && <a href={r.photo_link} target="_blank" rel="noopener noreferrer nofollow" className="caption mt-2 inline-block break-all text-primary underline">Фото / ескіз</a>}
            <div className="mt-3 flex flex-wrap gap-2">
              <a href={`tel:${r.phone.replace(/[^\d+]/g, "")}`} className="btn btn-secondary btn-s">{r.phone}</a>
            </div>
            <CustomEdit number={r.number} status={r.status} note={r.manager_note ?? ""} />
          </li>
        ))}
      </ul>
    </div>
  );
}
