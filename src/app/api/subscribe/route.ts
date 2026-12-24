import { appendRecord, clientIp, rateLimited, str } from "@/lib/server";

export async function POST(req: Request) {
  const ip = clientIp(req);
  const back = () => new Response(null, { status: 303, headers: { location: "/subscribed" } }); // відносна адреса: за проксі req.url має внутрішній хост
  if (rateLimited(`sub:${ip}`, 3)) return back();
  const fd = await req.formData().catch(() => null);
  const email = str(fd?.get("email"), 120);
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) await appendRecord("subscribers", { email, created_at: new Date().toISOString(), ip });
  return back();
}
