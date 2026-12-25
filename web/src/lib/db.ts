import "server-only";
import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import path from "node:path";
import { PRODUCTS, SIZES } from "./catalog";

// Одна база SQLite у DATA_DIR (поза кодом, викатка її не чіпає). Процес один, запити синхронні —
// усе, що всередині tx(), виконується без переривань: двох однакових списань не буває.
export const DATA_DIR = process.env.DATA_DIR || path.join(process.cwd(), "data");

const SCHEMA = `
CREATE TABLE IF NOT EXISTS variants (
  sku TEXT PRIMARY KEY,
  slug TEXT NOT NULL,
  size TEXT NOT NULL,
  on_hand INTEGER NOT NULL DEFAULT 0,      -- фізично на складі
  reserved INTEGER NOT NULL DEFAULT 0,     -- у замовленнях, ще не відправлених
  unit_cost INTEGER NOT NULL DEFAULT 0,    -- собівартість одиниці, ₴ (середня зважена)
  etsy_listing_id TEXT,
  external_id TEXT,                        -- id у зовнішній CRM (KeyCRM тощо)
  updated_at TEXT NOT NULL,
  CHECK (reserved >= 0 AND on_hand >= reserved)
);
CREATE TABLE IF NOT EXISTS stock_moves (
  id INTEGER PRIMARY KEY,
  at TEXT NOT NULL,
  sku TEXT NOT NULL,
  kind TEXT NOT NULL,                      -- init|receive|adjust|writeoff|reserve|release|ship|unship|return|sale
  d_on_hand INTEGER NOT NULL DEFAULT 0,
  d_reserved INTEGER NOT NULL DEFAULT 0,
  unit_cost INTEGER,
  order_id INTEGER,
  note TEXT,
  by TEXT
);
CREATE INDEX IF NOT EXISTS stock_moves_sku ON stock_moves(sku, id);
CREATE TABLE IF NOT EXISTS orders (
  id INTEGER PRIMARY KEY,
  number TEXT NOT NULL UNIQUE,
  event_id TEXT UNIQUE,
  channel TEXT NOT NULL DEFAULT 'site',    -- site|instagram|etsy|phone|offline|other
  external_id TEXT,                        -- номер замовлення в каналі (Etsy receipt тощо)
  status TEXT NOT NULL,
  payment TEXT NOT NULL,                   -- card|cod|transfer|etsy|cash
  paid INTEGER NOT NULL DEFAULT 0,
  customer_name TEXT, customer_phone TEXT, customer_email TEXT,
  carrier TEXT,                            -- np|ukrposhta|intl|pickup
  delivery_type TEXT,                      -- branch|courier|postomat
  city TEXT, branch TEXT, ttn TEXT,
  subtotal INTEGER NOT NULL DEFAULT 0,
  discount INTEGER NOT NULL DEFAULT 0,
  promo TEXT,
  total INTEGER NOT NULL DEFAULT 0,
  currency TEXT NOT NULL DEFAULT 'UAH',
  shipping_cost INTEGER NOT NULL DEFAULT 0, -- наші фактичні витрати на доставку
  fees INTEGER NOT NULL DEFAULT 0,          -- комісії: еквайринг, накладка, Etsy
  cogs INTEGER NOT NULL DEFAULT 0,          -- собівартість проданого
  comment TEXT, manager_note TEXT,
  attribution TEXT, ip TEXT, ua TEXT,
  created_at TEXT NOT NULL, updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS orders_status ON orders(status, id);
CREATE TABLE IF NOT EXISTS order_items (
  id INTEGER PRIMARY KEY,
  order_id INTEGER NOT NULL REFERENCES orders(id),
  sku TEXT NOT NULL, slug TEXT NOT NULL, size TEXT NOT NULL, name TEXT NOT NULL,
  qty INTEGER NOT NULL, price INTEGER NOT NULL, unit_cost INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS order_items_order ON order_items(order_id);
CREATE TABLE IF NOT EXISTS order_events (
  id INTEGER PRIMARY KEY, order_id INTEGER NOT NULL, at TEXT NOT NULL, kind TEXT NOT NULL, note TEXT, by TEXT
);
CREATE INDEX IF NOT EXISTS order_events_order ON order_events(order_id, id);
CREATE TABLE IF NOT EXISTS custom_requests (
  id INTEGER PRIMARY KEY, number TEXT NOT NULL UNIQUE, event_id TEXT UNIQUE,
  status TEXT NOT NULL DEFAULT 'new',      -- new|sketch|agreed|in_work|done|cancelled
  name TEXT, phone TEXT, contact TEXT, size TEXT, base TEXT, motif TEXT, idea TEXT, photo_link TEXT, ref TEXT,
  manager_note TEXT, attribution TEXT, ip TEXT, created_at TEXT NOT NULL, updated_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS notifications (
  id INTEGER PRIMARY KEY, at TEXT NOT NULL, kind TEXT NOT NULL, title TEXT NOT NULL, body TEXT, link TEXT, read_at TEXT
);
CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY, created_at TEXT NOT NULL, expires_at TEXT NOT NULL, ip TEXT, ua TEXT
);
-- Кабінет покупця: вхід за телефоном, код приходить у Telegram-бот магазину.
CREATE TABLE IF NOT EXISTS customers (
  id INTEGER PRIMARY KEY,
  phone TEXT NOT NULL UNIQUE,              -- 380XXXXXXXXX
  name TEXT, email TEXT, city TEXT, branch TEXT, np_city_ref TEXT, np_wh_ref TEXT,
  tg_chat_id TEXT,                         -- чат із ботом, куди слати коди
  favorites TEXT NOT NULL DEFAULT '[]',    -- JSON: slug[]
  cart TEXT NOT NULL DEFAULT '[]',         -- JSON: {slug,size,qty}[]
  created_at TEXT NOT NULL, updated_at TEXT NOT NULL, last_login_at TEXT
);
CREATE TABLE IF NOT EXISTS customer_sessions (
  token_hash TEXT PRIMARY KEY, customer_id INTEGER NOT NULL, created_at TEXT NOT NULL, expires_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS login_requests (
  id INTEGER PRIMARY KEY,
  nonce TEXT NOT NULL UNIQUE,              -- з посилання t.me/<бот>?start=<nonce>
  phone TEXT NOT NULL,
  chat_id TEXT,                            -- хто натиснув Start
  code_hash TEXT, attempts INTEGER NOT NULL DEFAULT 0,
  ip TEXT, created_at TEXT NOT NULL, expires_at TEXT NOT NULL, used_at TEXT
);
CREATE INDEX IF NOT EXISTS login_requests_phone ON login_requests(phone, id);
-- Мітки й акційна ціна товару, які власник змінює в адмінці («Товари»). Базова ціна й опис — у catalog.ts.
CREATE TABLE IF NOT EXISTS product_meta (
  slug TEXT PRIMARY KEY,
  new_mode TEXT NOT NULL DEFAULT 'auto',   -- auto (за датою появи) | on | off
  added_at TEXT NOT NULL,                  -- дата появи в магазині, YYYY-MM-DD
  sale_price INTEGER,                      -- акційна ціна, ₴; NULL — без знижки
  label_uk TEXT, label_en TEXT,            -- своя мітка, до 20 символів
  updated_at TEXT NOT NULL,
  CHECK (new_mode IN ('auto','on','off'))
);
-- Слайди головного блоку, які власник завантажує в адмінці («Слайдер головної»). Файли — у DATA_DIR/hero.
-- Видалення — лише позначка deleted=1: рядок і файл лишаються (повернути можна з бази).
CREATE TABLE IF NOT EXISTS hero_slides (
  id INTEGER PRIMARY KEY,
  file TEXT NOT NULL,                      -- <uuid>.webp; телефонний варіант — <uuid>-m.webp
  w INTEGER NOT NULL, h INTEGER NOT NULL,  -- розмір великого варіанта
  product_slug TEXT,                       -- товар із каталогу: підпис і посилання — його
  href TEXT,                               -- своє посилання (/… або https://…), якщо товару немає
  title_uk TEXT, title_en TEXT,            -- свій підпис, якщо товару немає
  alt_uk TEXT NOT NULL DEFAULT '', alt_en TEXT,
  sort INTEGER NOT NULL DEFAULT 0,
  active INTEGER NOT NULL DEFAULT 1,
  deleted INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL, updated_at TEXT NOT NULL
);
-- «Повідомити про надходження»: хто чекає розмір, якого немає. Нічого не видаляємо — notified_at / cancelled_at.
CREATE TABLE IF NOT EXISTS stock_waitlist (
  id INTEGER PRIMARY KEY,
  sku TEXT NOT NULL,
  contact TEXT NOT NULL,                   -- 380XXXXXXXXX або email
  kind TEXT NOT NULL,                      -- phone | email
  lang TEXT NOT NULL DEFAULT 'uk',
  customer_id INTEGER,                     -- якщо просив зі входом у кабінет
  ip TEXT, created_at TEXT NOT NULL,
  notified_at TEXT,                        -- коли повідомили (бот або власник уручну)
  channel TEXT                             -- telegram | manual
);
CREATE INDEX IF NOT EXISTS stock_waitlist_sku ON stock_waitlist(sku, notified_at);
-- Подарункові сертифікати. Рядок зʼявляється разом із замовленням (status pending, без коду);
-- код генерується, коли замовлення позначають оплаченим. Видалення немає — лише status void.
CREATE TABLE IF NOT EXISTS gift_cards (
  id INTEGER PRIMARY KEY,
  code TEXT UNIQUE,                        -- TABUN-XXXX-XXXX; NULL, поки не оплачено
  amount INTEGER NOT NULL,                 -- номінал, ₴
  balance INTEGER NOT NULL,                -- залишок, ₴
  order_id INTEGER NOT NULL,               -- замовлення, яким сертифікат куплено
  buyer_name TEXT, buyer_phone TEXT, buyer_email TEXT,
  to_name TEXT, from_name TEXT, message TEXT,
  recipient TEXT,                          -- e-mail або телефон одержувача (необовʼязково)
  status TEXT NOT NULL DEFAULT 'pending',  -- pending|active|used|expired|void
  void_reason TEXT,                        -- order_cancelled | payment_refunded | manual: чим анульовано (скасування можна відкотити)
  issued_at TEXT, expires_at TEXT,
  created_at TEXT NOT NULL, updated_at TEXT NOT NULL,
  CHECK (balance >= 0 AND balance <= amount)
);
CREATE INDEX IF NOT EXISTS gift_cards_order ON gift_cards(order_id);
-- Рух по балансу: списання в замовленні (amount < 0), повернення при скасуванні (amount > 0).
CREATE TABLE IF NOT EXISTS gift_card_moves (
  id INTEGER PRIMARY KEY, card_id INTEGER NOT NULL, order_id INTEGER, amount INTEGER NOT NULL,
  kind TEXT NOT NULL,                      -- redeem|refund|void|issue
  at TEXT NOT NULL, by TEXT, note TEXT
);
CREATE INDEX IF NOT EXISTS gift_card_moves_card ON gift_card_moves(card_id, id);
CREATE INDEX IF NOT EXISTS gift_card_moves_order ON gift_card_moves(order_id);
`;

