// Повернення людини з WayForPay: він шле POST із даними оплати (у Академії до 03.12.2026 тут був 404).
// Відповідаємо 303 на сторінку результату, щоб «Оновити» не слало форму вдруге.
// Без вірного підпису тілу не віримо: ведемо лише на «дякуємо», нічого не пишемо.
import { SITE, WFP_FAILED, wfpParse, wfpVerify } from "@/lib/pay";
import { readLimited } from "@/lib/server";

function target(req: Request, failed: boolean) {
  const en = new URL(req.url).searchParams.get("lang") === "en";
  return new Response(null, { status: 303, headers: { location: `${SITE}${en ? "/en" : ""}/pay/${failed ? "fail" : "success"}` } });
}

export async function POST(req: Request) {
  const raw = (await readLimited(req, 32_000)) || "";
  const b = wfpParse(raw);
  const failed = wfpVerify(b) && WFP_FAILED.includes(String(b.transactionStatus || ""));
  return target(req, failed);
}
export async function GET(req: Request) {
  return target(req, false);
}
