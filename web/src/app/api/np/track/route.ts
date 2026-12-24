import { timingSafeEqual } from "node:crypto";
import { npEnabled, trackAll } from "@/lib/np";
import { json } from "@/lib/server";

export const dynamic = "force-dynamic";

// Щогодинне відстеження ТТН: викликає cron сервера з заголовком x-cron-key = NP_CRON_KEY із .env.
export async function POST(req: Request) {
  const want = process.env.NP_CRON_KEY || "";
  const got = req.headers.get("x-cron-key") || "";
  if (!want || Buffer.byteLength(got) !== Buffer.byteLength(want) || !timingSafeEqual(Buffer.from(got), Buffer.from(want))) return json({ error: "Заборонено" }, 403);
  if (!npEnabled()) return json({ skipped: "no key" });
  try {
    return json(await trackAll());
  } catch (e) {
    return json({ error: (e as Error).message }, 502);
  }
}
