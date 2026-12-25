// Каталог тестового стенду. Ціни та залишки — умовні, поки немає складу.
// Джерело назв — лінійки зі сторінки «📌 TABUN · Референси» у Figma (24.12.2026).

import type { Lang } from "./i18n";

export const SIZES = ["S", "M", "L", "XL", "XXL"] as const;
export type Size = (typeof SIZES)[number];

export type MotifKey = "koni" | "vovky" | "ptakhy" | "hory" | "lysytsia" | "kvity";
export type ModelKey = "klasychna" | "ukorochena" | "sherpa";
export type GenderKey = "zhinochi" | "cholovichi" | "uniseks";
export type DenimKey = "blakytnyi" | "syryi" | "temnyi" | "chornyi" | "molochnyi";

export const MOTIFS: Record<MotifKey, string> = {
  koni: "Коні",
  vovky: "Вовки",
  ptakhy: "Птахи",
  hory: "Гори й ліс",
  lysytsia: "Лисиця",
  kvity: "Квіти",
};
export const MODELS: Record<ModelKey, string> = {
  klasychna: "Класична",
  ukorochena: "Укорочена",
  sherpa: "Шерпа",
};
export const GENDERS: Record<GenderKey, string> = {
  zhinochi: "Жіночі куртки",
  cholovichi: "Чоловічі куртки",
  uniseks: "Унісекс",
};
export const DENIMS: Record<DenimKey, { label: string; hex: string }> = {
  blakytnyi: { label: "Блакитний", hex: "#8aa3c2" },
  syryi: { label: "Сірий", hex: "#8f9399" },
  temnyi: { label: "Темно-синій", hex: "#34425e" },
  chornyi: { label: "Чорний", hex: "#2b2b2e" },
  molochnyi: { label: "Молочний", hex: "#ece4d4" },
};

// Англійські підписи фільтрів і мотивів. Українські — у MOTIFS/MODELS/GENDERS/DENIMS вище (ключі не змінювати: вони в адресах фільтрів).
export const MOTIFS_EN: Record<MotifKey, string> = { koni: "Horses", vovky: "Wolves", ptakhy: "Birds", hory: "Mountains & forest", lysytsia: "Fox", kvity: "Flowers" };
export const MODELS_EN: Record<ModelKey, string> = { klasychna: "Classic", ukorochena: "Cropped", sherpa: "Sherpa" };
export const GENDERS_EN: Record<GenderKey, string> = { zhinochi: "Women's jackets", cholovichi: "Men's jackets", uniseks: "Unisex" };
export const DENIMS_EN: Record<DenimKey, string> = { blakytnyi: "Light blue", syryi: "Grey", temnyi: "Dark navy", chornyi: "Black", molochnyi: "Cream" };

export const motifLabel = (k: MotifKey, lang: Lang) => (lang === "en" ? MOTIFS_EN[k] : MOTIFS[k]);
export const modelLabel = (k: ModelKey, lang: Lang) => (lang === "en" ? MODELS_EN[k] : MODELS[k]);
export const genderLabel = (k: GenderKey, lang: Lang) => (lang === "en" ? GENDERS_EN[k] : GENDERS[k]);
export const denimLabel = (k: DenimKey, lang: Lang) => (lang === "en" ? DENIMS_EN[k] : DENIMS[k].label);

export type Product = {
  slug: string;
  name: string;
  motif: MotifKey;
  embroidery: string;
  model: ModelKey;
  gender: GenderKey;
  denim: DenimKey;
  insulated: boolean;
  price: number;
  oldPrice?: number;
  stock: Record<Size, number>;
  isNew?: boolean;
  /** Живі мітки з адмінки (applyLiveMeta): хіт продажів, своя мітка, дата появи YYYY-MM-DD. */
  isHit?: boolean;
  label?: { uk: string; en: string };
  addedAt?: string;
  /** Живе: розмір знову з'явився за останні два тижні (мітка й фільтр «Знову в наявності»). */
  restocked?: boolean;
  description: string;
  /** Англійські тексти картки товару; без них /en показує українські. */
  en?: { name: string; embroidery: string; description: string };
  images?: string[];
  model3d?: string;
  thread: string; // колір вишивки для заглушки-ілюстрації
};

