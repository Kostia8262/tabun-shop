// Довідники для адмінки й сервера (без залежностей від бази — можна імпортувати і в клієнтський код).

import type { Lang } from "./i18n";

export const ORDER_STATUSES = [
  { id: "new", label: "Нове", tone: "accent" },
  { id: "confirmed", label: "Підтверджене", tone: "primary" },
  { id: "packed", label: "Зібране", tone: "primary" },
  { id: "shipped", label: "Відправлене", tone: "primary" },
  { id: "delivered", label: "Отримане", tone: "success" },
  { id: "cancelled", label: "Скасоване", tone: "muted" },
  { id: "returned", label: "Повернення", tone: "muted" },
] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number]["id"];
// Англійські підписи — для кабінету покупця на /en. Адмінка кличе без lang і отримує українські.
const STATUS_EN: Record<string, string> = { new: "New", confirmed: "Confirmed", packed: "Packed", shipped: "Shipped", delivered: "Delivered", cancelled: "Cancelled", returned: "Returned" };
export const statusLabel = (s: string, lang: Lang = "uk") => (lang === "en" && STATUS_EN[s]) || (ORDER_STATUSES.find((x) => x.id === s)?.label ?? s);
export const statusTone = (s: string) => ORDER_STATUSES.find((x) => x.id === s)?.tone ?? "muted";
// Колір етапу — один для дошки, бейджів і списку: теракота → індиго → охра → бірюза → зелений; закриті — сірі.
export const STATUS_COLOR: Record<string, string> = { new: "#974225", confirmed: "#2b3a55", packed: "#b07a1f", shipped: "#2f7180", delivered: "#3f6b3a", cancelled: "#7a716a", returned: "#7a716a" };
export const isStatus = (s: string): s is OrderStatus => ORDER_STATUSES.some((x) => x.id === s);

// Як статус впливає на склад: reserved — товар відкладено (on_hand не змінюється), sold — товар пішов зі складу.
export function stockState(s: string): "reserved" | "sold" | "none" {
  if (s === "new" || s === "confirmed" || s === "packed") return "reserved";
  if (s === "shipped" || s === "delivered") return "sold";
  return "none";
}
// Наступний крок для великої кнопки в картці замовлення.
export const NEXT_STATUS: Record<string, OrderStatus | undefined> = { new: "confirmed", confirmed: "packed", packed: "shipped", shipped: "delivered" };

export const CHANNELS = [
  { id: "site", label: "Сайт" },
  { id: "instagram", label: "Instagram" },
  { id: "etsy", label: "Etsy" },
  { id: "phone", label: "Телефон / месенджер" },
  { id: "offline", label: "Офлайн" },
  { id: "other", label: "Інше" },
] as const;
export const channelLabel = (c: string) => CHANNELS.find((x) => x.id === c)?.label ?? c;

export const PAYMENTS = [
  { id: "card", label: "Карткою онлайн" },
  { id: "cod", label: "Накладений платіж" },
  { id: "transfer", label: "Переказ на рахунок" },
  { id: "etsy", label: "Через Etsy" },
  { id: "cash", label: "Готівкою" },
] as const;
const PAYMENT_EN: Record<string, string> = { card: "Card online", cod: "Cash on delivery", transfer: "Bank transfer", etsy: "Via Etsy", cash: "Cash" };
export const paymentLabel = (p: string, lang: Lang = "uk") => (lang === "en" && PAYMENT_EN[p]) || (PAYMENTS.find((x) => x.id === p)?.label ?? p);

export const CARRIERS = [
  { id: "np", label: "Нова пошта" },
  { id: "ukrposhta", label: "Укрпошта" },
  { id: "intl", label: "Міжнародна" },
  { id: "pickup", label: "Самовивіз" },
  { id: "digital", label: "Без доставки (сертифікат)" },
] as const;
const CARRIER_EN: Record<string, string> = { np: "Nova Poshta", ukrposhta: "Ukrposhta", intl: "International", pickup: "Pickup", digital: "No delivery (gift card)" };
export const carrierLabel = (c: string, lang: Lang = "uk") => (lang === "en" && CARRIER_EN[c]) || (CARRIERS.find((x) => x.id === c)?.label ?? (c || "—"));

export function trackingUrl(carrier: string, ttn: string) {
  if (!ttn) return "";
  const t = encodeURIComponent(ttn.replace(/\s/g, ""));
  if (carrier === "np") return `https://novaposhta.ua/tracking/?cargo_number=${t}`;
  if (carrier === "ukrposhta") return `https://track.ukrposhta.ua/tracking_UA.html?barcode=${t}`;
  return "";
}

export const CUSTOM_STATUSES = [
  { id: "new", label: "Нова" },
  { id: "sketch", label: "Готуємо ескіз" },
  { id: "agreed", label: "Погоджено" },
  { id: "in_work", label: "Вишиваємо" },
  { id: "done", label: "Готово" },
  { id: "cancelled", label: "Скасовано" },
] as const;
export const customStatusLabel = (s: string) => CUSTOM_STATUSES.find((x) => x.id === s)?.label ?? s;

export const MOVE_LABELS: Record<string, string> = {
  init: "Стартовий залишок",
  receive: "Прихід",
  adjust: "Коригування",
  writeoff: "Списання",
  reserve: "Резерв під замовлення",
  release: "Зняття резерву",
  ship: "Відправлено",
  unship: "Відправку скасовано",
  return: "Повернення на склад",
  sale: "Продаж",
};
