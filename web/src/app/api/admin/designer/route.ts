import { adminApiGuard } from "@/lib/auth";
import { MEDIA_RE } from "@/lib/designer/schema";
import { getDesign, hideDesign, listDesigns, saveDesign } from "@/lib/designer/store";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

// Варіанти конструктора курток. GET — список або один (?id=), POST — зберегти, DELETE ?id= — сховати (не видаляємо).
const NO_STORE = { "cache-control": "no-store" };
const err = (status: number, error: string) => Response.json({ error }, { status, headers: NO_STORE });
const idOf = (v: unknown) => {
  const n = Number(v);
  return Number.isInteger(n) && n > 0 ? n : null;
};

// Тіло читаємо самі з обрізанням на ліміті в байтах: Content-Length може не бути або брехати.
async function readLimited(req: Request, limit: number) {
  if (Number(req.headers.get("content-length") || 0) > limit) return null;
  const reader = req.body?.getReader();
  if (!reader) return "";
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.length;
    if (total > limit) { await reader.cancel().catch(() => {}); return null; }
    chunks.push(value);
  }
  return Buffer.concat(chunks).toString("utf8");
}

export async function GET(req: Request) {
  const deny = await adminApiGuard(req);
  if (deny) return deny;
  const id = idOf(new URL(req.url).searchParams.get("id"));
  if (id) {
    const d = getDesign(id);
    return d ? Response.json(d, { headers: NO_STORE }) : err(404, "Варіант не знайдено");
  }
  return Response.json({ items: listDesigns() }, { headers: NO_STORE });
}

export async function POST(req: Request) {
  const deny = await adminApiGuard(req);
  if (deny) return deny;
  const text = await readLimited(req, 64 * 1024);
  if (text === null) return err(413, "Варіант завеликий");
  let body: Record<string, unknown>;
  try { body = JSON.parse(text); } catch { return err(400, "Неправильний запит"); }
  const name = String(body.name ?? "").replace(/[\u0000-\u001f\u007f]/g, " ").trim().slice(0, 80);
  if (!name) return err(422, "Дайте варіанту назву");
  const preview = typeof body.preview === "string" && MEDIA_RE.test(body.preview) ? body.preview : null;
  const id = saveDesign(idOf(body.id), name, body.config, preview);
  return Response.json({ id, items: listDesigns() }, { headers: NO_STORE });
}

export async function DELETE(req: Request) {
  const deny = await adminApiGuard(req);
  if (deny) return deny;
  const id = idOf(new URL(req.url).searchParams.get("id"));
  if (!id) return err(400, "Неправильний запит");
  hideDesign(id);
  return Response.json({ items: listDesigns() }, { headers: NO_STORE });
}
