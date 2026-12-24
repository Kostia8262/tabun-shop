import { randomUUID } from "node:crypto";
import { writeFileSync } from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { adminApiGuard } from "@/lib/auth";
import { designerDir } from "@/lib/designer/store";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

// Картинки конструктора: стрічка, вставки, вишивка, мініатюра варіанта. Один файл за запит (multipart, поле "file").
// Тип — за байтами (JPEG / PNG / WebP), зберігаємо перекодоване у WebP без EXIF, зі збереженням прозорості.
const MAX = 8 * 1024 * 1024;
const LIMIT = MAX + 64 * 1024;
sharp.concurrency(1);
// Розбір важких картинок — по одній за раз, щоб пачка завантажень не забрала процесор у магазину.
let queue: Promise<unknown> = Promise.resolve();
const serial = <T,>(fn: () => Promise<T>) => { const p = queue.then(fn, fn); queue = p.catch(() => {}); return p; };
const err = (status: number, error: string) => Response.json({ error }, { status, headers: { "cache-control": "no-store" } });

function kind(b: Uint8Array) {
  if (b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "jpeg";
  if (b.length > 8 && [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a].every((x, k) => b[k] === x)) return "png";
  if (b.length > 12 && String.fromCharCode(...b.slice(0, 4)) === "RIFF" && String.fromCharCode(...b.slice(8, 12)) === "WEBP") return "webp";
  return null;
}

async function readLimited(req: Request) {
  if (Number(req.headers.get("content-length") || 0) > LIMIT) return null;
  const reader = req.body?.getReader();
  if (!reader) return new Uint8Array();
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.length;
    if (total > LIMIT) { await reader.cancel().catch(() => {}); return null; }
    chunks.push(value);
  }
  return Buffer.concat(chunks);
}

export async function POST(req: Request) {
  const deny = await adminApiGuard(req);
  if (deny) return deny;
  const ct = req.headers.get("content-type") || "";
  if (!ct.startsWith("multipart/form-data")) return err(415, "Очікується файл");
  const body = await readLimited(req);
  if (!body) return err(413, "Файл більший за 8 МБ");
  let file: FormDataEntryValue | null;
  try {
    file = (await new Response(body, { headers: { "content-type": ct } }).formData()).get("file");
  } catch {
    return err(400, "Не вдалося прочитати файл");
  }
  if (!file || typeof file === "string") return err(400, "Файл не надіслано");
  const buf = Buffer.from(await file.arrayBuffer());
  if (!kind(buf)) return err(415, "Підходять лише JPEG, PNG або WebP");
  const preview = new URL(req.url).searchParams.get("kind") === "preview";
  const side = preview ? 480 : 2048;
  const name = `${randomUUID()}.webp`;
  try {
    const out = await serial(() => sharp(buf, { limitInputPixels: 25_000_000, failOn: "error" }).rotate()
      .resize({ width: side, height: side, fit: "inside", withoutEnlargement: true })
      .webp({ quality: preview ? 76 : 88, alphaQuality: 90 })
      .toBuffer({ resolveWithObject: true }));
    writeFileSync(path.join(designerDir(), name), out.data, { flag: "wx" });
    return Response.json({ url: `/media/designer/${name}`, w: out.info.width, h: out.info.height }, { status: 201, headers: { "cache-control": "no-store" } });
  } catch (e) {
    console.error("designer upload", e);
    return err(422, "Не вдалося обробити картинку — можливо, файл пошкоджений");
  }
}
