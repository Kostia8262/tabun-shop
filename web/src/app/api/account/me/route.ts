import { currentCustomer } from "@/lib/customer";
import { json } from "@/lib/server";
import { handle } from "../_guard";

export const dynamic = "force-dynamic";

// Для вітрини: хто увійшов, його кошик і обране (синхронізація між пристроями) і дані для оформлення.
export async function GET(req: Request) {
  return handle(req, async () => {
    const c = await currentCustomer();
    if (!c) return json({ customer: null });
    return json({
      customer: { phone: c.phone, name: c.name, email: c.email, city: c.city, branch: c.branch, npCityRef: c.np_city_ref, npWhRef: c.np_wh_ref },
      cart: JSON.parse(c.cart || "[]"),
      favorites: JSON.parse(c.favorites || "[]"),
    });
  });
}
