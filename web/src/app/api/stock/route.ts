import { availability } from "@/lib/shop";
import { badgeSettings, liveMeta } from "@/lib/productMeta";

// Живі дані для вітрини:
// stock — залишки { "kvitkovyi-kin-M": 2, ... } (доступно = на складі − у резерві);
// meta — ціна, стара ціна, новинка, хіт, своя мітка по моделях (адмінка «Товари»);
// flags — загальні перемикачі міток. До 24.12.2026 відповідь була плоскою картою залишків — store.tsx розуміє обидва формати.
export const dynamic = "force-dynamic";

export function GET() {
  return Response.json({ stock: availability(), meta: liveMeta(), flags: { last: badgeSettings().last } }, { headers: { "cache-control": "no-store" } });
}
