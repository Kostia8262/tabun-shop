// Конструктор курток — схема варіанта. Модуль самодостатній: lib/designer, components/designer,
// api/admin/designer, media/designer, admin/(panel)/designer. Щоб винести окремо — скопіювати ці папки
// (див. lib/designer/README.md). Тут немає імпортів з решти магазину.

export const PART_IDS = [
  "frontL", "frontR", "back",            // основа: полички й спинка
  "yokeFrontL", "yokeFrontR", "yokeBack", // кокетка
  "sleeveL", "sleeveR",                   // рукави
  "insertL", "insertR",                   // вставки рукавів (верх рукава)
  "cuffL", "cuffR",                       // манжети
  "collar", "placket", "waistband",       // комір, планка, пояс
  "pocketL", "pocketR",                   // клапани кишень під кокеткою
  "chestL", "chestR",                     // нагрудні кишені на кокетці (за замовчуванням прибрані)
  "sideL", "sideR",                       // бічні кишені внизу, з листочкою (за замовчуванням прибрані)
] as const;
export type PartId = (typeof PART_IDS)[number];

// Від чого деталь бере колір, поки їй не задано свій: «основа» чи «оздоблення».
export const PART_META: Record<PartId, { label: string; group: "base" | "trim"; pair?: PartId }> = {
  frontL: { label: "Поличка ліва", group: "base", pair: "frontR" },
  frontR: { label: "Поличка права", group: "base", pair: "frontL" },
  back: { label: "Спинка", group: "base" },
  sleeveL: { label: "Рукав лівий", group: "base", pair: "sleeveR" },
  sleeveR: { label: "Рукав правий", group: "base", pair: "sleeveL" },
  insertL: { label: "Вставка рукава ліва", group: "base", pair: "insertR" },
  insertR: { label: "Вставка рукава права", group: "base", pair: "insertL" },
  yokeFrontL: { label: "Кокетка перед ліва", group: "trim", pair: "yokeFrontR" },
  yokeFrontR: { label: "Кокетка перед права", group: "trim", pair: "yokeFrontL" },
  yokeBack: { label: "Кокетка спинки", group: "trim" },
  cuffL: { label: "Манжета ліва", group: "trim", pair: "cuffR" },
  cuffR: { label: "Манжета права", group: "trim", pair: "cuffL" },
  collar: { label: "Комір", group: "trim" },
  placket: { label: "Планка", group: "trim" },
  waistband: { label: "Пояс", group: "trim" },
  pocketL: { label: "Клапан кишені лівий", group: "trim", pair: "pocketR" },
  pocketR: { label: "Клапан кишені правий", group: "trim", pair: "pocketL" },
  chestL: { label: "Нагрудна кишеня ліва", group: "base", pair: "chestR" },
  chestR: { label: "Нагрудна кишеня права", group: "base", pair: "chestL" },
  sideL: { label: "Бічна кишеня ліва", group: "trim", pair: "sideR" },
  sideR: { label: "Бічна кишеня права", group: "trim", pair: "sideL" },
};

export type ImageFit = "tile" | "fit";
export type PartCfg = {
  color: string | null;   // null — бере колір групи (основа / оздоблення)
  image: string | null;   // /media/designer/<uuid>.webp
  fit: ImageFit;          // плиткою чи на всю деталь
  scale: number;          // розмір плитки, см
  tint: boolean;          // фарбувати картинку кольором деталі
  hidden: boolean;        // деталь прибрана (лише для знімних — HIDEABLE)
};
// Деталі, які можна прибрати й повернути.
export const HIDEABLE: readonly PartId[] = [
  "collar", "placket", "waistband", "pocketL", "pocketR", "cuffL", "cuffR", "insertL", "insertR", "chestL", "chestR", "sideL", "sideR",
];
// Деталі, яких на базовій куртці немає: додаються з розділу «Деталі».
export const HIDDEN_BY_DEFAULT: readonly PartId[] = ["chestL", "chestR", "sideL", "sideR"];
// Набори кишень для швидкого вибору.
export const POCKET_SETS: { label: string; parts: [PartId, PartId] }[] = [
  { label: "Клапани під кокеткою", parts: ["pocketL", "pocketR"] },
  { label: "Нагрудні на кокетці", parts: ["chestL", "chestR"] },
  { label: "Бічні внизу", parts: ["sideL", "sideR"] },
];

