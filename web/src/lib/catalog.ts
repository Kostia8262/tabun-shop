// Каталог тестового стенду. Ціни та залишки — умовні, поки немає складу.
// Джерело назв — лінійки зі сторінки «📌 TABUN · Референси» у Figma (24.12.2026).

export const SIZES = ["S", "M", "L", "XL", "XXL"] as const;
export type Size = (typeof SIZES)[number];

export type MotifKey = "koni" | "vovky" | "ptakhy" | "hory" | "lysytsia";
export type ModelKey = "klasychna" | "ukorochena" | "sherpa";
export type GenderKey = "zhinochi" | "cholovichi" | "uniseks";
export type DenimKey = "blakytnyi" | "syryi" | "temnyi" | "chornyi";

export const MOTIFS: Record<MotifKey, string> = {
  koni: "Коні",
  vovky: "Вовки",
  ptakhy: "Птахи",
  hory: "Гори й ліс",
  lysytsia: "Лисиця",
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
};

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
  description: string;
  images?: string[];
  model3d?: string;
  thread: string; // колір вишивки для заглушки-ілюстрації
};

const s = (S: number, M: number, L: number, XL: number, XXL: number): Record<Size, number> => ({ S, M, L, XL, XXL });

export const PRODUCTS: Product[] = [
  {
    slug: "kvitkovyi-kin",
    name: "Куртка «Квітковий кінь»",
    motif: "koni",
    embroidery: "кінь у польових квітах",
    model: "klasychna",
    gender: "zhinochi",
    denim: "syryi",
    insulated: false,
    price: 5600,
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
    thread: "#d9b77e",
  },
  { slug: "mustang", name: "Джинсова куртка «Мустанг»", motif: "koni", embroidery: "табун диких коней на спинці", model: "klasychna", gender: "zhinochi", denim: "blakytnyi", insulated: false, price: 4800, stock: s(2, 3, 2, 1, 1), isNew: true, description: "Класична джинсова куртка вестерн-крою з кокеткою та металевими кнопками. На спині — табун коней гладдю, 14 відтінків нитки від пісочного до іржавого.", thread: "#c98a5a" },
  { slug: "siryi-vovk", name: "Куртка «Сірий вовк»", motif: "vovky", embroidery: "вовк та місяць", model: "klasychna", gender: "cholovichi", denim: "temnyi", insulated: false, price: 5200, oldPrice: 6100, stock: s(0, 2, 3, 2, 1), description: "Темний денім, вовк, що виє на місяць, і сосни по низу спинки. Вишивка сірими й молочними нитками.", thread: "#c9c3b8" },
  { slug: "berkut", name: "Куртка «Беркут»", motif: "ptakhy", embroidery: "птах степу з розкритими крилами", model: "klasychna", gender: "uniseks", denim: "blakytnyi", insulated: false, price: 4950, stock: s(1, 1, 2, 2, 0), isNew: true, description: "Беркут на всю спинку, крила заходять на плечі. Вишивка теплими коричневими й золотими відтінками.", thread: "#b07a3e" },
  { slug: "karpaty", name: "Куртка «Карпати»", motif: "hory", embroidery: "гори й ліс", model: "klasychna", gender: "uniseks", denim: "temnyi", insulated: false, price: 5400, stock: s(0, 0, 0, 0, 0), description: "Карпатський хребет, смереки й туман. Гладь у зелених і сизих відтінках.", thread: "#7d8f6a" },
  { slug: "preriia", name: "Куртка «Прерія»", motif: "koni", embroidery: "коні й полин", model: "ukorochena", gender: "zhinochi", denim: "blakytnyi", insulated: false, price: 4700, stock: s(2, 2, 1, 0, 0), description: "Укорочений крій до талії. Два коні серед полину — мʼяка молочна гамма.", thread: "#e3d3b3" },
  { slug: "mustang-ukorochena", name: "Куртка «Мустанг» укорочена", motif: "koni", embroidery: "дикі коні", model: "ukorochena", gender: "zhinochi", denim: "syryi", insulated: false, price: 4400, stock: s(1, 2, 1, 1, 0), description: "Та сама вишивка табуну, укорочений крій і сірий денім.", thread: "#c98a5a" },
  { slug: "lys", name: "Куртка «Лис»", motif: "lysytsia", embroidery: "руда лисиця", model: "klasychna", gender: "zhinochi", denim: "blakytnyi", insulated: false, price: 4600, stock: s(1, 1, 1, 0, 0), description: "Руда лисиця згорнулася клубком серед трав. Яскрава теракота на блакитному денімі.", thread: "#c4622d" },
  { slug: "zymovyi-tabun", name: "Шерпа «Зимовий табун»", motif: "koni", embroidery: "коні в снігу", model: "sherpa", gender: "uniseks", denim: "temnyi", insulated: true, price: 6200, stock: s(0, 1, 2, 2, 1), isNew: true, description: "Утеплена куртка з хутряною підкладкою шерпа й комірцем. Табун у снігопаді — білі й сизі нитки.", thread: "#e9e4da" },
  { slug: "olen", name: "Куртка «Олень»", motif: "hory", embroidery: "олень у тумані", model: "klasychna", gender: "cholovichi", denim: "chornyi", insulated: false, price: 5100, stock: s(0, 1, 2, 1, 1), description: "Чорний денім, олень на галявині й туман між деревами.", thread: "#b8ad9a" },
  { slug: "oberih", name: "Куртка «Оберіг»", motif: "ptakhy", embroidery: "птахи-обереги й орнамент", model: "klasychna", gender: "zhinochi", denim: "blakytnyi", insulated: false, price: 5300, stock: s(1, 2, 2, 1, 0), description: "Пара птахів і геометричний орнамент на кокетці — червоні й чорні нитки.", thread: "#a3372a" },
  { slug: "vedmid", name: "Куртка «Ведмідь»", motif: "hory", embroidery: "ведмідь і сосни", model: "sherpa", gender: "cholovichi", denim: "temnyi", insulated: true, price: 6400, stock: s(0, 0, 1, 2, 2), description: "Утеплена шерпа. Бурий ведмідь серед сосен — гладь у коричневих тонах.", thread: "#8a5a3a" },
  { slug: "ozero", name: "Куртка «Озеро»", motif: "ptakhy", embroidery: "чаплі на озері", model: "ukorochena", gender: "zhinochi", denim: "blakytnyi", insulated: false, price: 4900, stock: s(2, 1, 1, 0, 0), description: "Дві чаплі над озером в очереті. Сизі й молочні відтінки.", thread: "#9fb4c4" },
  { slug: "nichna-vovchytsia", name: "Куртка «Нічна вовчиця»", motif: "vovky", embroidery: "вовчиця під зорями", model: "ukorochena", gender: "zhinochi", denim: "chornyi", insulated: false, price: 5000, stock: s(1, 1, 1, 1, 0), description: "Чорний денім, вовчиця під зоряним небом — срібляста нитка.", thread: "#cfd3d8" },
  { slug: "bih-tabuna", name: "Куртка «Біг табуна»", motif: "koni", embroidery: "табун у русі", model: "klasychna", gender: "cholovichi", denim: "blakytnyi", insulated: false, price: 5500, stock: s(0, 2, 2, 2, 1), description: "Пʼять коней у бігу через усю спинку та рукави.", thread: "#9a6a44" },
  { slug: "lisovyi-ptakh", name: "Куртка «Лісовий птах»", motif: "ptakhy", embroidery: "сова на гілці", model: "klasychna", gender: "uniseks", denim: "syryi", insulated: false, price: 4850, stock: s(1, 1, 1, 1, 1), description: "Сова на гілці й листя папороті. Коричневі та оливкові нитки.", thread: "#8c7a52" },
  { slug: "vovky-v-sosnakh", name: "Шерпа «Вовки в соснах»", motif: "vovky", embroidery: "зграя вовків", model: "sherpa", gender: "uniseks", denim: "temnyi", insulated: true, price: 6600, stock: s(0, 1, 1, 1, 1), description: "Утеплена шерпа, зграя вовків серед соснового лісу.", thread: "#b9b2a6" },
  { slug: "molochna-preriia", name: "Куртка «Молочна прерія»", motif: "koni", embroidery: "кінь і квіти по кокетці", model: "klasychna", gender: "zhinochi", denim: "blakytnyi", insulated: false, price: 5150, stock: s(1, 2, 1, 1, 0), description: "Світлий денім, білий кінь і дрібні польові квіти по кокетці.", thread: "#f1e8d6" },
];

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

