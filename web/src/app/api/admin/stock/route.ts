import { adminApiGuard } from "@/lib/auth";
import { stockHistory } from "@/lib/shop";

export const dynamic = "force-dynamic";

// Історія рухів одного розміру для шторки складу.
export async function GET(req: Request) {
  const deny = await adminApiGuard(req);
  if (deny) return deny;
  const sku = (new URL(req.url).searchParams.get("sku") || "").slice(0, 80);
  return Response.json(stockHistory(sku), { headers: { "cache-control": "no-store" } });
}
