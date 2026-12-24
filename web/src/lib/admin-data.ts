import "server-only";
import { getDb } from "./db";

export function pollData() {
  const d = getDb();
  const unread = (d.prepare("SELECT count(*) AS n FROM notifications WHERE read_at IS NULL").get() as { n: number }).n;
  const newOrders = (d.prepare("SELECT count(*) AS n FROM orders WHERE status = 'new'").get() as { n: number }).n;
  const newCustom = (d.prepare("SELECT count(*) AS n FROM custom_requests WHERE status = 'new'").get() as { n: number }).n;
  const latest = (d.prepare("SELECT id, title, body, link FROM notifications ORDER BY id DESC LIMIT 1").get() as { id: number; title: string; body: string; link: string | null } | undefined) ?? null;
  // node:sqlite віддає обʼєкти без прототипу — у клієнтський компонент їх треба передавати звичайними
  return { unread, newOrders, newCustom, latest: latest ? { ...latest } : null };
}
