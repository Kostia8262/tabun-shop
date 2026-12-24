import { readFile } from "node:fs/promises";
import path from "node:path";
import { isAdmin } from "@/lib/auth";
import { designerDir, FILE_RE } from "@/lib/designer/store";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

// Картинки конструктора — лише для адміна (це чернетки дизайнів, не вітрина). Імена видає сам конструктор: <uuid>.webp.
export async function GET(_: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  if (!FILE_RE.test(file) || !(await isAdmin())) return new Response("Not found", { status: 404 });
  let data: Buffer;
  try {
    data = await readFile(path.join(designerDir(), file));
  } catch {
    return new Response("Not found", { status: 404 });
  }
  return new Response(new Uint8Array(data), {
    headers: {
      "content-type": "image/webp",
      "content-length": String(data.length),
      "cache-control": "private, max-age=31536000, immutable",
      "x-content-type-options": "nosniff",
    },
  });
}