const s = (S: number, M: number, L: number, XL: number, XXL: number): Record<Size, number> => ({ S, M, L, XL, XXL });

export const PRODUCTS: Product[] = [
  {
    slug: "kvitkovyi-kin",
    name: "Куртка з бахромою «Паломіно»",
    motif: "koni",
    embroidery: "кінь у польових квітах",
    model: "klasychna",
    gender: "zhinochi",
    denim: "syryi",
    insulated: false,
    price: 5900,
    stock: s(1, 2, 2, 1, 0),
    isNew: true,
    description:
      "Сірий денім, етно-тесьма на кокетці й двоколірна бахрома — молочна та теракотова. На спині — палевий кінь гладдю в оточенні ехінацеї та ромашок. Спереду бахрома на клапанах кишень.",
    images: [
      "/products/kvitkovyi-kin/3d-back.jpg",
      "/products/kvitkovyi-kin/3d-front.jpg",
      "/products/kvitkovyi-kin/3d-q34.jpg",
      "/products/kvitkovyi-kin/3d-side.jpg",
    ],
    model3d: "/models/kvitkovyi-kin.glb",
    en: { name: "Palomino Fringe Jacket", embroidery: "a horse among wildflowers", description: "Grey denim, ethnic trim across the yoke and two-tone fringe in cream and terracotta. On the back, a palomino horse in satin stitch framed by echinacea and daisies. More fringe on the front pocket flaps." },
    thread: "#d9b77e",
  },
  {
    slug: "kviten",
    name: "Куртка з бахромою «Мавка»",
    motif: "kvity",
    embroidery: "квітуча гілка на кокетці",
    model: "klasychna",
    gender: "zhinochi",
    denim: "molochnyi",
    insulated: false,
    price: 5400,
    stock: s(1, 2, 2, 1, 0),
    isNew: true,
    description:
      "Молочний денім, тонка тесьма по кокетці й довга густа бахрома того ж кольору через усю спинку та по рукавах. Над кокеткою — квітуча польова гілка гладдю в коричневих, теракотових і іржавих нитках.",
    images: [
      "/products/kviten/3d-back.jpg",
      "/products/kviten/3d-front.jpg",
      "/products/kviten/3d-q34.jpg",
      "/products/kviten/3d-side.jpg",
    ],
    model3d: "/models/kviten.glb",
    en: { name: "Mavka Fringe Jacket", embroidery: "a blossoming branch on the yoke", description: "Cream denim, a thin braided trim along the yoke and long, dense fringe in the same shade across the whole back and down the sleeves. Above the yoke, a blossoming wild branch in satin stitch in brown, terracotta and rust thread." },
    thread: "#a8573a",
  },
  { slug: "mustang", name: "Джинсова куртка «Мустанг»", motif: "koni", embroidery: "табун диких коней на спинці", model: "klasychna", gender: "zhinochi", denim: "blakytnyi", insulated: false, price: 4800, stock: s(2, 3, 2, 1, 1), isNew: true, description: "Класична джинсова куртка вестерн-крою з кокеткою та металевими кнопками. На спині — табун коней гладдю, 14 відтінків нитки від пісочного до іржавого.", en: { name: "Mustang Denim Jacket", embroidery: "a herd of wild horses across the back", description: "A classic western-cut denim jacket with a yoke and metal buttons. On the back, a herd of horses in satin stitch — 14 thread shades from sand to rust." }, thread: "#c98a5a" },
  { slug: "siryi-vovk", name: "Куртка «Сірий вовк»", motif: "vovky", embroidery: "вовк та місяць", model: "klasychna", gender: "cholovichi", denim: "temnyi", insulated: false, price: 5200, stock: s(0, 2, 3, 2, 1), description: "Темний денім, вовк, що виє на місяць, і сосни по низу спинки. Вишивка сірими й молочними нитками.", en: { name: "Grey Wolf Jacket", embroidery: "a wolf and the moon", description: "Dark denim, a wolf howling at the moon and pines along the bottom of the back. Embroidered in grey and cream thread." }, thread: "#c9c3b8" },
  { slug: "berkut", name: "Куртка «Беркут»", motif: "ptakhy", embroidery: "птах степу з розкритими крилами", model: "klasychna", gender: "uniseks", denim: "blakytnyi", insulated: false, price: 4950, stock: s(1, 1, 2, 2, 0), isNew: true, description: "Беркут на всю спинку, крила заходять на плечі. Вишивка теплими коричневими й золотими відтінками.", en: { name: "Golden Eagle Jacket", embroidery: "a steppe bird with its wings spread", description: "A golden eagle across the whole back, its wings reaching onto the shoulders. Embroidered in warm browns and golds." }, thread: "#b07a3e" },
  { slug: "karpaty", name: "Куртка «Карпати»", motif: "hory", embroidery: "гори й ліс", model: "klasychna", gender: "uniseks", denim: "temnyi", insulated: false, price: 5400, stock: s(0, 0, 0, 0, 0), description: "Карпатський хребет, смереки й туман. Гладь у зелених і сизих відтінках.", en: { name: "Carpathians Jacket", embroidery: "mountains and forest", description: "The Carpathian ridge, spruces and mist. Satin stitch in greens and blue-greys." }, thread: "#7d8f6a" },
  { slug: "preriia", name: "Куртка «Прерія»", motif: "koni", embroidery: "коні й полин", model: "ukorochena", gender: "zhinochi", denim: "blakytnyi", insulated: false, price: 4700, stock: s(2, 2, 1, 0, 0), description: "Укорочений крій до талії. Два коні серед полину — мʼяка молочна гамма.", en: { name: "Prairie Jacket", embroidery: "horses and wormwood", description: "Cropped to the waist. Two horses among the wormwood in a soft cream palette." }, thread: "#e3d3b3" },
  { slug: "mustang-ukorochena", name: "Куртка «Мустанг» укорочена", motif: "koni", embroidery: "дикі коні", model: "ukorochena", gender: "zhinochi", denim: "syryi", insulated: false, price: 4400, stock: s(1, 2, 1, 1, 0), description: "Та сама вишивка табуну, укорочений крій і сірий денім.", en: { name: "Mustang Cropped Jacket", embroidery: "wild horses", description: "The same herd embroidery with a cropped cut and grey denim." }, thread: "#c98a5a" },
  { slug: "lys", name: "Куртка «Лис»", motif: "lysytsia", embroidery: "руда лисиця", model: "klasychna", gender: "zhinochi", denim: "blakytnyi", insulated: false, price: 4600, stock: s(1, 1, 1, 0, 0), description: "Руда лисиця згорнулася клубком серед трав. Яскрава теракота на блакитному денімі.", en: { name: "Fox Jacket", embroidery: "a red fox", description: "A red fox curled up in the grass. Bright terracotta on light blue denim." }, thread: "#c4622d" },
  { slug: "zymovyi-tabun", name: "Шерпа «Зимовий табун»", motif: "koni", embroidery: "коні в снігу", model: "sherpa", gender: "uniseks", denim: "temnyi", insulated: true, price: 6200, stock: s(0, 1, 2, 2, 1), isNew: true, description: "Утеплена куртка з хутряною підкладкою шерпа й комірцем. Табун у снігопаді — білі й сизі нитки.", en: { name: "Winter Herd Sherpa", embroidery: "horses in the snow", description: "An insulated jacket with a sherpa lining and collar. A herd in falling snow — white and blue-grey thread." }, thread: "#e9e4da" },
  { slug: "olen", name: "Куртка «Олень»", motif: "hory", embroidery: "олень у тумані", model: "klasychna", gender: "cholovichi", denim: "chornyi", insulated: false, price: 5100, stock: s(0, 1, 2, 1, 1), description: "Чорний денім, олень на галявині й туман між деревами.", en: { name: "Deer Jacket", embroidery: "a deer in the mist", description: "Black denim, a deer in a clearing and mist between the trees." }, thread: "#b8ad9a" },
  { slug: "oberih", name: "Куртка «Оберіг»", motif: "ptakhy", embroidery: "птахи-обереги й орнамент", model: "klasychna", gender: "zhinochi", denim: "blakytnyi", insulated: false, price: 5300, stock: s(1, 2, 2, 1, 0), description: "Пара птахів і геометричний орнамент на кокетці — червоні й чорні нитки.", en: { name: "Talisman Jacket", embroidery: "guardian birds and an ornament", description: "A pair of birds and a geometric ornament on the yoke — red and black thread." }, thread: "#a3372a" },
  { slug: "vedmid", name: "Куртка «Ведмідь»", motif: "hory", embroidery: "ведмідь і сосни", model: "sherpa", gender: "cholovichi", denim: "temnyi", insulated: true, price: 6400, stock: s(0, 0, 1, 2, 2), description: "Утеплена шерпа. Бурий ведмідь серед сосен — гладь у коричневих тонах.", en: { name: "Bear Jacket", embroidery: "a bear and pines", description: "Insulated sherpa. A brown bear among the pines — satin stitch in shades of brown." }, thread: "#8a5a3a" },
  { slug: "ozero", name: "Куртка «Озеро»", motif: "ptakhy", embroidery: "чаплі на озері", model: "ukorochena", gender: "zhinochi", denim: "blakytnyi", insulated: false, price: 4900, stock: s(2, 1, 1, 0, 0), description: "Дві чаплі над озером в очереті. Сизі й молочні відтінки.", en: { name: "Lake Jacket", embroidery: "herons on a lake", description: "Two herons over a lake in the reeds. Blue-grey and cream shades." }, thread: "#9fb4c4" },
  { slug: "nichna-vovchytsia", name: "Куртка «Нічна вовчиця»", motif: "vovky", embroidery: "вовчиця під зорями", model: "ukorochena", gender: "zhinochi", denim: "chornyi", insulated: false, price: 5000, stock: s(1, 1, 1, 1, 0), description: "Чорний денім, вовчиця під зоряним небом — срібляста нитка.", en: { name: "Night She-Wolf Jacket", embroidery: "a she-wolf under the stars", description: "Black denim, a she-wolf under a starry sky — silvery thread." }, thread: "#cfd3d8" },
  { slug: "bih-tabuna", name: "Куртка «Біг табуна»", motif: "koni", embroidery: "табун у русі", model: "klasychna", gender: "cholovichi", denim: "blakytnyi", insulated: false, price: 5500, stock: s(0, 2, 2, 2, 1), description: "Пʼять коней у бігу через усю спинку та рукави.", en: { name: "Running Herd Jacket", embroidery: "a herd on the run", description: "Five galloping horses across the whole back and the sleeves." }, thread: "#9a6a44" },
  { slug: "lisovyi-ptakh", name: "Куртка «Лісовий птах»", motif: "ptakhy", embroidery: "сова на гілці", model: "klasychna", gender: "uniseks", denim: "syryi", insulated: false, price: 4850, stock: s(1, 1, 1, 1, 1), description: "Сова на гілці й листя папороті. Коричневі та оливкові нитки.", en: { name: "Forest Bird Jacket", embroidery: "an owl on a branch", description: "An owl on a branch among fern leaves. Brown and olive thread." }, thread: "#8c7a52" },
  { slug: "vovky-v-sosnakh", name: "Шерпа «Вовки в соснах»", motif: "vovky", embroidery: "зграя вовків", model: "sherpa", gender: "uniseks", denim: "temnyi", insulated: true, price: 6600, stock: s(0, 1, 1, 1, 1), description: "Утеплена шерпа, зграя вовків серед соснового лісу.", en: { name: "Wolves in the Pines Sherpa", embroidery: "a pack of wolves", description: "Insulated sherpa with a pack of wolves in a pine forest." }, thread: "#b9b2a6" },
  { slug: "molochna-preriia", name: "Куртка «Молочна прерія»", motif: "koni", embroidery: "кінь і квіти по кокетці", model: "klasychna", gender: "zhinochi", denim: "blakytnyi", insulated: false, price: 5150, stock: s(1, 2, 1, 1, 0), description: "Світлий денім, білий кінь і дрібні польові квіти по кокетці.", en: { name: "Cream Prairie Jacket", embroidery: "a horse and flowers across the yoke", description: "Light denim, a white horse and small wildflowers across the yoke." }, thread: "#f1e8d6" },
];

