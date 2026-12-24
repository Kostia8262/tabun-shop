import { randomUUID } from "node:crypto";
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { adminApiGuard } from "@/lib/auth";
import { addHeroSlide, HERO_BIG, HERO_DIR, HERO_MAX_BYTES, HERO_SMALL, mobileName } from "@/lib/hero";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

// Завантаження фото для слайдера головної: одне фото за запит (multipart, поле "file").
// Не server action — у них ліміт тіла 64 КБ. Тип визначаємо за байтами, а не за іменем чи заголовком:
// JPEG / PNG / WebP, решта (SVG, HEIC, GIF…) — відмова. Зберігаємо перекодоване в WebP, без EXIF, під випадковим іменем.
const LIMIT = HERO_MAX_BYTES + 64 * 1024; // запас на обгортку multipart
const err = (status: number, error: string) => Response.json({ error }, { status, headers: { "cache-control": "no-store" } });

function kind(b: Uint8Array) {
  if (b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "jpeg";
  if (b.length > 8 && [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a].every((x, k) => b[k] === x)) return "png";
  if (b.length > 12 && String.fromCharCode(...b.slice(0, 4)) === "RIFF" && String.fromCharCode(...b.slice(8, 12)) === "WEBP") return "webp";
  return null;
}

// Тіло читаємо самі з обрізанням на ліміті: Content-Length може не бути або він може брехати.
async function readLimited(req: Request) {
  const len = Number(req.headers.get("content-length") || 0);
  if (len > LIMIT) return null;
  const reader = req.body?.getReader();
  if (!reader) return new Uint8Array();
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.length;
    if (total > LIMIT) {
      await reader.cancel().catch(() => {});
      return null;
    }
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
  if (!body) return err(413, "Файл більший за 10 МБ");
  let file: FormDataEntryValue | null;
  try {
    file = (await new Response(body, { headers: { "content-type": ct } }).formData()).get("file");
  } catch {
    return err(400, "Не вдалося прочитати файл");
  }
  if (!file || typeof file === "string") return err(400, "Файл не надіслано");
  if (file.size > HERO_MAX_BYTES) return err(413, "Файл більший за 10 МБ");
  const buf = Buffer.from(await file.arrayBuffer());
  if (!kind(buf)) return err(415, "Підходять лише фото JPEG, PNG або WebP");

  const name = `${randomUUID()}.webp`;
  try {
    const src = () => sharp(buf, { limitInputPixels: 60_000_000, failOn: "error" }).rotate();
    const big = await src().resize({ width: HERO_BIG, height: HERO_BIG, fit: "inside", withoutEnlargement: true }).webp({ quality: 82 }).toBuffer({ resolveWithObject: true });
    if (big.info.width < 400 || big.info.height < 300) return err(422, "Фото замале: потрібно хоча б 400×300 px");
    const small = await src().resize({ width: HERO_SMALL, height: HERO_SMALL, fit: "inside", withoutEnlargement: true }).webp({ quality: 78 }).toBuffer();
    mkdirSync(HERO_DIR, { recursive: true, mode: 0o700 });
    writeFileSync(path.join(HERO_DIR, name), big.data, { flag: "wx" });
    writeFileSync(path.join(HERO_DIR, mobileName(name)), small, { flag: "wx" });
    const id = addHeroSlide(name, big.info.width, big.info.height);
    return Response.json({ id, file: name, w: big.info.width, h: big.info.height }, { status: 201, headers: { "cache-control": "no-store" } });
  } catch (e) {
    console.error("hero upload", e);
    return err(422, "Не вдалося обробити фото — можливо, файл пошкоджений");
  }
}