// Бахрома — окремі шматки: спинка, дві полички, два рукави.
export const FRINGE_IDS = ["back", "frontL", "frontR", "sleeveL", "sleeveR"] as const;
export type FringeId = (typeof FRINGE_IDS)[number];
export const FRINGE_META: Record<FringeId, { label: string; pair?: FringeId }> = {
  back: { label: "Спинка" },
  frontL: { label: "Перед лівий", pair: "frontR" },
  frontR: { label: "Перед правий", pair: "frontL" },
  sleeveL: { label: "Рукав лівий", pair: "sleeveR" },
  sleeveR: { label: "Рукав правий", pair: "sleeveL" },
};
export type FringePart = { on: boolean; color: string; color2: string | null; length: number; density: number };

// Фурнітура: кожна група ґудзиків — окремий предмет, який можна прибрати й повернути.
export const HARDWARE_IDS = ["placket", "pocketL", "pocketR", "chestL", "chestR", "cuffL", "cuffR"] as const;
export type HardwareId = (typeof HARDWARE_IDS)[number];
export const HARDWARE_META: Record<HardwareId, { label: string; pair?: HardwareId }> = {
  placket: { label: "Застібка планки" },
  pocketL: { label: "Ґудзик кишені лівий", pair: "pocketR" },
  pocketR: { label: "Ґудзик кишені правий", pair: "pocketL" },
  chestL: { label: "Ґудзик нагрудної лівий", pair: "chestR" },
  chestR: { label: "Ґудзик нагрудної правий", pair: "chestL" },
  cuffL: { label: "Ґудзик манжети лівий", pair: "cuffR" },
  cuffR: { label: "Ґудзик манжети правий", pair: "cuffL" },
};
export const BUTTON_STYLES = ["metal", "snap", "pearl", "wood", "horn", "concho"] as const;
export type ButtonStyle = (typeof BUTTON_STYLES)[number];
export const BUTTON_LABELS: Record<ButtonStyle, string> = {
  metal: "Джинсовий металевий", snap: "Кнопка металева", pearl: "Перламутрова кнопка", wood: "Дерев'яний", horn: "Роговий", concho: "Конхо (декоративний)",
};
export type Closure = "buttons" | "zipper";
// Колір, який підставляється, коли вибирають тип ґудзика.
export const BUTTON_DEFAULT_COLOR: Record<ButtonStyle, string> = {
  metal: "#b9b2a6", snap: "#c9c5bd", pearl: "#f1ece2", wood: "#8a5a34", horn: "#3b2a20", concho: "#c0b8a8",
};
export type HardwareItem = { on: boolean; color: string };
export type HardwareCfg = { style: ButtonStyle; closure: Closure; zipperColor: string; items: Record<HardwareId, HardwareItem> };

export const MOTIF_KEYS = ["koni", "vovky", "ptakhy", "hory", "lysytsia", "kvity"] as const;
export type MotifKey = (typeof MOTIF_KEYS)[number];
// Мотиви з готовою вишитою картинкою (public/designer/motifs). Решта — силуети, що фарбуються кольорами ниток.
export const MOTIF_IMAGES: Partial<Record<MotifKey, string>> = { koni: "/designer/motifs/kin-palomino.webp" };
export const MOTIF_LABELS: Record<MotifKey, string> = { koni: "Кінь у квітах", vovky: "Вовк", ptakhy: "Птах", hory: "Гори", lysytsia: "Лисиця", kvity: "Квіти" };

export type Surface = "body" | "sleeveL" | "sleeveR";
export type ColorMode = "original" | "mono" | "three";
export type EmbroideryLayer = {
  id: string;
  motif: MotifKey | "image";
  image: string | null;
  colorMode: ColorMode;   // для мотиву: mono / three; для картинки ще й original
  colors: [string, string, string];
  surface: Surface;
  a: number;              // body: кут навколо тулуба (рад, 0 — центр переду, π — центр спини); рукав: відстань від плеча, м
  b: number;              // body: висота, м; рукав: кут навколо рукава, рад
  size: number;           // ширина, см
  rotation: number;       // градуси
  satin: boolean;         // штрихи «гладді» поверх
};

export type FringeCfg = { on: boolean; parts: Record<FringeId, FringePart> };
export type TapeCfg = { on: boolean; image: string | null; color: string; width: number; repeat: number };
export type LiningCfg = { type: "none" | "fur" | "fabric"; color: string; furCollar: boolean };

