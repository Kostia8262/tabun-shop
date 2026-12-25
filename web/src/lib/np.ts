import "server-only";
import { COD_PREPAY } from "./catalog";
import { getDb, getSetting, setSetting, now } from "./db";
import { getOrder, setOrderStatus, updateOrderFields, ShopError } from "./shop";
import { broadcast } from "./notify";

// Нова пошта, API 2.0. Довідники (міста, відділення) працюють і без ключа;
// ТТН, наклейка, відстеження й контрагенти — тільки з NP_API_KEY у .env сервера (у браузер ключ не потрапляє).

const API = "https://api.novaposhta.ua/v2.0/json/";
export const npKey = () => process.env.NP_API_KEY || "";
export const npEnabled = () => !!npKey();

export class NpError extends Error {}

type NpResp<T> = { success: boolean; data: T[]; errors: string[]; warnings: string[]; errorCodes?: string[] };

export async function npCall<T = Record<string, unknown>>(model: string, method: string, props: Record<string, unknown> = {}, needKey = true): Promise<T[]> {
  if (needKey && !npEnabled()) throw new NpError("Немає ключа API Нової пошти (NP_API_KEY)");
  let r: Response;
  try {
    r = await fetch(API, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ apiKey: npKey(), modelName: model, calledMethod: method, methodProperties: props }),
      signal: AbortSignal.timeout(12_000),
      cache: "no-store",
    });
  } catch {
    throw new NpError("Нова пошта не відповідає, спробуйте ще раз");
  }
  if (!r.ok) throw new NpError(`Нова пошта: HTTP ${r.status}`);
  const j = (await r.json()) as NpResp<T>;
  if (!j.success) throw new NpError("Нова пошта: " + (j.errors?.join("; ") || "невідома помилка"));
  return j.data || [];
}

// Кеш довідників у памʼяті процесу: 12 год, не більше 3000 записів.
const cache = new Map<string, { at: number; v: unknown }>();
async function cached<T>(key: string, fn: () => Promise<T>): Promise<T> {
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < 12 * 3600_000) return hit.v as T;
  const v = await fn();
  if (cache.size > 3000) cache.clear();
  cache.set(key, { at: Date.now(), v });
  return v;
}

export type NpCity = { ref: string; name: string; label: string; area: string };
export type NpWarehouse = { ref: string; number: string; name: string; short: string; kind: string; maxKg: number };

export function searchCities(q: string): Promise<NpCity[]> {
  const query = q.trim().slice(0, 60);
  if (query.length < 2) return Promise.resolve([]);
  return cached(`c:${query.toLowerCase()}`, async () => {
    const data = await npCall<{ Addresses: Record<string, string | number>[] }>("Address", "searchSettlements", { CityName: query, Limit: "20", Page: "1" }, false);
    return (data[0]?.Addresses || [])
      .filter((a) => a.DeliveryCity && Number(a.Warehouses) > 0)
      .map((a) => ({ ref: String(a.DeliveryCity), name: String(a.MainDescription), label: String(a.Present), area: String(a.Area || "") }));
  });
}

export function searchWarehouses(cityRef: string, q: string): Promise<NpWarehouse[]> {
  if (!/^[0-9a-f-]{36}$/i.test(cityRef)) return Promise.resolve([]);
  const query = q.trim().slice(0, 60);
  return cached(`w:${cityRef}:${query.toLowerCase()}`, async () => {
    const props: Record<string, string> = { CityRef: cityRef, Limit: "50", Page: "1" };
    if (/^\d+$/.test(query)) props.WarehouseId = query;
    else if (query) props.FindByString = query;
    const data = await npCall<Record<string, string>>("Address", "getWarehouses", props, false);
    return data
      .filter((w) => !w.WarehouseStatus || w.WarehouseStatus === "Working")
      .map((w) => ({
        ref: w.Ref, number: w.Number, name: w.Description, short: w.ShortAddress, kind: w.CategoryOfWarehouse,
        maxKg: Number(w.PlaceMaxWeightAllowed || w.TotalMaxWeightAllowed || 0),
      }))
      .sort((a, b) => Number(a.number) - Number(b.number));
  });
}

// ── Відправник: контрагент і контактна особа ФОП з кабінету, кешуються в settings ──
export function npSettings() {
  return {
    cityRef: getSetting("np_sender_city_ref"), cityName: getSetting("np_sender_city_name"),
    whRef: getSetting("np_sender_wh_ref"), whName: getSetting("np_sender_wh_name"),
    payer: getSetting("np_payer", "Recipient") as "Sender" | "Recipient",
    weight: Number(getSetting("np_weight", "1")) || 1,
    dims: getSetting("np_dims", "40x30x8"),
    description: getSetting("np_description", "Джинсова куртка"),
    senderName: getSetting("np_sender_name"), senderPhone: getSetting("np_sender_phone"),
    label: getSetting("np_label", "a4") as "a4" | "zebra",
  };
}