let db: DatabaseSync | null = null;

export const now = () => new Date().toISOString();
export const skuOf = (slug: string, size: string) => `${slug}-${size}`;

export function getDb() {
  if (db) return db;
  mkdirSync(DATA_DIR, { recursive: true, mode: 0o700 });
  const d = new DatabaseSync(path.join(DATA_DIR, "shop.db"));
  d.exec("PRAGMA journal_mode = WAL; PRAGMA busy_timeout = 5000; PRAGMA foreign_keys = ON;");
  d.exec(SCHEMA);
  migrate(d);
  syncVariants(d);
  syncProductMeta(d);
  db = d;
  return d;
}

// Нові колонки до вже створених таблиць: CREATE TABLE IF NOT EXISTS їх не додає.
// Тільки ADD COLUMN — нічого не видаляємо й не переписуємо.
const ADD_COLUMNS: [string, string, string][] = [
  ["orders", "np_city_ref", "TEXT"],     // місто Нової пошти (Ref із довідника)
  ["orders", "np_wh_ref", "TEXT"],       // відділення / поштомат (Ref)
  ["orders", "np_doc_ref", "TEXT"],      // Ref накладної — для друку й видалення
  ["orders", "np_status", "TEXT"],       // останній статус посилки текстом
  ["orders", "np_status_code", "TEXT"],
  ["orders", "np_checked_at", "TEXT"],
  ["orders", "prepaid", "INTEGER NOT NULL DEFAULT 0"], // отримана передоплата, ₴ (для накладеного платежу — 300)
  ["login_requests", "lang", "TEXT"],
  ["variants", "restocked_at", "TEXT"],  // коли розмір знову з'явився після нуля — мітка «Знову в наявності»     // мова сторінки, з якої почали вхід: тексти бота (uk | en)
  ["orders", "gift_code", "TEXT"],        // сертифікат, яким оплачено частину замовлення
  ["orders", "gift_amount", "INTEGER NOT NULL DEFAULT 0"], // скільки списано з сертифіката, ₴ (total вже без неї)
  ["orders", "recipient_name", "TEXT"],   // отримувач — інша людина (подарунок): на нього ТТН; порожньо — отримує сам покупець
  ["orders", "recipient_phone", "TEXT"],
];
function migrate(d: DatabaseSync) {
  for (const [table, col, type] of ADD_COLUMNS) {
    const cols = d.prepare(`PRAGMA table_info(${table})`).all() as { name: string }[];
    if (!cols.some((c) => c.name === col)) d.exec(`ALTER TABLE ${table} ADD COLUMN ${col} ${type}`);
  }
}