/** Назва, вишивка й опис товару потрібною мовою. */
export function ptext(p: Product, lang: Lang) {
  return lang === "en" && p.en ? p.en : { name: p.name, embroidery: p.embroidery, description: p.description };
}

export function getProduct(slug: string) {
  return PRODUCTS.find((p) => p.slug === slug);
}

// Живі залишки зі складу (GET /api/stock) замінюють стартові числа з каталогу. Викликає StoreProvider у браузері.
export function applyLiveStock(map: Record<string, number>) {
  for (const p of PRODUCTS)
    for (const sz of SIZES) {
      const v = map[`${p.slug}-${sz}`];
      if (typeof v === "number" && Number.isFinite(v)) p.stock[sz] = Math.max(0, v);
    }
}

/** Загальні перемикачі міток з адмінки; до відповіді /api/stock — типові. */
export const BADGE_FLAGS = { last: true };

type LiveMetaIn = { price?: unknown; oldPrice?: unknown; isNew?: unknown; isHit?: unknown; addedAt?: unknown; restocked?: unknown; label?: { uk?: unknown; en?: unknown } | null };
const str20 = (v: unknown) => (typeof v === "string" ? v.slice(0, 20) : "");

// Живі ціни й мітки (GET /api/stock → meta): акційна ціна, новинка, хіт, своя мітка — те, що виставлено в адмінці.
// Як і applyLiveStock, міняє PRODUCTS лише в браузері; на сервері PRODUCTS не чіпаємо.
export function applyLiveMeta(meta: Record<string, LiveMetaIn>, flags?: { last?: unknown }) {
  for (const p of PRODUCTS) {
    const m = meta?.[p.slug];
    if (!m || typeof m !== "object") continue;
    if (typeof m.price === "number" && Number.isFinite(m.price) && m.price > 0) p.price = m.price;
    if (typeof m.oldPrice === "number" && Number.isFinite(m.oldPrice) && m.oldPrice > p.price) p.oldPrice = m.oldPrice;
    else delete p.oldPrice;
    p.isNew = m.isNew === true;
    p.isHit = m.isHit === true;
    p.restocked = m.restocked === true;
    if (typeof m.addedAt === "string") p.addedAt = m.addedAt;
    const uk = str20(m.label?.uk), en = str20(m.label?.en);
    if (uk || en) p.label = { uk: uk || en, en: en || uk };
    else delete p.label;
  }
  if (flags && typeof flags.last === "boolean") BADGE_FLAGS.last = flags.last;
}

