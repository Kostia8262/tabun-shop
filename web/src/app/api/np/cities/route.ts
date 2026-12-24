import { searchCities } from "@/lib/np";
import { clientIp, json, rateLimited } from "@/lib/server";

export const dynamic = "force-dynamic";

// Пошук міста для оформлення замовлення. Довідник НП, без ключа; кеш у lib/np.
export async function GET(req: Request) {
  if (rateLimited("npc:" + clientIp(req), 60)) return json({ error: "Забагато запитів" }, 429);
  const q = new URL(req.url).searchParams.get("q") || "";
  try {
    return json({ items: await searchCities(q) });
  } catch {
    return json({ items: [], error: "Довідник Нової пошти недоступний — впишіть місто вручну" }, 502);
  }
}