async function sender() {
  let ref = getSetting("np_sender_ref"), contact = getSetting("np_contact_ref"), phone = getSetting("np_sender_phone");
  if (ref && contact && phone) return { ref, contact, phone };
  const cps = await npCall<Record<string, string>>("Counterparty", "getCounterparties", { CounterpartyProperty: "Sender", Page: "1" });
  if (!cps[0]) throw new NpError("У кабінеті Нової пошти не знайдено відправника");
  ref = cps[0].Ref;
  const persons = await npCall<Record<string, string>>("Counterparty", "getCounterpartyContactPersons", { Ref: ref, Page: "1" });
  if (!persons[0]) throw new NpError("У відправника немає контактної особи");
  contact = persons[0].Ref;
  phone = normPhone(persons[0].Phones || "");
  setSetting("np_sender_ref", ref);
  setSetting("np_contact_ref", contact);
  setSetting("np_sender_phone", phone);
  setSetting("np_sender_name", [persons[0].LastName, persons[0].FirstName].filter(Boolean).join(" ") || cps[0].Description || "");
  return { ref, contact, phone };
}

// Перевірка ключа з налаштувань: підтягує відправника заново.
export async function npCheckSender() {
  for (const k of ["np_sender_ref", "np_contact_ref", "np_sender_phone", "np_sender_name"]) setSetting(k, "");
  await sender();
  return npSettings();
}

export function normPhone(p: string) {
  let d = p.replace(/\D/g, "");
  if (d.length === 10 && d.startsWith("0")) d = "38" + d;
  if (d.length === 9) d = "380" + d;
  return d;
}

function splitName(full: string) {
  const parts = full.trim().split(/\s+/).filter(Boolean);
  if (parts.length < 2) throw new NpError("Для ТТН потрібні імʼя та прізвище одержувача — виправте в картці");
  // Клієнт зазвичай пише «Імʼя Прізвище»; по батькові — третім словом.
  return { FirstName: parts[0], LastName: parts[1], MiddleName: parts.slice(2).join(" ") };
}

function dims(s: string) {
  const [l, w, h] = s.split(/[x×*]/i).map((n) => Math.max(1, Math.min(200, Number(n) || 0)));
  return { l: l || 40, w: w || 30, h: h || 8 };
}

function today() {
  const d = new Date(Date.now() + 2 * 3600_000); // Київ, без точності до літнього часу: дата відправки, не година
  return `${String(d.getUTCDate()).padStart(2, "0")}.${String(d.getUTCMonth() + 1).padStart(2, "0")}.${d.getUTCFullYear()}`;
}

// ── ТТН ──
export async function createTtn(number: string, by: string) {
  const got = getOrder(number);
  if (!got) throw new ShopError("Замовлення не знайдено", 404);
  const o = got.order;
  if (o.np_doc_ref) throw new NpError("ТТН уже створена — спершу видаліть стару");
  if (o.carrier !== "np") throw new NpError("Перевізник замовлення не Нова пошта");
  if (o.delivery_type === "courier") throw new NpError("Автоматично — тільки доставка у відділення чи поштомат. Курʼєрську оформіть у кабінеті НП");
  if (!o.np_city_ref || !o.np_wh_ref) throw new NpError("Оберіть місто й відділення одержувача з довідника");
  const st = npSettings();
  if (!st.cityRef || !st.whRef) throw new NpError("Вкажіть у Налаштуваннях відділення, звідки відправляєте");
  const s = await sender();
  // Отримувач — інша людина, якщо покупець так обрав в оформленні (подарунок).
  const name = splitName(o.recipient_name || o.customer_name);
  const phone = normPhone(o.recipient_phone || o.customer_phone);
  if (phone.length !== 12) throw new NpError("Телефон одержувача має бути українським: +380…");

  const rec = await npCall<{ Ref: string; ContactPerson?: { data?: { Ref: string }[] } }>("Counterparty", "save", {
    ...name, Phone: phone, Email: "", CounterpartyType: "PrivatePerson", CounterpartyProperty: "Recipient",
  });
  const recRef = rec[0]?.Ref, contactRef = rec[0]?.ContactPerson?.data?.[0]?.Ref;
  if (!recRef || !contactRef) throw new NpError("Нова пошта не створила одержувача");

  const g = dims(st.dims);
  const props: Record<string, unknown> = {
    PayerType: st.payer, PaymentMethod: "Cash", DateTime: today(), CargoType: "Parcel", ServiceType: "WarehouseWarehouse",
    Weight: String(st.weight), SeatsAmount: "1", Description: st.description, Cost: String(Math.max(1, Math.round(o.total))),
    VolumeGeneral: String(((g.l * g.w * g.h) / 1_000_000).toFixed(4)),
    OptionsSeat: [{ volumetricLength: String(g.l), volumetricWidth: String(g.w), volumetricHeight: String(g.h), weight: String(st.weight) }],
    CitySender: st.cityRef, Sender: s.ref, SenderAddress: st.whRef, ContactSender: s.contact, SendersPhone: s.phone,
    CityRecipient: o.np_city_ref, Recipient: recRef, RecipientAddress: o.np_wh_ref, ContactRecipient: contactRef, RecipientsPhone: phone,
  };
  // Накладений платіж: гроші за товар повертаються зворотною доставкою, комісію платить одержувач.
  // Без передоплати (COD_PREPAY) ТТН з накладеним платежем не створюємо: вона покриває доставку, якщо посилку не заберуть.
  if (o.payment === "cod" && !o.paid) {
    if ((o.prepaid || 0) < COD_PREPAY) throw new NpError(`Спершу отримайте передоплату ${COD_PREPAY} ₴ і впишіть її в замовлення`);
    props.BackwardDeliveryData = [{ PayerType: "Recipient", CargoType: "Money", RedeliveryString: String(Math.round(o.total - o.prepaid)) }];
  }

  const doc = await npCall<{ Ref: string; IntDocNumber: string; CostOnSite?: number }>("InternetDocument", "save", props);
  if (!doc[0]?.IntDocNumber) throw new NpError("Нова пошта не повернула номер ТТН");
  const cost = doc[0].CostOnSite ? Math.round(Number(doc[0].CostOnSite)) : 0;
  updateOrderFields(number, {
    ttn: doc[0].IntDocNumber, np_doc_ref: doc[0].Ref, np_status: "Створено", np_status_code: "1", np_checked_at: now(),
    ...(st.payer === "Sender" && cost && !o.shipping_cost ? { shipping_cost: cost } : {}), // доставка за наш рахунок — у маржу
  }, by);
  return { ttn: doc[0].IntDocNumber, cost: doc[0].CostOnSite ?? null };
}

