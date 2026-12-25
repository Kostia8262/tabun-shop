"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { SIZES, type Size } from "@/lib/catalog";
import { checkPassword, endSession, requireAdmin, startSession } from "@/lib/auth";
import { loginEnabled, tg } from "@/lib/customer";
import { getDb, now, setSetting } from "@/lib/db";
import { addAdminNotification, notifyEmails, sendEmail, sendTelegram } from "@/lib/notify";
import { rateLimited } from "@/lib/server";
import { createTtn, deleteTtn, npCheckSender, NpError, trackAll } from "@/lib/np";
import { createOrder, getOrder, receiveStock, setOrderStatus, setStock, ShopError, updateOrderFields } from "@/lib/shop";
import { markNotified, restockFollowUp } from "@/lib/waitlist";
import { CARRIERS, CHANNELS, CUSTOM_STATUSES, isStatus, PAYMENTS } from "@/lib/shop-meta";
import { MetaError, saveBadgeSettings, saveProductMeta } from "@/lib/productMeta";
import { deleteHero, HeroError, reorderHero, saveHeroSlide, setHeroActive } from "@/lib/hero";
import { GiftError, voidGift } from "@/lib/gift";
import { sendIssuedGifts } from "@/lib/gift-send";

export type ActionState = { ok?: string; error?: string } | null;

const s = (fd: FormData, k: string, max = 200) => String(fd.get(k) ?? "").replace(/[\u0000-\u001f\u007f]/g, " ").trim().slice(0, max);
const n = (fd: FormData, k: string) => {
  const v = s(fd, k, 20).replace(",", ".");
  return v === "" ? null : Math.round(Number(v));
};
function fail(e: unknown): ActionState {
  if (e instanceof ShopError || e instanceof NpError || e instanceof GiftError) return { error: e.message };
  console.error(e);
  return { error: "Не вдалося зберегти — спробуйте ще раз" };
}
const uuid = (v: string) => (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v) ? v : null);

async function clientIp() {
  const h = await headers();
  const parts = (h.get("x-forwarded-for") || "").split(",").map((x) => x.trim()).filter(Boolean);
  return parts[parts.length - 1] || "local";
}

// ---------- Вхід ----------

export async function login(_: ActionState, fd: FormData): Promise<ActionState> {
  const ip = await clientIp();
  if (rateLimited(`login:${ip}`, 5, 15 * 60_000)) return { error: "Забагато спроб. Зачекайте 15 хвилин." };
  if (!checkPassword(s(fd, "password", 200))) return { error: "Невірний пароль" };
  await startSession(ip, (await headers()).get("user-agent") || "");
  redirect("/admin");
}

export async function logout(fd: FormData) {
  const all = fd.get("all") === "1";
  if (all) await requireAdmin(); // «вийти на всіх пристроях» — лише з чинною сесією
  await endSession(all);
  redirect("/admin/login");
}

// ---------- Склад ----------

export async function stockAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const by = await requireAdmin();
  const sku = s(fd, "sku", 80), mode = s(fd, "mode", 10), note = s(fd, "note", 300);
  try {
    if (mode === "receive") {
      const qty = n(fd, "qty") ?? 0;
      const v = receiveStock(sku, qty, n(fd, "unit_cost"), note || "прихід", by);
      await restockFollowUp([sku]);
      revalidatePath("/admin/stock");
      return { ok: `+${qty} шт. Тепер на складі ${v.on_hand}, доступно ${v.on_hand - v.reserved}` };
    }
    const target = n(fd, "on_hand");
    if (target == null) return { error: "Вкажіть кількість" };
    const v = setStock(sku, target, mode === "writeoff" ? "writeoff" : "adjust", note, by);
    await restockFollowUp([sku]);
    revalidatePath("/admin/stock");
    return { ok: `Збережено: на складі ${v.on_hand}` };
  } catch (e) {
    return fail(e);
  }
}

// «Повідомити про надходження»: власник написав людям з черги вручну.
export async function waitlistDoneAction(_: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const sku = s(fd, "sku", 80);
  if (!sku) return { error: "Немає розміру" };
  markNotified(sku, "manual");
  revalidatePath("/admin/stock");
  return { ok: "Позначено: усіх повідомлено" };
}

// ---------- Товари: мітки й акційна ціна ----------

export async function productMetaAction(_: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  try {
    saveProductMeta(s(fd, "slug", 60), {
      newMode: s(fd, "new_mode", 10), addedAt: s(fd, "added_at", 20), salePrice: s(fd, "sale_price", 20),
      labelUk: s(fd, "label_uk", 60), labelEn: s(fd, "label_en", 60),
    });
  } catch (e) {
    if (e instanceof MetaError) return { error: e.message };
    return fail(e);
  }
  revalidatePath("/admin/products");
  return { ok: "Збережено. На сайті — з наступного відкриття сторінки" };
}

