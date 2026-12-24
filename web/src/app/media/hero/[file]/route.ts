import { readFile } from "node:fs/promises";
import path from "node:path";
import { getDb } from "@/lib/db";
import { HERO_DIR, HERO_FILE_RE } from "@/lib/hero";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

// Фото слайдера головної з DATA_DIR/hero. Лише імена, які видала сама адмінка (<uuid>[-m].webp),
// і лише слайдів, які не видалені. Імʼя файлу щоразу нове, тому кеш — назавжди.
export async function GET(_: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  if (!HERO_FILE_RE.test(file)) return new Response("Not found", { status: 404 });
  const base = file.replace(/-m\.webp$/, ".webp");
  const ok = getDb().prepare("SELECT 1 FROM hero_slides WHERE file = ? AND deleted = 0").get(base);
  if (!ok) return new Response("Not found", { status: 404 });
  let data: Buffer;
  try {
    data = await readFile(path.join(HERO_DIR, file));
  } catch {
    return new Response("Not found", { status: 404 });
  }
  return new Response(new Uint8Array(data), {
    headers: {
      "content-type": "image/webp",
      "content-length": String(data.length),
      "cache-control": "public, max-age=31536000, immutable",
      "x-content-type-options": "nosniff",
    },
  });
}