export function totalStock(p: Product) {
  return SIZES.reduce((n, sz) => n + p.stock[sz], 0);
}

export function formatPrice(n: number) {
  return n.toLocaleString("uk-UA").replace(/\u00a0/g, " ") + " ₴";
}

export const FREE_SHIPPING_FROM = 8000;
// Оплата при отриманні — лише з передоплатою: покриває доставку туди й назад, якщо посилку не заберуть (рішення власника 24.12.2026).
export const COD_PREPAY = 300;
// Строк обміну й повернення готової куртки, днів з дня отримання посилки (сторінка returns, оферта).
export const RETURN_DAYS = 14;
// Орієнтовна вартість доставки куртки (1–1,5 кг). Нова пошта — розрахунок їхнього API 24.12.2026
// для оголошеної вартості 2 500–8 000 ₴; Укрпошта — «від 50 ₴» з їхнього сайту + плата за оголошену цінність.
export const SHIP_ESTIMATE = { "np-branch": "≈ 85–130 ₴", "np-courier": "≈ 145–190 ₴", "up-branch": "від 50 ₴" } as const;
export const COD_FEE = { np: "20 ₴ + 2 % суми", up: "15 ₴ + 2 % суми" } as const;
export const SHIP_ESTIMATE_EN = { "np-branch": "≈ 85–130 ₴", "np-courier": "≈ 145–190 ₴", "up-branch": "from 50 ₴" } as const;
export const COD_FEE_EN = { np: "20 ₴ + 2% of the amount", up: "15 ₴ + 2% of the amount" } as const;

