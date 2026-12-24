import { logoutCustomer } from "@/lib/customer";
import { json } from "@/lib/server";
import { handle } from "../_guard";

export async function POST(req: Request) {
  return handle(req, async () => {
    await logoutCustomer();
    return json({ ok: true });
  });
}
