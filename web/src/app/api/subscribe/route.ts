import { forwardSignup } from "@/lib/mailpanel";
import { appendRecord, cleanAttribution, clientIp, rateLimited, readLimited, str } from "@/lib/server";
import { sameOrigin } from "@/lib/auth";
import { lhref, langFromPath, type Lang } from "@/lib/i18n";

// Підписка з форми в підвалі: пересилаємо на SMM-панель (проєкт tabun), а копію — у локальний журнал на випадок збою панелі.
export async function POST(req: Request) {
  const ip = clientIp(req);
  let lang: Lang = "uk";
  try { lang = langFromPath(new URL(req.headers.get("referer") || "").pathname); } catch {} // для ранніх відмов, до розбору форми
  const back = (q = "") => new Response(null, { status: 303, headers: { location: lhref(lang, `/subscribed${q}`) } }); // відносна адреса: за проксі req.url має внутрішній хост
  if (!(await sameOrigin(req))) return back(); // форма з чужого сайту — нічого не записуємо
  if (rateLimited(`sub:${ip}`, 3)) return back("?s=too_many");
  if (Number(req.headers.get("content-length") || 0) > 4000) return back();
  const text = await readLimited(req, 4000); // форма з кількома полями — більше 4 КБ не буває
  const f = new URLSearchParams(text || "");
  lang = f.get("lang") === "en" ? "en" : "uk";
  const email = str(f.get("email"), 120);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return back("?s=invalid_email");
  const ref = req.headers.get("referer") || "";
  let page = "/";
  try { page = new URL(ref).pathname.slice(0, 200); } catch {}
  if (!f.get("lang")) lang = langFromPath(page);
  let attr: Record<string, string> = {};
  try { attr = cleanAttribution(JSON.parse(f.get("attr") || "{}")); } catch {}
  const r = await forwardSignup({ email, ip, page, honeypot: str(f.get("website"), 100), utm: attr, referrer: attr.referrer || "", landing: attr.landing || page, lang });
  await appendRecord("subscribers", { email, created_at: new Date().toISOString(), ip, page, attribution: attr, panel: r.code });
  if (r.ok) return back();
  if (r.code === "typo" && r.suggestion) return back(`?s=typo&m=${encodeURIComponent(r.suggestion)}`);
  return back(`?s=${encodeURIComponent(r.code)}`);
}
