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
  const text = await req.text();
  if (text.length > 64 * 1024) return err(413, "Варіант завеликий");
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
