import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { giftTotals, listGifts } from "@/lib/gift";
import { GIFT_STATUSES, GIFT_VALID_MONTHS, giftStatusLabel } from "@/lib/gift-meta";
import { dtFull, money } from "@/components/admin/format";
import { Kpi, PageTitle } from "@/components/admin/blocks";
import { Icon } from "@/components/Icon";
import { VoidGift } from "./VoidGift";

export const metadata = { title: "Сертифікати" };

const TONE: Record<string, string> = { active: "bg-[#3f6b3a1f] text-success", pending: "bg-accent-soft text-accent", used: "bg-surface-alt text-fg-subtle", expired: "bg-surface-alt text-fg-subtle", void: "bg-surface-alt text-fg-subtle line-through" };
const day = (iso: string | null) => (iso ? dtFull(iso).split(",")[0] : "—");

export default async function Gifts({ searchParams }: { searchParams: Promise<{ q?: string; status?: string }> }) {
  await requireAdmin(); // перевірка в самій сторінці: RSC-запит може оминути layout
  const f = await searchParams;
  const q = (f.q ?? "").slice(0, 60), status = GIFT_STATUSES.some((s) => s.id === f.status) ? f.status! : "";
  const rows = listGifts({ q, status });
  const totals = giftTotals();
  const link = (s: string) => `/admin/gifts?${new URLSearchParams({ ...(q && { q }), ...(s && { status: s }) })}`;

  return (
    <div>
      <PageTitle title="Подарункові сертифікати">
        <form className="flex w-full min-w-0 lg:w-[360px]" action="/admin/gifts">
          {status && <input type="hidden" name="status" value={status} />}
          <label className="relative min-w-0 flex-1">
            <span className="sr-only">Пошук</span>
            <Icon name="search" size={18} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-fg-subtle" />
            <input name="q" defaultValue={q} placeholder="Код, імʼя, телефон, № замовлення" className="input !pl-10" />
          </label>
        </form>
      </PageTitle>

      <div className="mb-5 grid grid-cols-2 gap-3 sm:max-w-[480px]">
        <Kpi label="Випущено" value={String(totals.n)} />
        <Kpi label="Чинний залишок" value={money(totals.open)} hint="Ще можуть списати в замовленнях" />
      </div>

      <div className="-mx-4 mb-4 flex gap-2 overflow-x-auto px-4 py-1 [scrollbar-width:none] sm:-mx-1 sm:px-1">
        {[{ id: "", label: "Усі" }, ...GIFT_STATUSES].map((s) => (
          <Link key={s.id} href={link(s.id)} aria-current={status === s.id ? "page" : undefined}
            className={`body-s shrink-0 rounded-s border px-3 py-1.5 ${status === s.id ? "border-primary bg-primary text-on-primary" : "border-line bg-surface"}`}>{s.label}</Link>
        ))}
      </div>

      {rows.length === 0 ? (
        <p className="body-s rounded-m border border-dashed border-line-strong p-8 text-center text-fg-subtle">
          {q || status ? "Нічого не знайдено" : "Сертифікатів ще немає. Вони зʼявляються, коли покупець оформлює замовлення зі сторінки /gift."}
        </p>
      ) : (
        <ul className="space-y-3">
          {rows.map((g) => (
            <li key={g.id} className="rounded-m border border-line bg-surface p-4">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <span className="body-m font-semibold tabular-nums tracking-wide">{g.code ?? "код ще не випущено"}</span>
                <span className={`caption rounded-xs px-1.5 py-0.5 ${TONE[g.status] ?? ""}`}>{giftStatusLabel(g.status)}</span>
                <span className="body-s ml-auto tabular-nums"><b>{money(g.balance)}</b> <span className="text-fg-subtle">з {money(g.amount)}</span></span>
              </div>
              <div className="caption mt-2 grid gap-x-6 gap-y-1 text-fg-muted sm:grid-cols-2 lg:grid-cols-4">
                <span>Покупець: {g.buyer_name || "—"}{g.buyer_phone ? `, ${g.buyer_phone}` : ""}</span>
                <span>Кому: {g.to_name || "—"}{g.recipient ? ` (${g.recipient})` : ""}</span>
                <span>Замовлення: {g.order_number ? <Link href={`/admin/orders/${g.order_number}`} className="underline">{g.order_number}</Link> : "—"}{g.order_paid ? "" : " · не оплачено"}</span>
                <span>Випущено {day(g.issued_at)} · діє до {day(g.expires_at)}</span>
              </div>
              {(g.status === "active" || g.status === "pending") && <VoidGift id={g.id} code={g.code} />}
            </li>
          ))}
        </ul>
      )}
      <p className="caption mt-4 text-fg-subtle">
        Код випускається, коли в картці замовлення позначено «Оплату отримано», і діє {GIFT_VALID_MONTHS} місяців. Списання й повернення при скасуванні рахуються самі.
        Анулювання не видаляє запис — сертифікат просто перестає діяти.
      </p>
    </div>
  );
}