// ---------- Слайдер головної ----------
// Головна статична (SSG): після кожної правки перебудовуємо обидві мовні версії, без викатки.
// «/» middleware переписує на /uk, тож окремого шляху для неї немає.
function heroRefresh() {
  revalidatePath("/uk");
  revalidatePath("/en");
  revalidatePath("/[lang]", "page");
  revalidatePath("/admin/hero");
}
const heroId = (v: unknown) => {
  const id = Number(v);
  if (!Number.isInteger(id) || id <= 0) throw new HeroError("Слайд не знайдено — оновіть сторінку");
  return id;
};
function heroFail(e: unknown): ActionState {
  if (e instanceof HeroError) return { error: e.message };
  return fail(e);
}

export async function heroSaveAction(_: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  try {
    saveHeroSlide(heroId(fd.get("id")), {
      slug: s(fd, "slug", 60), href: s(fd, "href", 300),
      titleUk: s(fd, "title_uk", 80), titleEn: s(fd, "title_en", 80),
      altUk: s(fd, "alt_uk", 200), altEn: s(fd, "alt_en", 200),
    });
  } catch (e) {
    return heroFail(e);
  }
  heroRefresh();
  return { ok: "Збережено. На головній — з наступного відкриття сторінки" };
}

export async function heroOrderAction(ids: number[]): Promise<ActionState> {
  await requireAdmin();
  try {
    if (!Array.isArray(ids) || ids.length > 200) throw new HeroError("Список слайдів змінився — оновіть сторінку");
    reorderHero(ids.map(heroId));
  } catch (e) {
    return heroFail(e);
  }
  heroRefresh();
  return { ok: "Порядок збережено" };
}

export async function heroActiveAction(id: number, on: boolean): Promise<ActionState> {
  await requireAdmin();
  try {
    setHeroActive(heroId(id), on === true);
  } catch (e) {
    return heroFail(e);
  }
  heroRefresh();
  return { ok: on ? "Показується на головній" : "Приховано з головної" };
}

export async function heroDeleteAction(id: number): Promise<ActionState> {
  await requireAdmin();
  try {
    deleteHero(heroId(id));
  } catch (e) {
    return heroFail(e);
  }
  heroRefresh();
  return { ok: "Слайд видалено" };
}

export async function badgeSettingsAction(_: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  try {
    saveBadgeSettings({ newDays: s(fd, "new_days", 10), hitSold: s(fd, "hit_sold", 10), hitDays: s(fd, "hit_days", 10), last: fd.get("last") === "on" });
  } catch (e) {
    if (e instanceof MetaError) return { error: e.message };
    return fail(e);
  }
  revalidatePath("/admin/products");
  return { ok: "Збережено" };
}

// ---------- Замовлення ----------

export async function changeStatus(_: ActionState, fd: FormData): Promise<ActionState> {
  const by = await requireAdmin();
  const number = s(fd, "number", 40), to = s(fd, "status", 20);
  if (!isStatus(to)) return { error: "Невідомий статус" };
  try {
    setOrderStatus(number, to, by);
    // Скасування чи повернення звільняє розміри — повідомити тих, хто їх чекав.
    if (to === "cancelled" || to === "returned") await restockFollowUp(getOrder(number)?.items.map((i) => i.sku) ?? []);
    revalidatePath(`/admin/orders/${number}`);
    revalidatePath("/admin/orders");
    return { ok: "Статус змінено" };
  } catch (e) {
    return fail(e);
  }
}

export async function saveOrder(_: ActionState, fd: FormData): Promise<ActionState> {
  const by = await requireAdmin();
  const number = s(fd, "number", 40);
  const carrier = s(fd, "carrier", 20);
  try {
    const r = updateOrderFields(number, {
      carrier: CARRIERS.some((c) => c.id === carrier) ? carrier : undefined,
      ttn: s(fd, "ttn", 40) || null,
      city: s(fd, "city", 80),
      branch: s(fd, "branch", 160),
      np_city_ref: uuid(s(fd, "npCityRef", 40)),
      np_wh_ref: uuid(s(fd, "npWhRef", 40)),
      customer_name: s(fd, "customer_name", 80),
      customer_phone: s(fd, "customer_phone", 20),
      customer_email: s(fd, "customer_email", 120) || null,
      external_id: s(fd, "external_id", 60) || null,
      shipping_cost: n(fd, "shipping_cost") ?? 0,
      fees: n(fd, "fees") ?? 0,
      prepaid: n(fd, "prepaid") ?? 0,
      manager_note: s(fd, "manager_note", 2000) || null,
      paid: fd.get("paid") === "on",
    }, by);
    revalidatePath(`/admin/orders/${number}`);
    if (r?.issued.length) {
      revalidatePath("/admin/gifts");
      void sendIssuedGifts(r.issued, r.order).catch(() => {});
      return { ok: `Збережено. Випущено сертифікат${r.issued.length > 1 ? "и" : ""}: ${r.issued.map((c) => c.code).join(", ")}` };
    }
    return { ok: "Збережено" };
  } catch (e) {
    return fail(e);
  }
}