export function totalStock(p: Product) {
  return SIZES.reduce((n, sz) => n + p.stock[sz], 0);
}

export function formatPrice(n: number) {
  return n.toLocaleString("uk-UA").replace(/\u00a0/g, " ") + " ₴";
}

export const FREE_SHIPPING_FROM = 8000;
// Оплата при отриманні — лише з передоплатою: покриває доставку туди й назад, якщо посилку не заберуть (рішення власника 24.12.2026).
export const COD_PREPAY = 300;
// Орієнтовна вартість доставки куртки (1–1,5 кг). Нова пошта — розрахунок їхнього API 24.12.2026
// для оголошеної вартості 2 500–8 000 ₴; Укрпошта — «від 50 ₴» з їхнього сайту + плата за оголошену цінність.
export const SHIP_ESTIMATE = { "np-branch": "≈ 85–130 ₴", "np-courier": "≈ 145–190 ₴", "up-branch": "від 50 ₴" } as const;
export const COD_FEE = { np: "20 ₴ + 2 % суми", up: "15 ₴ + 2 % суми" } as const;

export type SortKey = "new" | "price-asc" | "price-desc";
export const SORTS: Record<SortKey, string> = {
  new: "Спочатку нові",
  "price-asc": "Спочатку дешевші",
  "price-desc": "Спочатку дорожчі",
};

export type Filters = {
  size: Size[];
  motif: MotifKey[];
  model: ModelKey[];
  gender: GenderKey[];
  denim: DenimKey[];
  insulated: boolean;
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
    min: num("min"),
    max: num("max"),
    q: (one("q") || "").slice(0, 80).trim() || undefined,
    sort: sort in SORTS ? sort : "new",
  };
}

export function matchesQuery(p: Product, q: string) {
  const hay = `${p.name} ${p.embroidery} ${MOTIFS[p.motif]} ${MODELS[p.model]} ${DENIMS[p.denim].label}`.toLowerCase();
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
    if (f.min && p.price < f.min) return false;
    if (f.max && p.price > f.max) return false;
    if (f.q && !matchesQuery(p, f.q)) return false;
    return true;
  });
  if (f.sort === "price-asc") res = [...res].sort((a, b) => a.price - b.price);
  else if (f.sort === "price-desc") res = [...res].sort((a, b) => b.price - a.price);
  else res = [...res].sort((a, b) => Number(!!b.isNew) - Number(!!a.isNew));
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
