import { searchWarehouses } from "@/lib/np";
import { clientIp, json, rateLimited } from "@/lib/server";

export const dynamic = "force-dynamic";

// Відділення й поштомати міста: ?city=<CityRef>&q=<номер або вулиця>.
export async function GET(req: Request) {
  if (rateLimited("npw:" + clientIp(req), 60)) return json({ error: "Забагато запитів" }, 429);
  const u = new URL(req.url).searchParams;
  try {
    return json({ items: await searchWarehouses(u.get("city") || "", u.get("q") || "") });
  } catch {
    return json({ items: [], error: "Довідник Нової пошти недоступний — впишіть відділення вручну" }, 502);
  }
}