export type SortKey = "new" | "price-asc" | "price-desc";
export const SORTS: Record<SortKey, string> = {
  new: "Спочатку нові",
  "price-asc": "Спочатку дешевші",
  "price-desc": "Спочатку дорожчі",
};
export const SORTS_EN: Record<SortKey, string> = { new: "Newest first", "price-asc": "Price: low to high", "price-desc": "Price: high to low" };

export type Filters = {
  size: Size[];
  motif: MotifKey[];
  model: ModelKey[];
  gender: GenderKey[];
  denim: DenimKey[];
  insulated: boolean;
  restocked: boolean;
  min?: number;
  max?: number;
  q?: string;
  sort: SortKey;
};

const list = <T extends string>(v: string | string[] | undefined, allowed: readonly T[]): T[] => {
  const arr = Array.isArray(v) ? v : v ? v.split(",") : [];
  return arr.filter((x): x is T => (allowed as readonly string[]).includes(x));
};

export function parseFilters(sp: Record<string, string | string[] | undefined>): Filters {
  const one = (k: string) => (Array.isArray(sp[k]) ? (sp[k] as string[])[0] : (sp[k] as string | undefined));
  const num = (k: string) => {
    const n = Number(one(k));
    return Number.isFinite(n) && n > 0 ? n : undefined;
  };
  const sort = one("sort") as SortKey;
  return {
    size: list(sp.size, SIZES),
    motif: list(sp.motif, Object.keys(MOTIFS) as MotifKey[]),
    model: list(sp.model, Object.keys(MODELS) as ModelKey[]),
    gender: list(sp.gender, Object.keys(GENDERS) as GenderKey[]),
    denim: list(sp.denim, Object.keys(DENIMS) as DenimKey[]),
    insulated: one("insulated") === "1",
    restocked: one("restocked") === "1",
    min: num("min"),
    max: num("max"),
    q: (one("q") || "").slice(0, 80).trim() || undefined,
    sort: sort in SORTS ? sort : "new",
  };
}

