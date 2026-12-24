import Link from "next/link";
import { getSetting } from "@/lib/db";
import { getProduct } from "@/lib/catalog";
import { listOrders, listVariants, salesSummary, statusCounts, yearRevenue } from "@/lib/shop";
import { channelLabel, ORDER_STATUSES, statusLabel, statusTone } from "@/lib/shop-meta";
import { dt, money, toneClass } from "@/components/admin/format";
import { Card, Kpi, Table } from "@/components/admin/blocks";
import { requireAdmin } from "@/lib/auth";

export const metadata = { title: { absolute: "Огляд · Адмінка TABUN" } };

const PERIODS = { "7": "7 днів", "30": "30 днів", "90": "90 днів" } as const;

export default async function Dashboard({ searchParams }: { searchParams: Promise<{ p?: string }> }) {
  await requireAdmin(); // перевірка в самій сторінці: RSC-запит може оминути layout
  const p = ((await searchParams).p ?? "30") as keyof typeof PERIODS;
  const days = PERIODS[p] ? Number(p) : 30;
  const since = new Date(Date.now() - days * 864e5).toISOString();
  const s = salesSummary(since);
  const counts = statusCounts();
  const margin = s.revenue - s.cogs - s.fees - s.shipping;
  const lowMap = new Map<string, { slug: string; name: string; sizes: { size: string; a: number }[] }>();
  for (const v of listVariants()) {
    const a = v.on_hand - v.reserved;
    if (a > 1) continue;
    const g = lowMap.get(v.slug) ?? { slug: v.slug, name: getProduct(v.slug)?.name.replace(/^.*«(.+)».*$/, "$1") ?? v.slug, sizes: [] };
    g.sizes.push({ size: v.size, a });
    lowMap.set(v.slug, g);
  }
  // Спершу моделі, де щось закінчилось зовсім
  const lowByProduct = [...lowMap.values()].sort((x, y) => y.sizes.filter((v) => v.a === 0).length - x.sizes.filter((v) => v.a === 0).length);
  const recent = listOrders({ status: "active", limit: 6 });
  const fopLimit = Number(getSetting("fop_limit", "0"));
  const ytd = yearRevenue();

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="h3 hidden lg:block">Огляд</h1>
        <div className="flex gap-1 rounded-s bg-surface-alt p-1" role="tablist" aria-label="Період">
          {Object.entries(PERIODS).map(([k, l]) => (
            <Link key={k} href={`/admin?p=${k}`} role="tab" aria-selected={String(days) === k}
              className={`body-s rounded-xs px-3 py-1.5 ${String(days) === k ? "bg-surface font-semibold shadow-sm" : "text-fg-muted"}`}>{l}</Link>
          ))}
        </div>
        <Link href="/admin/orders/new" className="btn btn-primary btn-s">+ Замовлення</Link>
      </div>

      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi label="Замовлень" value={String(s.orders)} hint={s.cancelled ? `ще ${s.cancelled} скасовано` : undefined} />
        <Kpi label="Виручка" value={money(s.revenue)} hint={s.orders ? `середній чек ${money(s.revenue / s.orders)}` : undefined} />
        <Kpi label="Валова маржа" value={money(margin)} hint={s.revenue ? `${Math.round((margin / s.revenue) * 100)}% виручки` : undefined} />
        <Kpi label="Собівартість і витрати" value={money(s.cogs + s.fees + s.shipping)} hint="товар + комісії + доставка" />
      </section>

      <section>
        <h2 className="label-m mb-3 text-fg-subtle">Замовлення за статусами</h2>
        <div className="flex gap-2 overflow-x-auto pb-1">
          {ORDER_STATUSES.map((st) => (
            <Link key={st.id} href={`/admin/orders?status=${st.id}`} className="shrink-0 rounded-m border border-line bg-surface px-4 py-3">
              <span className={`caption rounded-xs px-1.5 py-0.5 ${toneClass(st.tone)}`}>{st.label}</span>
              <span className="h4 mt-1 block">{counts[st.id] ?? 0}</span>
            </Link>
          ))}
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="В роботі" action={<Link href="/admin/orders?status=active" className="caption text-primary underline">Усі</Link>}>
          {recent.length === 0 && <p className="body-s py-4 text-fg-subtle">Немає замовлень у роботі.</p>}
          <ul className="divide-y divide-line">
            {recent.map((o) => (
              <li key={o.id}>
                <Link href={`/admin/orders/${o.number}`} className="flex items-center gap-3 py-3">
                  <span className="min-w-0 flex-1">
                    <span className="body-s block font-semibold">{o.number} · {o.customer_name}</span>
                    <span className="caption block truncate text-fg-subtle">{o.items_text}</span>
                  </span>
                  <span className="text-right">
                    <span className={`caption block rounded-xs px-1.5 py-0.5 ${toneClass(statusTone(o.status))}`}>{statusLabel(o.status)}</span>
                    <span className="caption mt-1 block text-fg-subtle">{dt(o.created_at)}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </Card>

        <Card title="Закінчується" action={<Link href="/admin/stock" className="caption text-primary underline">Склад</Link>}>
          {lowByProduct.length === 0 && <p className="body-s py-4 text-fg-subtle">Усі розміри в наявності.</p>}
          <ul className="divide-y divide-line">
            {lowByProduct.slice(0, 8).map((g) => (
              <li key={g.slug} className="flex items-center justify-between gap-3 py-2.5">
                <span className="body-s min-w-0 truncate">{g.name}</span>
                <span className="flex shrink-0 gap-1">
                  {g.sizes.map((v) => (
                    <span key={v.size} className={`caption rounded-xs px-1.5 py-0.5 tabular-nums ${v.a === 0 ? "bg-surface-alt text-fg-subtle line-through" : "bg-accent-soft text-accent"}`} title={v.a === 0 ? "закінчився" : "остання"}>{v.size}</span>
                  ))}
                </span>
              </li>
            ))}
          </ul>
          {lowByProduct.length > 8 && <Link href="/admin/stock" className="caption mt-2 inline-block text-primary underline">Ще {lowByProduct.length - 8} моделей</Link>}
          <p className="caption mt-3 text-fg-subtle"><span className="rounded-xs bg-accent-soft px-1 text-accent">M</span> остання одиниця · <span className="rounded-xs bg-surface-alt px-1 line-through">M</span> закінчився</p>
        </Card>

        <Card title="Канали продажів">
          <Table head={["Канал", "Замовл.", "Виручка", "Маржа"]} rows={s.byChannel.map((c) => [channelLabel(c.channel), String(c.orders), money(c.revenue), money(c.margin)])} empty="Ще немає продажів за період." />
        </Card>

        <Card title="Джерела замовлень з сайту">
          <Table head={["utm_source", "Замовл.", "Виручка"]} rows={s.bySource.map((r) => [r.source, String(r.orders), money(r.revenue)])} empty="Ще немає замовлень із сайту." />
          <p className="caption mt-3 text-fg-subtle">Перше касання покупця: utm-мітки, gclid / fbclid. «Без міток» — прямий захід або посилання без utm.</p>
        </Card>
      </div>

      {fopLimit > 0 && (
        <Card title={`Дохід з 1 січня проти ліміту ФОП`}>
          <div className="flex items-baseline justify-between"><span className="h4">{money(ytd)}</span><span className="body-s text-fg-subtle">з {money(fopLimit)}</span></div>
          <div className="mt-3 h-2 overflow-hidden rounded-full bg-surface-alt">
            <div className={`h-full ${ytd / fopLimit >= 0.8 ? "bg-accent" : "bg-primary"}`} style={{ width: `${Math.min(100, (ytd / fopLimit) * 100)}%` }} />
          </div>
          {ytd / fopLimit >= 0.8 && <p className="caption mt-2 text-accent">Понад 80% ліміту — час говорити з бухгалтером.</p>}
        </Card>
      )}
    </div>
  );
}
