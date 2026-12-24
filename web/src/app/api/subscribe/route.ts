import { appendRecord, clientIp, rateLimited, readLimited, str } from "@/lib/server";

export async function POST(req: Request) {
  const ip = clientIp(req);
  const back = () => new Response(null, { status: 303, headers: { location: "/subscribed" } }); // відносна адреса: за проксі req.url має внутрішній хост
  if (rateLimited(`sub:${ip}`, 3)) return back();
  if (Number(req.headers.get("content-length") || 0) > 2000) return back();
  const text = await readLimited(req, 2000); // форма з одним полем — більше 2 КБ не буває
  const email = str(text ? new URLSearchParams(text).get("email") : "", 120);
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) await appendRecord("subscribers", { email, created_at: new Date().toISOString(), ip });
  return back();
}
