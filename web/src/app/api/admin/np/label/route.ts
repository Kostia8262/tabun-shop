import { adminApiGuard } from "@/lib/auth";
import { labelPdf, NpError } from "@/lib/np";
import { getOrder } from "@/lib/shop";

export const dynamic = "force-dynamic";

// Наклейка ТТН у PDF. Сервер бере її з кабінету НП своїм ключем — ключ у браузер не йде.
export async function GET(req: Request) {
  const deny = await adminApiGuard(req);
  if (deny) return deny;
  const number = new URL(req.url).searchParams.get("number") || "";
  const o = getOrder(number)?.order;
  if (!o?.ttn) return Response.json({ error: "У замовлення немає ТТН" }, { status: 404 });
  try {
    const pdf = await labelPdf(o.ttn);
    return new Response(pdf, {
      headers: { "content-type": "application/pdf", "content-disposition": `inline; filename="ttn-${o.ttn.replace(/\D/g, "")}.pdf"`, "cache-control": "no-store" },
    });
  } catch (e) {
    return Response.json({ error: e instanceof NpError ? e.message : "Помилка наклейки" }, { status: 502 });
  }
}
