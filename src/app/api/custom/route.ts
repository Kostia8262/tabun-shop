import { appendRecord, cleanAttribution, clientIp, json, newNumber, notify, rateLimited, readBody, str } from "@/lib/server";

export async function POST(req: Request) {
  const ip = clientIp(req);
  if (rateLimited(`custom:${ip}`, 3)) return json({ error: "Забагато спроб, зачекайте хвилину" }, 429);
  const b = await readBody(req);
  if (!b) return json({ error: "Неправильний запит" }, 400);
  if (str(b.website)) return json({ ok: true, number: "C-0" });
  const name = str(b.name, 80), phone = str(b.phone, 20), idea = str(b.idea, 2000);
  if (name.length < 2 || phone.replace(/\D/g, "").length < 10 || idea.length < 10) return json({ error: "Заповніть імʼя, телефон і опис ідеї" }, 422);
  const number = newNumber("C");
  await appendRecord("custom-orders", {
    number,
    created_at: new Date().toISOString(),
    status: "new",
    name,
    phone,
    contact: str(b.contact, 20),
    size: str(b.size, 4),
    base: str(b.base, 40),
    motif: str(b.motif, 60),
    idea,
    photo_link: str(b.photoLink, 400),
    ref: str(b.ref, 60),
    attribution: cleanAttribution(b.attribution),
    event_id: str(b.eventId, 64),
    ip,
  });
  await notify(`🧵 TABUN вишивка на замовлення ${number}\n${name}, ${phone}\n${idea.slice(0, 300)}`);
  return json({ ok: true, number });
}
