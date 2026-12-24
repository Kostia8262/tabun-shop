import { availability } from "@/lib/shop";

// Живі залишки для вітрини: { "kvitkovyi-kin-M": 2, ... } (доступно = на складі − у резерві).
export const dynamic = "force-dynamic";

export function GET() {
  return Response.json(availability(), { headers: { "cache-control": "no-store" } });
}
