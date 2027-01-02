// Проверка оплаты заказа (lib/order-pay.ts, /api/pay/order, /api/pay/wfp-hook) на ЛОКАЛЬНОМ стенде без ключей банка:
// заказ → токен → счёт в pay_invoices → вебхук WayForPay, подписанный HMAC-MD5 своим WFP_SECRET → заказ оплачен.
// Запуск (Node 22+, node:sqlite):
//   node --no-warnings order-pay-check.mjs http://localhost:3118 "D:/Проекты/интернет-магазин/_wt/<имя>/web/data/shop.db"
// Стенд должен видеть WFP_SECRET=local-test-secret и WFP_MERCHANT=local_test (web/.env.local, см. SKILL.md шаг 2в).
// Перед прогоном склад dev-базы пополняется (UPDATE variants … on_hand=50) — без этого заказы ловят 409.
// Каждый запрос идёт с новым X-Forwarded-For: clientIp() берёт последнее значение, локально прокси нет —
// лимиты (заказы 5/мин, pay 8/мин) не срабатывают и ждать 60 с между прогонами не нужно. На проде так нельзя:
// LiteSpeed дописывает настоящий адрес в конец.
// Вывод: PASS/FAIL по строке; код выхода = число FAIL. Создан по сессии c7ce8db1 (25.12.2026), куратор C-799.
import crypto from "node:crypto";
import { DatabaseSync } from "node:sqlite";
const B = process.argv[2] || "http://localhost:3118";
const DB = process.argv[3];
if (!DB) { console.error("нужен путь к shop.db стенда вторым аргументом"); process.exit(2); }
if (/интернет-магазин[\\/]web[\\/]data/i.test(DB)) { console.error("база основного дерева — не трогаю; брать shop.db worktree или стенда"); process.exit(2); }
const SECRET = process.env.WFP_SECRET || "local-test-secret";
let ipn = 0;
const H = { "content-type": "application/json", origin: B, referer: `${B}/checkout` };
const post = async (p, body, h = H) => { const r = await fetch(B + p, { method: "POST", headers: { ...h, "x-forwarded-for": `10.77.${(Date.now() >> 8) % 250}.${++ipn % 250}` }, body: typeof body === "string" ? body : JSON.stringify(body) }); return [r.status, await r.json().catch(() => ({}))]; };
let fails = 0;
const ok = (c, m) => { if (!c) fails++; console.log(c ? "PASS" : "FAIL", m); };
{ const d0 = new DatabaseSync(DB); console.log("склад пополнен:", d0.prepare("UPDATE variants SET on_hand = 50, reserved = 0").run().changes, "вариантов"); d0.close(); }
process.on("exit", () => { if (fails) process.exitCode = fails; });

const mk = async (payment) => { for (const slug of ["mustang"]) for (const size of ["S", "M", "L", "XL", "XXL"]) { const r = await post("/api/orders", { eventId: crypto.randomUUID(), items: [{ slug, size, qty: 1 }], customer: { name: "Тест Тестович", phone: "+380671112233" }, delivery: { type: "np-branch", city: "Київ", branch: "Відділення 1" }, payment, lang: "uk" }); if (r[0] !== 409) return r; } return [0, {}]; };

const [s1, o1] = await mk("card");
ok(s1 === 200 && o1.t && o1.due === o1.total && o1.dueKind === "full", `card order ${o1.number} → t + due ${o1.due} (${s1})`);
const [s2, o2] = await mk("cod");
ok(s2 === 200 && o2.t && o2.due === 300 && o2.dueKind === "prepay", `cod order ${o2.number} → prepay ${o2.due}`);

// доступ
ok((await post("/api/pay/order", { number: o1.number, t: "x".repeat(22), provider: "wfp" }))[0] === 400, "wrong token → 400");
ok((await post("/api/pay/order", { number: o1.number, t: o2.t, provider: "wfp" }))[0] === 400, "token of другого заказа → 400");
ok((await post("/api/pay/order", { number: "T-000000-ZZZZ", t: o1.t, provider: "wfp" }))[0] === 400, "unknown number → 400");
ok((await post("/api/pay/order", { number: o1.number, t: o1.t, provider: "wfp", amount: 1 }, { "content-type": "application/json", origin: "https://evil.example" }))[0] === 403, "foreign origin → 403");
const [s3] = await post("/api/pay/order", { number: o1.number, t: o1.t, provider: "wfp", amount: 1 });
ok(s3 === 502, `valid token → банк (фейковый мерчант) → 502 (${s3})`);

