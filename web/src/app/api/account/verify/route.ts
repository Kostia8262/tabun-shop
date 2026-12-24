import { verifyCode } from "@/lib/customer";
import { clientIp, json, rateLimited, readBody } from "@/lib/server";
import { accMsg, handle } from "../_guard";

export async function POST(req: Request) {
  return handle(req, async () => {
    if (rateLimited(`acc-verify:${clientIp(req)}`, 10)) return json({ error: accMsg(req, "Забагато спроб, зачекайте хвилину") }, 429);
    const b = await readBody(req, 2000);
    await verifyCode(b?.rid, b?.code);
    return json({ ok: true });
  });
}
