import { mkdirSync } from "node:fs";
import path from "node:path";
import { DATA_DIR, getDb } from "@/lib/db";
import { sanitize, type DesignConfig } from "./schema";

// Варіанти конструктора: своя таблиця в shop.db і своя папка з картинками. Нічого не видаляємо — лише позначка deleted.
// Від магазину беремо тільки getDb() / DATA_DIR; при винесенні модуля підставити своє підключення до SQLite.
export const DESIGNER_DIR = path.join(DATA_DIR, "designer");
export const FILE_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.webp$/;

let ready = false;
function db() {
  const d = getDb();
  if (!ready) {
    d.exec(`CREATE TABLE IF NOT EXISTS jacket_designs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      config TEXT NOT NULL,
      preview TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      deleted INTEGER NOT NULL DEFAULT 0
    )`);
    mkdirSync(DESIGNER_DIR, { recursive: true, mode: 0o700 });
    ready = true;
  }
  return d;
}

export type DesignRow = { id: number; name: string; preview: string | null; updatedAt: string };
export type Design = DesignRow & { config: DesignConfig };

const iso = () => new Date().toISOString();

export function listDesigns(): DesignRow[] {
  const rows = db().prepare("SELECT id, name, preview, updated_at FROM jacket_designs WHERE deleted = 0 ORDER BY updated_at DESC LIMIT 200").all() as { id: number; name: string; preview: string | null; updated_at: string }[];
  return rows.map((r) => ({ id: r.id, name: r.name, preview: r.preview, updatedAt: r.updated_at }));
}

export function getDesign(id: number): Design | null {
  const r = db().prepare("SELECT id, name, preview, config, updated_at FROM jacket_designs WHERE id = ? AND deleted = 0").get(id) as
    | { id: number; name: string; preview: string | null; config: string; updated_at: string }
    | undefined;
  if (!r) return null;
  let cfg: unknown = null;
  try { cfg = JSON.parse(r.config); } catch {}
  return { id: r.id, name: r.name, preview: r.preview, updatedAt: r.updated_at, config: sanitize(cfg) };
}

export function saveDesign(id: number | null, name: string, config: unknown, preview: string | null): number {
  const clean = JSON.stringify(sanitize(config));
  const t = iso();
  const d = db();
  if (id) {
    const res = d.prepare("UPDATE jacket_designs SET name = ?, config = ?, preview = COALESCE(?, preview), updated_at = ? WHERE id = ? AND deleted = 0").run(name, clean, preview, t, id);
    if (res.changes) return id;
  }
  const res = d.prepare("INSERT INTO jacket_designs (name, config, preview, created_at, updated_at) VALUES (?, ?, ?, ?, ?)").run(name, clean, preview, t, t);
  return Number(res.lastInsertRowid);
}

export function hideDesign(id: number) {
  db().prepare("UPDATE jacket_designs SET deleted = 1, updated_at = ? WHERE id = ?").run(iso(), id);
}

export const designerDir = () => (db(), DESIGNER_DIR);