export function matchesQuery(p: Product, q: string) {
  const hay = `${p.name} ${p.embroidery} ${MOTIFS[p.motif]} ${MODELS[p.model]} ${DENIMS[p.denim].label} ${p.en ? `${p.en.name} ${p.en.embroidery}` : ""} ${MOTIFS_EN[p.motif]} ${MODELS_EN[p.model]} ${DENIMS_EN[p.denim]}`.toLowerCase();
  return q
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .every((w) => {
      const t = w.replace(/[«»"]/g, "");
      // грубе відсікання закінчень: «кінь» → «кон», «вовки» → «вовк», «птах» → «птах»
      const stems = [t, t.length > 4 ? t.slice(0, -1) : t];
      if (/^(кін|кон)/.test(t)) stems.push("кон", "кін");
      return stems.some((x) => x && hay.includes(x));
    });
}

export function applyFilters(f: Filters, ignore?: keyof Filters) {
  let res = PRODUCTS.filter((p) => {
    if (ignore !== "size" && f.size.length && !f.size.some((sz) => p.stock[sz] > 0)) return false;
    if (ignore !== "motif" && f.motif.length && !f.motif.includes(p.motif)) return false;
    if (ignore !== "model" && f.model.length && !f.model.includes(p.model)) return false;
    if (ignore !== "gender" && f.gender.length && !f.gender.includes(p.gender)) return false;
    if (ignore !== "denim" && f.denim.length && !f.denim.includes(p.denim)) return false;
    if (ignore !== "insulated" && f.insulated && !p.insulated) return false;
    if (ignore !== "restocked" && f.restocked && !p.restocked) return false;
    if (f.min && p.price < f.min) return false;
    if (f.max && p.price > f.max) return false;
    if (f.q && !matchesQuery(p, f.q)) return false;
    return true;
  });
  if (f.sort === "price-asc") res = [...res].sort((a, b) => a.price - b.price);
  else if (f.sort === "price-desc") res = [...res].sort((a, b) => b.price - a.price);
  else res = [...res].sort((a, b) => Number(!!b.isNew) - Number(!!a.isNew) || (b.addedAt ?? "").localeCompare(a.addedAt ?? ""));
  return res;
}

export function countBy<K extends string>(f: Filters, key: "motif" | "model" | "gender" | "denim", value: K) {
  return applyFilters(f, key).filter((p) => (p as unknown as Record<string, string>)[key] === value).length;
}

export function countSize(f: Filters, sz: Size) {
  return applyFilters(f, "size").filter((p) => p.stock[sz] > 0).length;
}

// Таблиця розмірів: розмір, UA, обхват грудей, довжина спинки, довжина рукава (см).
export const SIZE_TABLE = [
  ["S", "44", "96–100", "60", "62"],
  ["M", "46", "100–104", "61", "63"],
  ["L", "48", "104–108", "62", "64"],
  ["XL", "50", "108–112", "63", "65"],
  ["XXL", "52", "112–116", "64", "66"],
];