// Нові товари з каталогу потрапляють на склад зі стартовим залишком із catalog.ts — один раз.
// Далі залишок живе тільки в базі: catalog.ts його більше не змінює.
function syncVariants(d: DatabaseSync) {
  const exists = d.prepare("SELECT 1 FROM variants WHERE sku = ?");
  const ins = d.prepare("INSERT INTO variants (sku, slug, size, on_hand, updated_at) VALUES (?, ?, ?, ?, ?)");
  const move = d.prepare("INSERT INTO stock_moves (at, sku, kind, d_on_hand, note, by) VALUES (?, ?, 'init', ?, 'стартовий залишок з каталогу', 'system')");
  d.exec("BEGIN IMMEDIATE");
  try {
    for (const p of PRODUCTS)
      for (const s of SIZES) {
        const sku = skuOf(p.slug, s);
        if (exists.get(sku)) continue;
        ins.run(sku, p.slug, s, p.stock[s], now());
        if (p.stock[s]) move.run(now(), sku, p.stock[s]);
      }
    d.exec("COMMIT");
  } catch (e) {
    d.exec("ROLLBACK");
    throw e;
  }
}

// Рядок міток для кожного товару з каталогу — один раз, далі живе тільки в базі.
// Перше заповнення (таблиця порожня): товари з isNew у catalog.ts — з'явились сьогодні (будуть новинкою
// badge_new_days днів), решта — рік тому (на старті магазину вони вже були, новинкою не рахуються).
// Товар, доданий у catalog.ts пізніше, — з'явився в день, коли його вперше побачив сервер: стає новинкою сам.
export const ymd = (d = new Date()) => d.toLocaleDateString("sv-SE", { timeZone: "Europe/Kyiv" }); // YYYY-MM-DD за Києвом
function syncProductMeta(d: DatabaseSync) {
  const first = !(d.prepare("SELECT 1 FROM product_meta LIMIT 1").get());
  const exists = d.prepare("SELECT 1 FROM product_meta WHERE slug = ?");
  const ins = d.prepare("INSERT INTO product_meta (slug, new_mode, added_at, updated_at) VALUES (?, 'auto', ?, ?)");
  const today = ymd(), yearAgo = ymd(new Date(Date.now() - 365 * 86_400_000));
  for (const p of PRODUCTS) {
    if (exists.get(p.slug)) continue;
    ins.run(p.slug, first && !p.isNew ? yearAgo : today, now());
  }
}

export function tx<T>(fn: (d: DatabaseSync) => T): T {
  const d = getDb();
  d.exec("BEGIN IMMEDIATE");
  try {
    const r = fn(d);
    d.exec("COMMIT");
    return r;
  } catch (e) {
    d.exec("ROLLBACK");
    throw e;
  }
}

export function getSetting(key: string, fallback = "") {
  const r = getDb().prepare("SELECT value FROM settings WHERE key = ?").get(key) as { value: string } | undefined;
  return r ? r.value : fallback;
}
export function setSetting(key: string, value: string) {
  getDb().prepare("INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value").run(key, value);
}