// счёт как после удачного создания + подписанный вебхук
const db = new DatabaseSync(DB);
const ins = (ref, amount, num) => db.prepare("INSERT INTO pay_invoices (ref, provider, amount, purpose, status, lang, ip, order_number, created_at, updated_at) VALUES (?, 'wfp', ?, 'test', 'created', 'uk', '::1', ?, datetime(), datetime())").run(ref, amount, num);
const hook = (ref, amount, st = "Approved") => {
  const b = { merchantAccount: "local_test", orderReference: ref, amount, currency: "UAH", authCode: "1", cardPan: "41****1111", transactionStatus: st, reasonCode: 1100 };
  b.merchantSignature = crypto.createHmac("md5", SECRET).update([b.merchantAccount, ref, amount, "UAH", "1", "41****1111", st, 1100].join(";")).digest("hex");
  return post("/api/pay/wfp-hook", b, { "content-type": "application/json" });
};
const ord = (n) => db.prepare("SELECT paid, prepaid, total FROM orders WHERE number = ?").get(n);

const r1 = `TB-T1-${Date.now()}`; ins(r1, o1.due, o1.number);
const [h1, a1] = await hook(r1, o1.due);
ok(h1 === 200 && a1.status === "accept", "wfp-hook accept");
ok(ord(o1.number).paid === 1, `card order paid=1 after hook`);
const [h1b] = await hook(r1, o1.due); // повтор
ok(h1b === 200 && ord(o1.number).paid === 1, "повтор вебхука не ломает");
{ const x = await post("/api/pay/order", { number: o1.number, t: o1.t, provider: "wfp" }); ok(x[0] === 409, `оплаченный → 409 (${x[0]} ${x[1].error})`); }

const r2 = `TB-T2-${Date.now()}`; ins(r2, 300, o2.number);
await hook(r2, 300);
ok(ord(o2.number).prepaid === 300 && ord(o2.number).paid === 0, "cod prepaid=300, paid=0");
{ const x = await post("/api/pay/order", { number: o2.number, t: o2.t, provider: "wfp" }); ok(x[0] === 409, `передоплата → 409 (${x[0]} ${x[1].error})`); }

// подмена суммы вебхуком
const [s4, o4] = await mk("card");
const r4 = `TB-T4-${Date.now()}`; ins(r4, o4.due, o4.number);
await hook(r4, 1);
ok(ord(o4.number).paid === 0, "сумма в вебхуке ≠ счёту → заказ не оплачен");
// поддельная подпись
const bad = { merchantAccount: "local_test", orderReference: r4, amount: o4.due, currency: "UAH", transactionStatus: "Approved", merchantSignature: "0".repeat(32) };
ok((await post("/api/pay/wfp-hook", bad, { "content-type": "application/json" }))[0] === 400 && ord(o4.number).paid === 0, "подделка подписи → 400");

// трек отдаёт токен
const [s5, tr] = await post("/api/track", { number: o4.number, phone: "0671112233", lang: "uk" }, { ...H, referer: `${B}/track` });
ok(s5 === 200 && tr.t === o4.t && tr.payDue === o4.due, "track → t + payDue");
const [s6, tr2] = await post("/api/track", { number: o1.number, phone: "0671112233" }, { ...H, referer: `${B}/track` });
ok(s6 === 200 && !tr2.t, "оплаченный заказ в треке без кнопки");
const ev = db.prepare("SELECT note, by FROM order_events e JOIN orders o ON o.id = e.order_id WHERE o.number = ? ORDER BY e.id DESC LIMIT 1").get(o1.number);
console.log("event:", ev);
console.log("pages:", o4.number, o4.t);
