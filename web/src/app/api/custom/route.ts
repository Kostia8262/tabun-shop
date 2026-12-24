import { cleanAttribution, clientIp, json, rateLimited, readBody, safeUrl, str } from "@/lib/server";
import { createCustomRequest } from "@/lib/shop";
import { broadcast } from "@/lib/notify";

export async function POST(req: Request) {
  const ip = clientIp(req);
  if (rateLimited(`custom:${ip}`, 3)) return json({ error: "Забагато спроб, зачекайте хвилину" }, 429);
  const b = await readBody(req);
  if (!b) return json({ error: "Неправильний запит" }, 400);
  if (str(b.website)) return json({ ok: true, number: "C-0" });
  const name = str(b.name, 80), phone = str(b.phone, 20), idea = str(b.idea, 2000);
  if (name.length < 2 || phone.replace(/\D/g, "").length < 10 || idea.length < 10) return json({ error: "Заповніть імʼя, телефон і опис ідеї" }, 422);
  const r = createCustomRequest({
    eventId: str(b.eventId, 64), name, phone, contact: str(b.contact, 20), size: str(b.size, 4), base: str(b.base, 40), motif: str(b.motif, 60),
    idea, photoLink: safeUrl(b.photoLink), ref: str(b.ref, 60), attribution: cleanAttribution(b.attribution), ip,
  });
  if (!r.duplicate)
    void broadcast({ kind: "custom", title: `🧵 Вишивка на замовлення ${r.number}`, body: `${name}, ${phone}\n${idea.slice(0, 300)}`, link: `/admin/custom` }).catch(() => {});
  return json({ ok: true, number: r.number });
}
