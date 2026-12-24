import { adminApiGuard } from "@/lib/auth";
import { pollData } from "@/lib/admin-data";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const deny = await adminApiGuard(req);
  if (deny) return deny;
  return Response.json(pollData(), { headers: { "cache-control": "no-store" } });
}