export type DesignConfig = {
  v: 1;
  base: string;
  trim: string;
  symmetric: boolean;
  parts: Record<PartId, PartCfg>;
  tape: TapeCfg;
  fringe: FringeCfg;
  lining: LiningCfg;
  stitch: { on: boolean; color: string };
  hardware: HardwareCfg;
  embroidery: EmbroideryLayer[];
};

export const emptyPart = (id?: PartId): PartCfg => ({ color: null, image: null, fit: "tile", scale: 10, tint: false, hidden: !!id && HIDDEN_BY_DEFAULT.includes(id) });

export function fringeParts(p: FringePart, on: Partial<Record<FringeId, boolean>> = {}) {
  return Object.fromEntries(FRINGE_IDS.map((id) => [id, { ...p, on: on[id] ?? p.on }])) as Record<FringeId, FringePart>;
}
export function hardwareOf(color: string, style: ButtonStyle = "metal"): HardwareCfg {
  return { style, closure: "buttons", zipperColor: "#3a3a3d", items: Object.fromEntries(HARDWARE_IDS.map((id) => [id, { on: true, color }])) as Record<HardwareId, HardwareItem> };
}

let seq = 0;
export const layerId = () => `l${Date.now().toString(36)}${(seq++).toString(36)}`;

// Основа — «Квітковий кінь» (Паломіно): сірий денім, етно-стрічка на кокетці, двоколірна бахрома, палевий кінь у квітах.
export function horseJacket(): DesignConfig {
  const parts = Object.fromEntries(PART_IDS.map((id) => [id, emptyPart(id)])) as Record<PartId, PartCfg>;
  return {
    v: 1,
    base: "#6f7378",
    trim: "#5f6368",
    symmetric: true,
    parts,
    tape: { on: true, image: null, color: "#b4442c", width: 3, repeat: 6 },
    fringe: { on: true, parts: fringeParts({ on: true, color: "#eee6d6", color2: "#b8613c", length: 12, density: 70 }, { sleeveL: false, sleeveR: false }) },
    lining: { type: "none", color: "#e9e1d2", furCollar: false },
    stitch: { on: true, color: "#c98a3a" },
    hardware: hardwareOf("#b9b2a6"),
    embroidery: [
      { id: "horse", motif: "koni", image: null, colorMode: "original", colors: ["#d9a55a", "#6b4024", "#f3e7cf"], surface: "body", a: Math.PI, b: 0.14, size: 23, rotation: 0, satin: false },
    ],
  };
}

export const newLayer = (surface: Surface = "body"): EmbroideryLayer => ({
  id: layerId(), motif: "koni", image: null, colorMode: "original", colors: ["#e2c79a", "#4a2f1f", "#f6ecd8"],
  surface, a: surface === "body" ? Math.PI : 0.18, b: surface === "body" ? 0.3 : Math.PI / 2, size: surface === "body" ? 16 : 7, rotation: 0, satin: true,
});

// ——— Перевірка: однакова на клієнті (завантаження) і на сервері (збереження). Усе зайве відкидається, числа — у межах.
const HEX = /^#[0-9a-f]{6}$/i;
export const MEDIA_RE = /^\/media\/designer\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.webp$/;
const col = (v: unknown, d: string) => (typeof v === "string" && HEX.test(v) ? v.toLowerCase() : d);
const colN = (v: unknown) => (typeof v === "string" && HEX.test(v) ? v.toLowerCase() : null);
const img = (v: unknown) => (typeof v === "string" && MEDIA_RE.test(v) ? v : null);
const num = (v: unknown, min: number, max: number, d: number) => {
  const x = typeof v === "number" ? v : Number(v);
  return Number.isFinite(x) ? Math.min(max, Math.max(min, x)) : d;
};
const bool = (v: unknown, d: boolean) => (typeof v === "boolean" ? v : d);
const pick = <T extends string>(v: unknown, list: readonly T[], d: T): T => (list.includes(v as T) ? (v as T) : d);
const obj = (v: unknown): Record<string, unknown> => (v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : {});

