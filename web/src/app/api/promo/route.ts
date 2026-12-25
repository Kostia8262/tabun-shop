import { clientIp, json, promoPercent, rateLimited, readBody, str } from "@/lib/server";
import { checkGift, GiftError, looksLikeGift } from "@/lib/gift";
import { GIFTS_ON } from "@/lib/gift-meta";

// Одне поле в оформленні — «Промокод або сертифікат». Ліміт спроб спільний, щоб коди не перебирали.
export async function POST(req: Request) {
  if (rateLimited(`promo:${clientIp(req)}`, 10)) return json({ error: "Забагато спроб", reason: "tooMany" }, 429);
  const b = await readBody(req, 500);
  const code = str(b?.code, 30).toUpperCase();
  const percent = promoPercent(code);
  if (percent) return json({ kind: "promo", code, percent });
  if (!GIFTS_ON) return json({ error: "Промокод не діє" }); // сертифікати вимкнено — звичайне «не діє»
  if (looksLikeGift(code)) {
    try {
      return json({ kind: "gift", ...checkGift(code) });
    } catch (e) {
      if (e instanceof GiftError) return json({ error: e.message, reason: e.reason });
      throw e;
    }
  }
  return json({ error: "Промокод не діє", reason: "notFound" });
}
