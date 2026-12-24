import { currentCustomer, saveSync } from "@/lib/customer";
import { json, readBody } from "@/lib/server";
import { handle } from "../_guard";

export async function PUT(req: Request) {
  return handle(req, async () => {
    const c = await currentCustomer();
    if (!c) return json({ error: "Потрібен вхід" }, 401);
    const b = await readBody(req, 20_000);
    saveSync(c.id, b?.cart, b?.favorites);
    return json({ ok: true });
  });
}
