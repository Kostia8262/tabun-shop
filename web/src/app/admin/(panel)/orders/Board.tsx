"use client";

import Link from "next/link";
import { useEffect, useState, useTransition } from "react";
import { changeStatus } from "@/app/admin/actions";
import { NEXT_STATUS, STATUS_COLOR, channelLabel, statusLabel, stockState } from "@/lib/shop-meta";
import { dt, money } from "@/components/admin/format";
import { Icon } from "@/components/Icon";

export type BoardOrder = {
  id: number; number: string; status: string; channel: string; created_at: string;
  customer_name: string; customer_phone: string; items_text: string; total: number; paid: number; ttn: string | null;
};

// Робочі етапи. Скасовані й повернення на дошку не потрапляють — вони в списку.
const COLUMNS = ["new", "confirmed", "packed", "shipped", "delivered"] as const;
// Колір етапу (STATUS_COLOR): напівпрозорий фон колонки, крапка в заголовку й смужка зліва на картці.
const TINT = STATUS_COLOR;
const DONE_LIMIT = 20; // «Отримане» росте безкінечно — показуємо останні

export function Board({ orders: initial }: { orders: BoardOrder[] }) {
  const [orders, setOrders] = useState(initial);
  const [drag, setDrag] = useState<string | null>(null);
  const [over, setOver] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ ok?: string; error?: string } | null>(null);
  const [pending, start] = useTransition();
  useEffect(() => setOrders(initial), [initial]);
  useEffect(() => { if (!msg) return; const t = setTimeout(() => setMsg(null), 4000); return () => clearTimeout(t); }, [msg]);

  function move(number: string, to: string) {
    const o = orders.find((x) => x.number === number);
    if (!o || o.status === to) return;
    // Повернути відправлене назад на склад — дія відчутна, питаємо.
    if (stockState(o.status) === "sold" && stockState(to) !== "sold" && !confirm(`${number}: повернути товар на склад і перевести в «${statusLabel(to)}»?`)) return;
    const prev = orders;
    setOrders((list) => list.map((x) => (x.number === number ? { ...x, status: to } : x)));
    start(async () => {
      const fd = new FormData();
      fd.set("number", number);
      fd.set("status", to);
      const r = await changeStatus(null, fd);
      if (r?.error) { setOrders(prev); setMsg({ error: `${number}: ${r.error}` }); }
      else setMsg({ ok: `${number} → ${statusLabel(to)}` });
    });
  }

  return (
    <div className="relative">
      {msg && (
        <p role="status" className={`body-s fixed bottom-24 left-1/2 z-50 -translate-x-1/2 rounded-full px-4 py-2 shadow-lg lg:bottom-6 ${msg.error ? "bg-error text-white" : "bg-fg text-bg"}`}>
          {msg.error ?? msg.ok}
        </p>
      )}
      <div className="-mx-4 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 pb-4 sm:scroll-px-0 sm:mx-0 sm:px-0 xl:grid xl:snap-none xl:grid-cols-5 xl:overflow-visible">
        {COLUMNS.map((col) => {
          let items = orders.filter((o) => o.status === col);
          const total = items.length;
          if (col === "delivered") items = items.slice(0, DONE_LIMIT);
          const sum = items.reduce((s, o) => s + o.total, 0);
          return (
            <section
              key={col}
              aria-label={statusLabel(col)}
              onDragOver={(e) => { if (drag) { e.preventDefault(); setOver(col); } }}
              onDragLeave={() => setOver((c) => (c === col ? null : c))}
              onDrop={(e) => { e.preventDefault(); if (drag) move(drag, col); setDrag(null); setOver(null); }}
              style={{ backgroundColor: `${TINT[col]}${over === col ? "29" : "12"}`, borderColor: over === col ? TINT[col] : `${TINT[col]}33` }}
              className="flex w-[82vw] max-w-[320px] shrink-0 snap-start flex-col rounded-m border transition-colors sm:w-[300px] xl:w-auto xl:max-w-none"
            >
              <header className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 px-3 pb-2 pt-3">
                <h2 className="body-s flex items-center gap-2 font-semibold"><span aria-hidden="true" className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: TINT[col] }} />{statusLabel(col)} <span className="caption ml-1 rounded-full bg-surface px-1.5 py-0.5 text-fg-subtle">{total}</span></h2>
                {sum > 0 && <span className="caption shrink-0 whitespace-nowrap tabular-nums text-fg-subtle">{money(sum)}</span>}
              </header>
              <ul className="flex min-h-[120px] flex-1 flex-col gap-2 px-2 pb-2">
                {items.length === 0 && <li className="caption grid flex-1 place-items-center rounded-s border border-dashed text-fg-subtle" style={{ borderColor: `${TINT[col]}40` }}>Порожньо</li>}
                {items.map((o) => {
                  const next = NEXT_STATUS[o.status];
                  return (
                    <li
                      key={o.id}
                      draggable
                      onDragStart={(e) => { setDrag(o.number); e.dataTransfer.effectAllowed = "move"; e.dataTransfer.setData("text/plain", o.number); }}
                      onDragEnd={() => { setDrag(null); setOver(null); }}
                      style={{ borderLeftColor: TINT[o.status] ?? TINT[col] }}
                      className={`rounded-s border border-l-[3px] border-line bg-surface p-3 shadow-[0_1px_2px_#1f1b160d] transition-opacity [@media(pointer:fine)]:cursor-grab ${drag === o.number ? "opacity-40" : ""}`}
                    >
                      <div className="flex flex-wrap items-baseline justify-between gap-x-2">
                        <Link href={`/admin/orders/${o.number}`} className="body-s whitespace-nowrap font-semibold underline-offset-2 hover:underline">{o.number}</Link>
                        <span className="body-s shrink-0 whitespace-nowrap font-semibold tabular-nums">{money(o.total)}{o.paid ? <span className="caption ml-1 text-success" title="Оплачено">✓</span> : null}</span>
                      </div>
                      <p className="caption text-fg-subtle">{dt(o.created_at)} · {channelLabel(o.channel)}</p>
                      <p className="caption mt-1.5 line-clamp-2 text-fg-muted">{o.items_text}</p>
                      <p className="caption mt-1.5 truncate text-fg">{o.customer_name}</p>
                      {o.ttn && <p className="caption truncate text-fg-subtle">ТТН {o.ttn}</p>}
                      {next && (
                        <button
                          type="button"
                          disabled={pending}
                          onClick={() => move(o.number, next)}
                          className="caption mt-2 inline-flex w-full items-center justify-center gap-1 rounded-xs border border-line py-1.5 text-fg-muted hover:border-primary hover:text-primary disabled:opacity-50"
                        >
                          {statusLabel(next)} <Icon name="arrowRight" size={14} />
                        </button>
                      )}
                    </li>
                  );
                })}
                {col === "delivered" && total > DONE_LIMIT && (
                  <li><Link href="/admin/orders?view=list&status=delivered" className="caption block py-1 text-center text-fg-subtle underline">Усі отримані ({total})</Link></li>
                )}
              </ul>
            </section>
          );
        })}
      </div>
    </div>
  );
}
