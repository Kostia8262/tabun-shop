import { STATUS_COLOR, statusLabel, statusTone } from "@/lib/shop-meta";
import { toneClass } from "./format";

export function StatusBadge({ status }: { status: string }) {
  const c = STATUS_COLOR[status];
  if (!c) return <span className={`caption inline-block whitespace-nowrap rounded-xs px-1.5 py-0.5 ${toneClass(statusTone(status))}`}>{statusLabel(status)}</span>;
  return <span className="caption inline-block whitespace-nowrap rounded-xs px-1.5 py-0.5 font-medium" style={{ background: `${c}1f`, color: c }}>{statusLabel(status)}</span>;
}

export function PageTitle({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3 lg:mb-8">
      <h1 className="h3 hidden lg:block">{title}</h1>
      {children}
    </div>
  );
}

export function Kpi({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="rounded-m border border-line bg-surface p-4">
      <p className="caption text-fg-subtle">{label}</p>
      <p className="h4 mt-1 tabular-nums">{value}</p>
      {hint && <p className="caption mt-1 text-fg-subtle">{hint}</p>}
    </div>
  );
}

export function Card({ title, action, children }: { title: string; action?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="rounded-m border border-line bg-surface p-4 sm:p-5">
      <div className="mb-3 flex items-center justify-between gap-3"><h2 className="h5">{title}</h2>{action}</div>
      {children}
    </section>
  );
}

export function Table({ head, rows, empty }: { head: string[]; rows: string[][]; empty: string }) {
  if (!rows.length) return <p className="body-s py-4 text-fg-subtle">{empty}</p>;
  return (
    <table className="body-s w-full">
      <thead><tr className="caption text-left text-fg-subtle">{head.map((h, i) => <th key={h} className={`pb-2 font-medium ${i ? "text-right" : ""}`}>{h}</th>)}</tr></thead>
      <tbody>{rows.map((r) => <tr key={r[0]} className="border-t border-line">{r.map((c, i) => <td key={i} className={`py-2 ${i ? "text-right tabular-nums" : ""}`}>{c}</td>)}</tr>)}</tbody>
    </table>
  );
}
