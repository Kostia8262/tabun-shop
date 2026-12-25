import { clientIp, json, rateLimited, readBody, str } from "@/lib/server";
import { sameOrigin } from "@/lib/auth";
import { currentCustomer } from "@/lib/customer";
import { addToWaitlist, WaitlistError } from "@/lib/waitlist";

// «Повідомити про надходження»: { slug, size, contact, lang } → запис у чергу розміру.
export async function POST(req: Request) {
  if (!(await sameOrigin(req))) return json({ error: "Чужий запит" }, 403);
  const ip = clientIp(req);
  if (rateLimited(`wait:${ip}`, 5)) return json({ error: "Забагато спроб, спробуйте за хвилину" }, 429);
  const b = await readBody(req, 1000);
  if (!b) return json({ error: "Невірний запит" }, 400);
  const lang = b.lang === "en" ? "en" : "uk";
  try {
    const me = await currentCustomer();
    const r = addToWaitlist(str(b.slug, 80), str(b.size, 5), b.contact, lang, ip, me?.id ?? null);
    return json({ ok: true, kind: r.kind });
  } catch (e) {
    if (e instanceof WaitlistError) return json({ error: e.message }, e.status);
    return json({ error: lang === "en" ? "Something went wrong" : "Не вдалося зберегти" }, 500);
  }
}
