// Вебхук WayForPay (serviceUrl): статус оплати. Відповідь — підписане «accept», інакше WayForPay повторює.
// Адреса відкрита з-під пароля стенда (vhconf tabun.mycomputer.education).
import { broadcast } from "@/lib/notify";
import { findInvoice, setStatus, wfpAnswer, wfpParse, wfpStatus, wfpVerify } from "@/lib/pay";
import { json, readLimited } from "@/lib/server";

export async function POST(req: Request) {
  const raw = await readLimited(req, 32_000);
  if (raw === null) return json({ error: "too large" }, 413);
  const b = wfpParse(raw);
  if (!wfpVerify(b)) return json({ error: "bad signature" }, 400);
  const ref = String(b.orderReference || "");
  const inv = findInvoice(ref);
  if (inv && inv.provider === "wfp" && String(b.currency || "") === "UAH") {
    const status = wfpStatus(String(b.transactionStatus || ""));
    const paid = Number(b.amount);
    if (status === "success" && Math.abs(paid - inv.amount) > 0.001) {
      console.error(`[pay] wfp amount mismatch ${ref}: ${paid} vs ${inv.amount}`);
    } else {
      if (setStatus(ref, status) && status === "success") {
        await broadcast({ kind: "order", title: `💳 Оплата ${inv.amount} ₴ — WayForPay`, body: `${inv.purpose}\nРахунок ${ref}` }).catch(() => {});
      }
    }
  }
  return json(wfpAnswer(ref));
}
