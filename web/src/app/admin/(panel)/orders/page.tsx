import Link from "next/link";
import { listOrders } from "@/lib/shop";
import { ORDER_STATUSES, carrierLabel, channelLabel } from "@/lib/shop-meta";
import { Board } from "./Board";
import { ChannelSelect } from "./ChannelSelect";
import { dt, money } from "@/components/admin/format";
import { PageTitle, StatusBadge } from "@/components/admin/blocks";
import { Icon } from "@/components/Icon";
import { requireAdmin } from "@/lib/auth";

export const metadata = { title: "Замовлення" };

export default async function Orders({ searchParams }: { searchParams: Promise<{ status?: string; channel?: string; q?: string; view?: string }> }) {
  await requireAdmin(); // перевірка в самій сторінці: RSC-запит може оминути layout
  const f = await searchParams;
  const view = f.view === "list" ? "list" : "board";
  const status = view === "list" ? f.status ?? "" : "", channel = f.channel ?? "", q = (f.q ?? "").slice(0, 60);
  // node:sqlite віддає обʼєкти без прототипу — у клієнтську дошку тільки копії
  const orders = listOrders({ status, channel, q, limit: view === "board" ? 500 : 200 }).map((o) => ({ ...o }));
  const qs = (patch: Record<string, string>) => {
    const p = new URLSearchParams({ ...(view === "list" && { view }), ...(status && { status }), ...(channel && { channel }), ...(q && { q }), ...patch });
    for (const [k, v] of [...p]) if (!v) p.delete(k);
    const s = p.toString();
    return `/admin/orders${s ? `?${s}` : ""}`;
  };
  const base = new URLSearchParams({ ...(view === "list" && { view }), ...(status && { status }), ...(q && { q }) }).toString();
  const chips = [{ id: "", label: "Усі" }, { id: "active", label: "В роботі" }, ...ORDER_STATUSES];
  const tab = (v: string) => `body-s rounded-s px-2.5 py-1.5 sm:px-3 ${view === v ? "bg-surface font-semibold text-fg shadow-[0_1px_2px_#1f1b161a]" : "text-fg-muted"}`;

  return (
    <div>
      <PageTitle title="Замовлення">
        <div className="flex w-full flex-wrap items-center gap-2 lg:w-auto lg:flex-nowrap">
          <form className="flex min-w-0 basis-full sm:basis-auto sm:flex-1 lg:w-[320px] lg:flex-none" action="/admin/orders">
            {view === "list" && <input type="hidden" name="view" value="list" />}
            {status && <input type="hidden" name="status" value={status} />}
            {channel && <input type="hidden" name="channel" value={channel} />}
            <label className="relative min-w-0 flex-1">
              <span className="sr-only">Пошук</span>
              <Icon name="search" size={18} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-fg-subtle" />
              <input name="q" defaultValue={q} placeholder="Номер, імʼя, телефон, ТТН" className="input !pl-10" />
            </label>
          </form>
          <ChannelSelect value={channel} base={base} />
          <nav aria-label="Вигляд" className="flex shrink-0 rounded-s bg-surface-alt p-1">
            <Link href={qs({ view: "", status: "" })} aria-current={view === "board" ? "page" : undefined} className={tab("board")}>Дошка</Link>
            <Link href={qs({ view: "list" })} aria-current={view === "list" ? "page" : undefined} className={tab("list")}>Список</Link>
          </nav>
          <Link href="/admin/orders/new" aria-label="Нове замовлення" className="btn btn-primary shrink-0 max-sm:!px-3.5"><Icon name="plus" size={16} /> <span className="hidden sm:inline">Нове</span></Link>
        </div>
      </PageTitle>

      {view === "board" ? (
        <>
          <Board orders={orders} />
          <p className="caption mt-1 text-fg-subtle">Скасовані й повернення — у <Link href={qs({ view: "list", status: "cancelled" })} className="underline">списку</Link>. Перетягніть картку в іншу колонку або натисніть кнопку наступного етапу.</p>
        </>
      ) : (
      <>
      <div className="-mx-4 mb-4 flex gap-2 overflow-x-auto px-4 py-1 [scrollbar-width:none] sm:-mx-1 sm:px-1">
        {chips.map((c) => (
          <Link key={c.id || "all"} href={qs({ status: c.id })} className={`body-s shrink-0 rounded-full border px-3.5 py-1.5 ${status === c.id ? "border-primary bg-primary text-on-primary" : "border-line bg-surface text-fg-muted"}`}>{c.label}</Link>
        ))}
      </div>

      {orders.length === 0 && (
        <div className="rounded-m border border-dashed border-line-strong p-10 text-center">
          <p className="body-m">Замовлень не знайдено</p>
          <p className="caption mt-1 text-fg-subtle">Змініть фільтр або додайте замовлення з Etsy, Instagram чи телефону вручну.</p>
        </div>
      )}

      {/* Телефон — картки */}
      <ul className="space-y-3 lg:hidden">
        {orders.map((o) => (
          <li key={o.id}>
            <Link href={`/admin/orders/${o.number}`} className="block rounded-m border border-line bg-surface p-4 active:bg-surface-alt">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="body-s font-semibold">{o.number}</p>
                  <p className="caption text-fg-subtle">{dt(o.created_at)} · {channelLabel(o.channel)}</p>
                </div>
                <StatusBadge status={o.status} />
              </div>
              <p className="body-s mt-2 line-clamp-2 text-fg-muted">{o.items_text}</p>
              <div className="mt-3 flex items-end justify-between gap-3">
                <p className="caption min-w-0 truncate text-fg-subtle">{o.customer_name} · {o.customer_phone}</p>
                <p className="body-m shrink-0 font-semibold tabular-nums">{money(o.total)}{o.paid ? <span className="caption ml-1 text-success">✓</span> : null}</p>
              </div>
            </Link>
          </li>
        ))}
      </ul>

      {/* Десктоп — таблиця */}
      {orders.length > 0 && (
        <div className="hidden overflow-hidden rounded-m border border-line bg-surface lg:block">
          <table className="body-s w-full">
            <thead className="bg-surface-alt">
              <tr className="caption text-left text-fg-subtle">
                {["Номер", "Дата", "Покупець", "Товари", "Доставка", "Сума", "Статус"].map((h) => <th key={h} className="px-4 py-2.5 font-medium">{h}</th>)}
              </tr>
            </thead>
            <tbody>
              {orders.map((o) => (
                <tr key={o.id} className="border-t border-line hover:bg-bg">
                  <td className="px-4 py-3"><Link href={`/admin/orders/${o.number}`} className="font-semibold underline-offset-2 hover:underline">{o.number}</Link><span className="caption block text-fg-subtle">{channelLabel(o.channel)}</span></td>
                  <td className="whitespace-nowrap px-4 py-3 text-fg-muted">{dt(o.created_at)}</td>
                  <td className="px-4 py-3">{o.customer_name}<span className="caption block text-fg-subtle">{o.customer_phone}</span></td>
                  <td className="max-w-[260px] px-4 py-3 text-fg-muted"><span className="line-clamp-2">{o.items_text}</span></td>
                  <td className="px-4 py-3 text-fg-muted">{carrierLabel(o.carrier)}{o.ttn && <span className="caption block">{o.ttn}</span>}</td>
                  <td className="whitespace-nowrap px-4 py-3 font-semibold tabular-nums">{money(o.total)}{o.paid ? <span className="caption ml-1 text-success" title="Оплачено">✓</span> : null}</td>
                  <td className="px-4 py-3"><StatusBadge status={o.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      </>
      )}
    </div>
  );
}
