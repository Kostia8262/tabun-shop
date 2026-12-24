import { timingSafeEqual } from "node:crypto";
import { handleUpdate } from "@/lib/customer";
import { json, readBody } from "@/lib/server";

export const dynamic = "force-dynamic";

// Вебхук Telegram-бота: Telegram підписує запит заголовком із секретом, який ми задали в setWebhook.
export async function POST(req: Request) {
  const want = process.env.TG_WEBHOOK_SECRET || "";
  const got = req.headers.get("x-telegram-bot-api-secret-token") || "";
  if (!want || Buffer.byteLength(got) !== Buffer.byteLength(want) || !timingSafeEqual(Buffer.from(got), Buffer.from(want))) return json({ error: "Заборонено" }, 403);
  const u = await readBody(req, 64_000);
  if (u) await handleUpdate(u).catch((e) => console.error("tg webhook:", e));
  return json({ ok: true });
}
