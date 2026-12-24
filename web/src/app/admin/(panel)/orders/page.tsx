import Link from "next/link";
import { listOrders } from "@/lib/shop";
import { CHANNELS, ORDER_STATUSES, carrierLabel, channelLabel } from "@/lib/shop-meta";
import { dt, money } from "@/components/admin/format";
import { PageTitle, StatusBadge } from "@/components/admin/blocks";
import { Icon } from "@/components/Icon";

export const metadata = { title: "Замовлення" };

export default async function Orders({ searchParams }: { searchParams: Promise<{ status?: string; channel?: string; q?: string }> }) {
  const f = await searchParams;
  const status = f.status ?? "", channel = f.channel ?? "", q = (f.q ?? "").slice(0, 60);
  const orders = listOrders({ status, channel, q });
  const qs = (patch: Record<string, string>) => {
    const p = new URLSearchParams({ ...(status && { status }), ...(channel && { channel }), ...(q && { q }), ...patch });
    for (const [k, v] of [...p]) if (!v) p.delete(k);
    const s = p.toString();
    return `/admin/orders${s ? `?${s}` : ""}`;
  };
  const chips = [{ id: "", label: "Усі" }, { id: "active", label: "В роботі" }, ...ORDER_STATUSES];

  return (
    <div>
      <PageTitle title="Замовлення">
        <form className="flex min-w-0 flex-1 gap-2 lg:max-w-[420px]" action="/admin/orders">
          {status && <input type="hidden" name="status" value={status} />}
          {channel && <input type="hidden" name="channel" value={channel} />}
          <label className="relative min-w-0 flex-1">
            <span className="sr-only">Пошук</span>
            <Icon name="search" size={18} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-fg-subtle" />
            <input name="q" defaultValue={q} placeholder="Номер, імʼя, телефон, ТТН" className="input !pl-10" />
          </label>
        </form>
        <Link href="/admin/orders/new" className="btn btn-primary shrink-0"><Icon name="plus" size={16} /> <span className="hidden sm:inline">Нове</span></Link>
      </PageTitle>

      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-3 sm:mx-0 sm:px-0">
        {chips.map((c) => (
          <Link key={c.id || "all"} href={qs({ status: c.id })} className={`body-s shrink-0 rounded-full border px-3.5 py-1.5 ${status === c.id ? "border-primary bg-primary text-on-primary" : "border-line bg-surface text-fg-muted"}`}>{c.label}</Link>
        ))}
      </div>
      <div className="-mx-4 mb-4 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:px-0">
        {[{ id: "", label: "Усі канали" }, ...CHANNELS].map((c) => (
          <Link key={c.id || "all"} href={qs({ channel: c.id })} className={`caption shrink-0 rounded-full px-3 py-1 ${channel === c.id ? "bg-fg text-bg" : "bg-surface-alt text-fg-muted"}`}>{c.label}</Link>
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
    </div>
  );
}
