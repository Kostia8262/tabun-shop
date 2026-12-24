import { startLogin } from "@/lib/customer";
import { clientIp, json, rateLimited, readBody } from "@/lib/server";
import { handle } from "../_guard";

export async function POST(req: Request) {
  return handle(req, async () => {
    const ip = clientIp(req);
    if (rateLimited(`acc-login:${ip}`, 5)) return json({ error: "Забагато спроб, зачекайте хвилину" }, 429);
    const b = await readBody(req, 2000);
    return json(await startLogin(b?.phone, ip));
  });
}