// ---------- Сертифікати ----------

export async function giftVoidAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const by = await requireAdmin();
  const id = n(fd, "id");
  if (!id) return { error: "Немає сертифіката" };
  try {
    voidGift(id, s(fd, "note", 200), by);
  } catch (e) {
    return fail(e);
  }
  revalidatePath("/admin/gifts");
  return { ok: "Сертифікат анульовано" };
}

// Ручне замовлення з іншого каналу (Etsy, Instagram, телефон, офлайн).
export async function createManualOrder(_: ActionState, fd: FormData): Promise<ActionState> {
  const by = await requireAdmin();
  const channel = s(fd, "channel", 20), payment = s(fd, "payment", 20), carrier = s(fd, "carrier", 20);
  if (!CHANNELS.some((c) => c.id === channel)) return { error: "Оберіть канал" };
  if (!PAYMENTS.some((p) => p.id === payment)) return { error: "Оберіть оплату" };
  const items: { slug: string; size: Size; qty: number; price?: number }[] = [];
  for (let i = 0; i < 10; i++) {
    const slug = s(fd, `item_slug_${i}`, 60);
    if (!slug) continue;
    const size = s(fd, `item_size_${i}`, 4) as Size;
    if (!SIZES.includes(size)) return { error: "Оберіть розмір у кожному рядку" };
    items.push({ slug, size, qty: n(fd, `item_qty_${i}`) ?? 1, price: n(fd, `item_price_${i}`) ?? undefined });
  }
  if (!items.length) return { error: "Додайте хоча б один товар" };
  const name = s(fd, "customer_name", 80);
  if (name.length < 2) return { error: "Вкажіть імʼя покупця" };
  let number = "";
  try {
    const r = createOrder({
      channel, externalId: s(fd, "external_id", 60), status: s(fd, "status", 20) || "confirmed", payment, paid: fd.get("paid") === "on",
      customer: { name, phone: s(fd, "customer_phone", 20), email: s(fd, "customer_email", 120) },
      delivery: { carrier: CARRIERS.some((c) => c.id === carrier) ? carrier : "np", type: "branch", city: s(fd, "city", 80), branch: s(fd, "branch", 160) },
      items, discountPercent: Math.min(100, Math.max(0, n(fd, "discount_percent") ?? 0)), comment: s(fd, "comment", 1000), by,
    });
    number = r.number;
  } catch (e) {
    return fail(e);
  }
  revalidatePath("/admin/orders");
  redirect(`/admin/orders/${number}`);
}

// ---------- Вишивка на замовлення ----------

export async function saveCustom(_: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const number = s(fd, "number", 40), status = s(fd, "status", 20);
  if (!CUSTOM_STATUSES.some((x) => x.id === status)) return { error: "Невідомий статус" };
  getDb().prepare("UPDATE custom_requests SET status = ?, manager_note = ?, updated_at = ? WHERE number = ?").run(status, s(fd, "manager_note", 2000) || null, now(), number);
  revalidatePath("/admin/custom");
  return { ok: "Збережено" };
}

// ---------- Сповіщення й налаштування ----------

export async function markAllRead() {
  await requireAdmin();
  getDb().prepare("UPDATE notifications SET read_at = ? WHERE read_at IS NULL").run(now());
  revalidatePath("/admin", "layout");
}

export async function saveSettings(_: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const emails = s(fd, "notify_emails", 1000).split(/[\s,;]+/).filter(Boolean);
  const bad = emails.filter((e) => !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e));
  if (bad.length) return { error: `Перевірте адреси: ${bad.join(", ")}` };
  setSetting("notify_emails", emails.join(", "));
  setSetting("email_kinds", ["order", "custom", "stock"].filter((k) => fd.get(`kind_${k}`) === "on").join(","));
  setSetting("fop_limit", String(n(fd, "fop_limit") ?? 0));
  revalidatePath("/admin/settings");
  return { ok: "Збережено" };
}

