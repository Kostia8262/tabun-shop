// Вебхук plata by mono: статус рахунку. Тілу віримо лише з вірним підписом X-Sign.
// Адреса відкрита з-під пароля стенда (vhconf tabun.mycomputer.education), бо mono не вміє basic auth.
import { broadcast } from "@/lib/notify";
import { findInvoice, monoStatus, monoVerify, setStatus } from "@/lib/pay";
import { clientIp, json, rateLimited, readLimited } from "@/lib/server";

export async function POST(req: Request) {
  if (rateLimited(`monohook:${clientIp(req)}`, 30)) return json({ error: "too many" }, 429);
  const raw = await readLimited(req, 32_000);
  if (raw === null) return json({ error: "too large" }, 413);
  const buf = Buffer.from(raw, "utf8");
  let ok = false;
  try { ok = await monoVerify(buf, req.headers.get("x-sign")); } catch (e) { console.error("[pay] mono key:", (e as Error).message); }
  if (!ok) return json({ error: "bad signature" }, 400);

  let b: Record<string, unknown> = {};
  try { b = JSON.parse(raw); } catch { return json({ error: "bad json" }, 400); }
  const ref = String(b.reference || "");
  const inv = findInvoice(ref);
  if (!inv || inv.provider !== "mono") return json({ ok: true }); // не наш рахунок — підтверджуємо, щоб mono не повторював
  if (b.ccy !== undefined && Number(b.ccy) !== 980) return json({ ok: true }); // лише гривня
  const status = monoStatus(String(b.status || ""));
  // Сума з вебхука має збігтися з рахунком (копійки) — інакше не позначаємо оплату.
  if (status === "success" && Math.round(Number(b.amount)) !== Math.round(inv.amount * 100)) {
    console.error(`[pay] mono amount mismatch ${ref}: ${b.amount} vs ${inv.amount}`);
    return json({ ok: true });
  }
  const at = typeof b.modifiedDate === "string" && !Number.isNaN(Date.parse(b.modifiedDate)) ? b.modifiedDate : undefined;
  if (setStatus(ref, status, at) && status === "success") {
    await broadcast({ kind: "order", title: `💳 Оплата ${inv.amount} ₴ — plata by mono`, body: `${inv.purpose}\nРахунок ${ref}` }).catch(() => {});
  }
  return json({ ok: true });
}