export function sanitize(input: unknown): DesignConfig {
  const d = horseJacket();
  const x = obj(input);
  const parts = {} as Record<PartId, PartCfg>;
  const px = obj(x.parts);
  for (const id of PART_IDS) {
    const p = obj(px[id]);
    parts[id] = { color: colN(p.color), image: img(p.image), fit: pick(p.fit, ["tile", "fit"] as const, "tile"), scale: num(p.scale, 2, 60, 10), tint: bool(p.tint, false), hidden: HIDEABLE.includes(id) && bool(p.hidden, HIDDEN_BY_DEFAULT.includes(id)) };
  }
  const t = obj(x.tape), f = obj(x.fringe), l = obj(x.lining), s = obj(x.stitch), h = obj(x.hardware);
  // Бахрома: новий вигляд — по шматках; старі варіанти (одна бахрома з прапорцями back/front/sleeves) розкладаються на шматки.
  const fp = obj(f.parts);
  const oldOn: Record<FringeId, boolean> = { back: bool(f.back, true), frontL: bool(f.front, true), frontR: bool(f.front, true), sleeveL: bool(f.sleeves, false), sleeveR: bool(f.sleeves, false) };
  const fringe = {} as Record<FringeId, FringePart>;
  for (const id of FRINGE_IDS) {
    const q = f.parts ? obj(fp[id]) : f, dp = d.fringe.parts[id];
    fringe[id] = {
      on: f.parts ? bool(q.on, dp.on) : oldOn[id], color: col(q.color, dp.color), color2: q.color2 === undefined ? dp.color2 : colN(q.color2),
      length: num(q.length, 3, 30, dp.length), density: num(q.density, 10, 140, dp.density),
    };
  }
  // Фурнітура: старі варіанти мали один колір ґудзиків — він іде на всі предмети.
  const hi = obj(h.items), oldBtn = col(x.buttons, "#b9b2a6");
  const items = {} as Record<HardwareId, HardwareItem>;
  for (const id of HARDWARE_IDS) { const it = obj(hi[id]); items[id] = { on: bool(it.on, true), color: col(it.color, oldBtn) }; }
  const layers = Array.isArray(x.embroidery) ? x.embroidery.slice(0, 12) : d.embroidery;
  return {
    v: 1,
    base: col(x.base, d.base),
    trim: col(x.trim, d.trim),
    symmetric: bool(x.symmetric, true),
    parts,
    tape: { on: bool(t.on, d.tape.on), image: img(t.image), color: col(t.color, d.tape.color), width: num(t.width, 1, 8, d.tape.width), repeat: num(t.repeat, 2, 30, d.tape.repeat) },
    fringe: { on: bool(f.on, d.fringe.on), parts: fringe },
    lining: { type: pick(l.type, ["none", "fur", "fabric"] as const, "none"), color: col(l.color, d.lining.color), furCollar: bool(l.furCollar, false) },
    stitch: { on: bool(s.on, true), color: col(s.color, d.stitch.color) },
    hardware: {
      style: pick(h.style, BUTTON_STYLES, "metal"), closure: pick(h.closure, ["buttons", "zipper"] as const, "buttons"),
      zipperColor: col(h.zipperColor, "#3a3a3d"), items,
    },
    embroidery: layers.map((raw, i) => {
      const e = obj(raw);
      const surface = pick(e.surface, ["body", "sleeveL", "sleeveR"] as const, "body");
      const c = Array.isArray(e.colors) ? e.colors : [];
      return {
        id: typeof e.id === "string" && /^[a-z0-9]{1,24}$/i.test(e.id) ? e.id : `l${i}`,
        motif: pick(e.motif, [...MOTIF_KEYS, "image"] as const, "koni"),
        image: img(e.image),
        colorMode: pick(e.colorMode, ["original", "mono", "three"] as const, "three"),
        colors: [col(c[0], "#e2c79a"), col(c[1], "#4a2f1f"), col(c[2], "#f6ecd8")] as [string, string, string],
        surface,
        a: surface === "body" ? num(e.a, -Math.PI, Math.PI * 3, Math.PI) : num(e.a, 0, 0.6, 0.18),
        b: surface === "body" ? num(e.b, 0.02, 0.62, 0.3) : num(e.b, -Math.PI * 2, Math.PI * 2, Math.PI / 2),
        size: num(e.size, 2, 50, 16),
        rotation: num(e.rotation, -180, 180, 0),
        satin: bool(e.satin, true),
      };
    }),
  };
}

// Усі картинки, на які посилається варіант, — щоб сервер віддавав лише їх.
export function imagesOf(c: DesignConfig): string[] {
  const out = [c.tape.image, ...PART_IDS.map((id) => c.parts[id].image), ...c.embroidery.map((e) => e.image)];
  return out.filter((v): v is string => !!v);
}
