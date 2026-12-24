import { currentCustomer, saveProfile } from "@/lib/customer";
import { json, readBody, str } from "@/lib/server";
import { accMsg, handle } from "../_guard";

const uuid = (v: unknown) => (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(v ?? "")) ? String(v) : null);

export async function PUT(req: Request) {
  return handle(req, async () => {
    const c = await currentCustomer();
    if (!c) return json({ error: accMsg(req, "Потрібен вхід") }, 401);
    const b = await readBody(req, 4000);
    if (!b) return json({ error: accMsg(req, "Неправильний запит") }, 400);
    const email = str(b.email, 120);
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json({ error: accMsg(req, "Перевірте e-mail") }, 422);
    saveProfile(c.id, { name: str(b.name, 80), email, city: str(b.city, 80), branch: str(b.branch, 160), npCityRef: uuid(b.npCityRef), npWhRef: uuid(b.npWhRef) });
    return json({ ok: true });
  });
}