export async function deleteTtn(number: string, by: string) {
  const got = getOrder(number);
  if (!got) throw new ShopError("Замовлення не знайдено", 404);
  const o = got.order;
  if (!o.np_doc_ref) throw new NpError("У замовлення немає ТТН, створеної з адмінки");
  await npCall("InternetDocument", "delete", { DocumentRefs: o.np_doc_ref });
  updateOrderFields(number, { ttn: null, np_doc_ref: null, np_status: null, np_status_code: null, np_checked_at: null }, by);
}

export async function labelPdf(ttn: string) {
  const t = ttn.replace(/\D/g, "");
  if (t.length < 10) throw new NpError("Невірний номер ТТН");
  // А4 — чотири наклейки 85×85 на аркуш для звичайного принтера; zebra — термопринтер 100×100.
  const url = npSettings().label === "zebra"
    ? `https://my.novaposhta.ua/orders/printMarking100x100/orders[]/${t}/type/pdf/apiKey/${npKey()}/zebra`
    : `https://my.novaposhta.ua/orders/printMarking85x85/orders[]/${t}/type/pdf8/apiKey/${npKey()}`;
  const r = await fetch(url, { signal: AbortSignal.timeout(20_000), cache: "no-store" });
  const type = r.headers.get("content-type") || "";
  if (!r.ok || !type.includes("pdf")) throw new NpError("Нова пошта не віддала наклейку");
  return r.arrayBuffer();
}

// ── Відстеження ──
const SHIPPED = new Set(["4", "41", "5", "6", "7", "8", "101", "104", "112"]);
const DELIVERED = new Set(["9", "10", "11", "106"]);
const PROBLEM = new Set(["102", "103", "105", "108", "111"]);

type Track = { Number: string; StatusCode: string; Status: string };

// Оновлює статуси НП для активних відправлень; переводить замовлення далі за правилами вище.
export async function trackAll(only?: string) {
  const rows = getDb().prepare(
    `SELECT number, status, ttn, customer_phone, np_status_code FROM orders
     WHERE carrier = 'np' AND ttn IS NOT NULL AND ttn != '' AND status IN ('new','confirmed','packed','shipped') ${only ? "AND number = ?" : ""}
     ORDER BY id DESC LIMIT 300`,
  ).all(...(only ? [only] : [])) as { number: string; status: string; ttn: string; customer_phone: string; np_status_code: string | null }[];
  let changed = 0;
  for (let i = 0; i < rows.length; i += 100) {
    const part = rows.slice(i, i + 100);
    const data = await npCall<Track>("TrackingDocument", "getStatusDocuments", {
      Documents: part.map((r) => ({ DocumentNumber: r.ttn.replace(/\D/g, ""), Phone: normPhone(r.customer_phone) })),
    }, false);
    for (const r of part) {
      const t = data.find((d) => d.Number === r.ttn.replace(/\D/g, ""));
      if (!t) continue;
      const code = String(t.StatusCode);
      updateOrderFields(r.number, { np_status: t.Status, np_status_code: code, np_checked_at: now() }, "nova-poshta");
      if (code === r.np_status_code) continue;
      changed++;
      if (DELIVERED.has(code) && r.status !== "delivered") setOrderStatus(r.number, "delivered", "nova-poshta");
      else if (SHIPPED.has(code) && r.status !== "shipped") setOrderStatus(r.number, "shipped", "nova-poshta");
      if (PROBLEM.has(code))
        await broadcast({ kind: "order", title: `Проблема з доставкою ${r.number}`, body: `ТТН ${r.ttn}: ${t.Status}`, link: `/admin/orders/${r.number}` });
    }
  }
  return { checked: rows.length, changed };
}
