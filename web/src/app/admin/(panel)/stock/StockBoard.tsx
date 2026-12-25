"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { stockAction, waitlistDoneAction } from "@/app/admin/actions";
import { ActionForm, Field, Submit } from "@/components/admin/ui";
import { Icon } from "@/components/Icon";
import { useDialog } from "@/lib/useDialog";
import { MOVE_LABELS } from "@/lib/shop-meta";
import { dtFull, money } from "@/components/admin/format";

type Cell = { sku: string; size: string; onHand: number; reserved: number; unitCost: number; waiting: { id: number; contact: string; at: string }[] };
type Row = { slug: string; name: string; price: number; cells: Cell[] };
type Move = { id: number; at: string; kind: string; d_on_hand: number; d_reserved: number; unit_cost: number | null; note: string | null; by: string | null; order_number: string | null };

export function StockBoard({ rows }: { rows: Row[] }) {
  const [q, setQ] = useState("");
  const [onlyLow, setOnlyLow] = useState(false);
  const [open, setOpen] = useState<{ row: Row; cell: Cell } | null>(null);
  const shown = rows.filter(
    (r) => (!q || r.name.toLowerCase().includes(q.toLowerCase())) && (!onlyLow || r.cells.some((c) => c.onHand - c.reserved <= 1)),
  );
  // Після збереження сторінка перечитується — оновлюємо відкриту клітинку новими числами.
  useEffect(() => {
    if (!open) return;
    const r = rows.find((x) => x.slug === open.row.slug);
    const c = r?.cells.find((x) => x.sku === open.cell.sku);
    if (r && c && (c.onHand !== open.cell.onHand || c.reserved !== open.cell.reserved || c.waiting.length !== open.cell.waiting.length)) setOpen({ row: r, cell: c });
  }, [rows, open]);

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <label className="relative min-w-0 flex-1 sm:max-w-[320px]">
          <span className="sr-only">Пошук моделі</span>
          <Icon name="search" size={18} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-fg-subtle" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Пошук моделі" className="input !pl-10" />
        </label>
        <label className="body-s flex min-h-11 items-center gap-2"><input type="checkbox" checked={onlyLow} onChange={(e) => setOnlyLow(e.target.checked)} className="size-5 accent-[var(--ws-primary)]" /> Тільки ті, що закінчуються</label>
      </div>
      <p className="caption mb-3 text-fg-subtle">Велике число — доступно до продажу. Натисніть на розмір, щоб додати прихід, провести інвентаризацію чи подивитись історію.</p>

      <ul className="space-y-3">
        {shown.map((r) => (
          <li key={r.slug} className="rounded-m border border-line bg-surface p-3 sm:p-4">
            <div className="mb-2 flex items-baseline justify-between gap-3">
              <p className="body-s min-w-0 truncate font-semibold">{r.name}</p>
              <p className="caption shrink-0 text-fg-subtle">{money(r.price)}</p>
            </div>
            <div className="grid grid-cols-5 gap-1.5 sm:gap-2">
              {r.cells.map((c) => {
                const a = c.onHand - c.reserved;
                return (
                  <button key={c.sku} type="button" onClick={() => setOpen({ row: r, cell: c })}
                    className={`flex min-h-16 flex-col items-center justify-center rounded-s border px-1 py-2 transition-colors hover:border-line-strong ${a <= 0 ? "border-line bg-surface-alt text-fg-subtle" : a === 1 ? "border-accent/40 bg-accent-soft" : "border-line bg-bg"}`}
                    aria-label={`${r.name}, розмір ${c.size}: доступно ${a}, на складі ${c.onHand}, у резерві ${c.reserved}`}>
                    <span className="caption font-semibold">{c.size}</span>
                    <span className={`text-[20px] font-semibold leading-6 tabular-nums ${a === 1 ? "text-accent" : ""}`}>{a}</span>
                    {c.reserved > 0 && <span className="text-[10px] leading-3 text-fg-subtle">+{c.reserved} рез.</span>}
                    {c.waiting.length > 0 && <span className="text-[10px] leading-3 text-accent">чекають {c.waiting.length}</span>}
                  </button>
                );
              })}
            </div>
          </li>
        ))}
        {shown.length === 0 && <li className="body-s rounded-m border border-dashed border-line-strong p-8 text-center text-fg-subtle">Нічого не знайдено</li>}
      </ul>

      {open && <StockSheet key={open.cell.sku} row={open.row} cell={open.cell} onClose={() => setOpen(null)} />}
    </>
  );
}