export async function testNotify(): Promise<ActionState> {
  await requireAdmin();
  const [tg, mail] = await Promise.all([sendTelegram("✅ TABUN: тестове сповіщення з адмінки"), sendEmail("TABUN: тестове сповіщення", "Пошта для сповіщень працює.")]);
  addAdminNotification({ kind: "system", title: "Тестове сповіщення", body: "Так виглядатиме нове замовлення в адмінці." });
  const label = (r: string) => ({ ok: "надіслано", off: "не налаштовано на сервері", "no-recipients": "немає адрес", error: "помилка" })[r] ?? r;
  return { ok: `Адмінка: є. Telegram: ${label(tg)}. Пошта (${notifyEmails().length} адрес): ${label(mail)}.` };
}

// ---------- Нова пошта ----------

export async function npTtnAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const by = await requireAdmin();
  const number = s(fd, "number", 40), op = s(fd, "op", 10);
  try {
    let ok = "";
    if (op === "create") {
      const r = await createTtn(number, by);
      ok = `ТТН ${r.ttn} створено${r.cost ? ` · тариф ${r.cost} ₴` : ""}`;
    } else if (op === "delete") {
      await deleteTtn(number, by);
      ok = "ТТН видалено в кабінеті Нової пошти";
    } else if (op === "track") {
      const r = await trackAll(number);
      ok = r.checked ? "Статус оновлено" : "Немає активної ТТН Нової пошти";
    } else return { error: "Невідома дія" };
    revalidatePath(`/admin/orders/${number}`);
    revalidatePath("/admin/orders");
    return { ok };
  } catch (e) {
    return fail(e);
  }
}

export async function saveNpSettings(_: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const cityRef = uuid(s(fd, "npCityRef", 40)), whRef = uuid(s(fd, "npWhRef", 40));
  if (!cityRef || !whRef) return { error: "Оберіть місто й відділення відправки зі списку" };
  const payer = s(fd, "np_payer", 10) === "Sender" ? "Sender" : "Recipient";
  const weight = Number(s(fd, "np_weight", 10).replace(",", "."));
  if (!(weight > 0 && weight <= 30)) return { error: "Вага — від 0.1 до 30 кг" };
  const dims = s(fd, "np_dims", 20).replace(/\s/g, "").replace(/[×*х]/gi, "x");
  if (!/^\d{1,3}x\d{1,3}x\d{1,3}$/.test(dims)) return { error: "Габарити у форматі 40x30x8 (см)" };
  setSetting("np_sender_city_ref", cityRef);
  setSetting("np_sender_city_name", s(fd, "city", 80));
  setSetting("np_sender_wh_ref", whRef);
  setSetting("np_sender_wh_name", s(fd, "branch", 160));
  setSetting("np_payer", payer);
  setSetting("np_weight", String(weight));
  setSetting("np_dims", dims);
  setSetting("np_description", s(fd, "np_description", 60) || "Джинсова куртка");
  setSetting("np_label", s(fd, "np_label", 10) === "zebra" ? "zebra" : "a4");
  revalidatePath("/admin/settings");
  return { ok: "Збережено" };
}

// Вхід покупців через Telegram: реєструємо вебхук бота на сайт (секрет — TG_WEBHOOK_SECRET із .env).
export async function tgLoginConnect(): Promise<ActionState> {
  await requireAdmin();
  if (!loginEnabled()) return { error: "Потрібні TG_BOT_TOKEN, TG_BOT_USERNAME і TG_WEBHOOK_SECRET у .env сервера" };
  try {
    const site = process.env.SITE_URL || "https://tabun.mycomputer.education";
    await tg("setWebhook", { url: `${site}/api/tg/webhook`, secret_token: process.env.TG_WEBHOOK_SECRET, allowed_updates: ["message"], drop_pending_updates: true });
    // Опис бота (видно до натискання Start) — українською за замовчуванням і англійською для Telegram англійською.
    const about = {
      uk: ["Бот магазину TABUN надсилає коди для входу в кабінет на сайті.", "Коди входу на сайт TABUN"],
      en: ["The TABUN shop bot sends sign-in codes for your account on the website.", "Sign-in codes for TABUN"],
    };
    for (const [lc, [description, short_description]] of [["", about.uk], ["uk", about.uk], ["en", about.en]] as const) {
      await tg("setMyDescription", { description, language_code: lc }).catch(() => {});
      await tg("setMyShortDescription", { short_description, language_code: lc }).catch(() => {});
    }
    const info = (await tg("getWebhookInfo", {})) as { url?: string; last_error_message?: string };
    return { ok: `Бот підключено: ${info.url}${info.last_error_message ? ` (остання помилка: ${info.last_error_message})` : ""}` };
  } catch (e) {
    return fail(e);
  }
}

export async function npCheck(): Promise<ActionState> {
  await requireAdmin();
  try {
    const st = await npCheckSender();
    revalidatePath("/admin/settings");
    return { ok: `Ключ працює. Відправник: ${st.senderName || "—"}, ${st.senderPhone}` };
  } catch (e) {
    return fail(e);
  }
}
