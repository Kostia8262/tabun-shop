// Подарунковий сертифікат — правила, які бачать і вітрина, і сервер (без залежностей від бази).
// Значення — рішення за замовчуванням від 25.12.2026, на підтвердження власнику.

/**
 * Сертифікати вимкнено (рішення власника 25.12.2026: «поки не потягнемо»). Код і таблиці лишаються;
 * вимкнено всі входи: сторінка /gift (404), посилання в шапці, підвалі, карті сайту й адмінці, кошик, поле коду в оформленні,
 * а сервер відкидає замовлення з сертифікатом і не приймає коди. Повернути — поставити true.
 */
export const GIFTS_ON = false;

/** Номінали, ₴. Будь-який інший сервер відкидає. */
export const GIFT_AMOUNTS = [1000, 2000, 3000, 5000] as const;
/** Скільки місяців діє код від дня випуску (оплати). */
export const GIFT_VALID_MONTHS = 12;
/** Скільки сертифікатів можна купити одним замовленням. */
export const GIFT_MAX_PER_ORDER = 5;
/** Довжина полів листівки. */
export const GIFT_LIMITS = { name: 60, message: 300, recipient: 120 } as const;

export const GIFT_SLUG = "gift";
export const isGiftAmount = (n: number) => (GIFT_AMOUNTS as readonly number[]).includes(n);
export const giftSku = (amount: number) => `GIFT-${amount}`;
export const isGiftSku = (sku: string) => sku.startsWith("GIFT-");

/** Формат коду: TABUN-XXXX-XXXX, літери й цифри без схожих (0/O, 1/I/L). */
export const GIFT_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
export const GIFT_CODE_RE = /^TABUN-[A-HJKMNP-Z2-9]{4}-[A-HJKMNP-Z2-9]{4}$/;
/** Те, що ввів покупець (пробіли, малі літери, без дефісів) → канонічний вигляд коду. */
export function normalizeGiftCode(raw: string) {
  const s = raw.toUpperCase().replace(/[^A-Z0-9]/g, "");
  const body = s.startsWith("TABUN") ? s.slice(5) : s;
  return body.length === 8 ? `TABUN-${body.slice(0, 4)}-${body.slice(4)}` : raw.trim().toUpperCase();
}

export type GiftLine = { id: string; amount: number; toName: string; fromName: string; message: string; recipient: string };

export const GIFT_STATUSES = [
  { id: "pending", label: "Чекає оплати" },
  { id: "active", label: "Діє" },
  { id: "used", label: "Використано" },
  { id: "expired", label: "Строк минув" },
  { id: "void", label: "Анульовано" },
] as const;
export const giftStatusLabel = (s: string) => GIFT_STATUSES.find((x) => x.id === s)?.label ?? s;