function StockSheet({ row, cell, onClose }: { row: Row; cell: Cell; onClose: () => void }) {
  const ref = useDialog<HTMLDivElement>(true, onClose);
  const router = useRouter();
  const [mode, setMode] = useState<"receive" | "adjust" | "writeoff">("receive");
  const [moves, setMoves] = useState<Move[] | null>(null);
  const [v, setV] = useState(0);
  useEffect(() => {
    fetch(`/api/admin/stock?sku=${encodeURIComponent(cell.sku)}`, { cache: "no-store" }).then((r) => (r.ok ? r.json() : [])).then(setMoves).catch(() => setMoves([]));
  }, [cell.sku, v]);
  const a = cell.onHand - cell.reserved;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-[#1f1b1666] sm:items-center" onClick={onClose}>
      <div ref={ref} role="dialog" aria-modal="true" aria-label={`${row.name}, ${cell.size}`} onClick={(e) => e.stopPropagation()}
        className="max-h-[92dvh] w-full overflow-y-auto rounded-t-[16px] bg-surface p-5 pb-[calc(20px+env(safe-area-inset-bottom))] sm:max-w-[520px] sm:rounded-m">
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-line sm:hidden" />
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="caption text-fg-subtle">{row.name}</p>
            <h2 className="h4">Розмір {cell.size}</h2>
          </div>
          <button onClick={onClose} aria-label="Закрити" className="grid size-11 place-items-center rounded-s hover:bg-surface-alt"><Icon name="close" size={20} /></button>
        </div>
        <dl className="mt-4 grid grid-cols-3 gap-2 text-center">
          {[["Доступно", a], ["На складі", cell.onHand], ["У резерві", cell.reserved]].map(([k, n]) => (
            <div key={k} className="rounded-s bg-surface-alt py-2"><dt className="caption text-fg-subtle">{k}</dt><dd className="h4 tabular-nums">{n}</dd></div>
          ))}
        </dl>
        {cell.unitCost > 0 && <p className="caption mt-2 text-fg-subtle">Собівартість одиниці: {money(cell.unitCost)}</p>}

        {cell.waiting.length > 0 && (
          <section className="mt-4 rounded-s border border-accent/40 bg-accent-soft p-3">
            <h3 className="label-m">Чекають цей розмір: {cell.waiting.length}</h3>
            <p className="caption mt-1 text-fg-muted">Коли додасте прихід, бот сам напише тим, хто входив у кабінет через Telegram. Решті напишіть вручну й позначте.</p>
            <ul className="mt-2 space-y-1">
              {cell.waiting.map((w) => (
                <li key={w.id} className="body-s flex justify-between gap-3"><span className="min-w-0 break-all">{w.contact}</span><span className="caption shrink-0 text-fg-subtle">{dtFull(w.at)}</span></li>
              ))}
            </ul>
            <ActionForm action={waitlistDoneAction} className="mt-3" onOk={() => router.refresh()}>
              <input type="hidden" name="sku" value={cell.sku} />
              <Submit className="btn btn-secondary btn-s">Усіх повідомлено</Submit>
            </ActionForm>
          </section>
        )}

        <div className="mt-5 grid grid-cols-3 gap-1 rounded-s bg-surface-alt p-1" role="tablist">
          {([["receive", "Прихід"], ["adjust", "Інвентаризація"], ["writeoff", "Списання"]] as const).map(([k, l]) => (
            <button key={k} role="tab" aria-selected={mode === k} onClick={() => setMode(k)} className={`body-s h-10 rounded-xs ${mode === k ? "bg-surface font-semibold shadow-sm" : "text-fg-muted"}`}>{l}</button>
          ))}
        </div>

        <ActionForm action={stockAction} key={mode} className="mt-4 space-y-3" resetOnOk onOk={() => { router.refresh(); setV((x) => x + 1); }}>
          <input type="hidden" name="sku" value={cell.sku} />
          <input type="hidden" name="mode" value={mode} />
          {mode === "receive" ? (
            <div className="grid grid-cols-2 gap-3">
              <Field label="Скільки додати, шт."><input name="qty" type="number" min={1} max={1000} defaultValue={1} required inputMode="numeric" className="input" /></Field>
              <Field label="Собівартість 1 шт., ₴" hint="необовʼязково"><input name="unit_cost" inputMode="numeric" className="input" placeholder={cell.unitCost ? String(cell.unitCost) : ""} /></Field>
            </div>
          ) : (
            <Field label={mode === "adjust" ? "Фактично на складі, шт." : "Залишиться після списання, шт."} hint={cell.reserved ? `Не менше ${cell.reserved} — стільки в резерві` : undefined}>
              <input name="on_hand" type="number" min={cell.reserved} defaultValue={mode === "writeoff" ? Math.max(cell.reserved, cell.onHand - 1) : cell.onHand} required inputMode="numeric" className="input" />
            </Field>
          )}
          <Field label={mode === "receive" ? "Коментар" : "Причина"}>
            <input name="note" required={mode !== "receive"} minLength={mode !== "receive" ? 3 : undefined} className="input" placeholder={mode === "receive" ? "партія від вишивальниці" : mode === "adjust" ? "перерахунок полиці" : "брак шва, подарунок…"} />
          </Field>
          <Submit className={`btn w-full ${mode === "writeoff" ? "btn-accent" : "btn-primary"}`}>{mode === "receive" ? "Додати на склад" : mode === "adjust" ? "Зберегти кількість" : "Списати"}</Submit>
        </ActionForm>

        <h3 className="label-m mt-6 text-fg-subtle">Історія</h3>
        {!moves && <p className="caption mt-2 text-fg-subtle">Завантажую…</p>}
        {moves && moves.length === 0 && <p className="caption mt-2 text-fg-subtle">Рухів ще не було.</p>}
        <ul className="mt-2 divide-y divide-line">
          {moves?.map((m) => (
            <li key={m.id} className="flex items-start justify-between gap-3 py-2">
              <span className="min-w-0">
                <span className="body-s block">{MOVE_LABELS[m.kind] ?? m.kind}{m.order_number ? ` · ${m.order_number}` : ""}</span>
                <span className="caption block text-fg-subtle">{dtFull(m.at)}{m.note ? ` · ${m.note}` : ""}</span>
              </span>
              <span className="body-s shrink-0 text-right tabular-nums">
                {m.d_on_hand !== 0 && <span className={m.d_on_hand > 0 ? "text-success" : ""}>{m.d_on_hand > 0 ? "+" : ""}{m.d_on_hand}</span>}
                {m.d_reserved !== 0 && <span className="caption block text-fg-subtle">резерв {m.d_reserved > 0 ? "+" : ""}{m.d_reserved}</span>}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
