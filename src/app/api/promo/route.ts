import { clientIp, json, promoPercent, rateLimited, readBody, str } from "@/lib/server";

export async function POST(req: Request) {
  if (rateLimited(`promo:${clientIp(req)}`, 10)) return json({ error: "Забагато спроб" }, 429);
  const b = await readBody(req, 500);
  const code = str(b?.code, 30).toUpperCase();
  const percent = promoPercent(code);
  return json(percent ? { code, percent } : { error: "Промокод не діє" });
}
