// Процедурні текстури конструктора: усе малюється на canvas, без файлів.
// Текстури тканин — світлі (≈ 200–255), щоб колір матеріалу множився на них і лишався тим, що обрали в палітрі.
import { MOTIF_IMAGES, type ColorMode, type EmbroideryLayer, type MotifKey } from "@/lib/designer/schema";

const canvas = (w: number, h = w) => {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return [c, c.getContext("2d")!] as const;
};

// Псевдовипадковість із зерном: однакова картинка при кожному перемальовуванні.
function rng(seed: number) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

// Денім: діагональна саржа 3/1 + легка нерівність нитки.
export function denimCanvas() {
  const N = 256;
  const [c, g] = canvas(N);
  g.fillStyle = "#e6e6e6";
  g.fillRect(0, 0, N, N);
  const r = rng(7);
  const img = g.getImageData(0, 0, N, N);
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      const twill = ((x + y) % 4) < 1 ? 1 : 0; // світла діагональ
      const slub = Math.sin(y * 0.21 + Math.sin(x * 0.05) * 2) * 6;
      const v = 214 + twill * 36 + slub + (r() - 0.5) * 18;
      const i = (y * N + x) * 4;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = Math.max(0, Math.min(255, v));
    }
  }
  g.putImageData(img, 0, 0);
  return c;
}

// Хутро «шерпа»: дрібні завитки.
export function furCanvas() {
  const N = 256;
  const [c, g] = canvas(N);
  g.fillStyle = "#d8d8d8";
  g.fillRect(0, 0, N, N);
  const r = rng(11);
  for (let k = 0; k < 2600; k++) {
    const x = r() * N, y = r() * N, rad = 1.5 + r() * 3.5;
    const v = 200 + r() * 55;
    g.strokeStyle = `rgb(${v},${v},${v})`;
    g.lineWidth = 1 + r() * 1.5;
    g.beginPath();
    g.arc(x, y, rad, r() * 6, r() * 6 + 3.5);
    g.stroke();
  }
  return c;
}

// Стрічка за замовчуванням: етно-орнамент ромбами (кольори — від кольору стрічки).
export function tapeCanvas(color: string) {
  const W = 256, H = 64;
  const [c, g] = canvas(W, H);
  g.fillStyle = color;
  g.fillRect(0, 0, W, H);
  g.fillStyle = "#f1e7d4";
  g.fillRect(0, 4, W, 4);
  g.fillRect(0, H - 8, W, 4);
  for (let i = 0; i < 4; i++) {
    const cx = 32 + i * 64, cy = H / 2;
    g.fillStyle = "#f1e7d4";
    diamond(g, cx, cy, 20, 16);
    g.fillStyle = "#1f1f22";
    diamond(g, cx, cy, 13, 10);
    g.fillStyle = color;
    diamond(g, cx, cy, 6, 5);
    g.fillStyle = "#1f1f22";
    diamond(g, cx + 32, cy, 6, 6);
  }
  return c;
}
function diamond(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
  g.beginPath();
  g.moveTo(x, y - h); g.lineTo(x + w, y); g.lineTo(x, y + h); g.lineTo(x - w, y); g.closePath();
  g.fill();
}

// Ті самі силуети, що на заглушках товарів (JacketArt), — у координатах ±40.
export const MOTIF_PATHS: Record<MotifKey, string> = {
  koni: "M-30 18c4-14 12-22 24-26l8-12 4 8c10 2 16 10 18 20l-6 2-4-8-6 4 2 16h-6l-4-14-14 6-2 12h-6l2-16Z",
  vovky: "M-24 22-18 0l-10-16 14 6 8-10 8 10 14-6-10 16 6 22-12-8-6 6-6-6Z",
  ptakhy: "M0 6C-10-8-26-10-38-4c10 0 18 6 22 14-8-2-14 0-18 6 12-4 24 0 34 6 10-6 22-10 34-6-4-6-10-8-18-6 4-8 12-14 22-14C26-10 10-8 0 6Z",
  hory: "M-40 22-16-14-4 4 8-10 40 22Z",
  lysytsia: "M-22 20c-4-14 2-26 14-30l-4-14 12 10 12-10-4 14c12 4 18 16 14 30-10-6-18-6-22 0-4-6-12-6-22 0Z",
  kvity: "M0 20V-6M0 4c-8-2-14-8-14-16 8 0 14 6 14 16Zm0-6c8-2 14-8 14-16-8 0-14 6-14 16ZM0-6a8 8 0 1 1 0-16 8 8 0 1 1 0 16Zm-22 10a6 6 0 1 1 0-12 6 6 0 1 1 0 12Zm44 0a6 6 0 1 1 0-12 6 6 0 1 1 0 12Z",
};

const hexRgb = (h: string) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];

// Штрихи гладді: тонкі паралельні лінії світліше/темніше всередині вже намальованого (source-atop).
function satin(g: CanvasRenderingContext2D, w: number, h: number, angle: number) {
  g.save();
  g.globalCompositeOperation = "source-atop";
  g.translate(w / 2, h / 2);
  g.rotate(angle);
  const D = Math.hypot(w, h);
  for (let x = -D; x < D; x += 3) {
    g.strokeStyle = (Math.round(x / 3) % 2) ? "rgba(255,255,255,0.16)" : "rgba(0,0,0,0.12)";
    g.lineWidth = 1.5;
    g.beginPath();
    g.moveTo(x, -D); g.lineTo(x, D);
    g.stroke();
  }
  g.restore();
}

// Вишивка-мотив: заливка — 1-й колір, контур — 2-й, «відблиск» ниток — 3-й.
function motifCanvas(m: MotifKey, mode: ColorMode, colors: [string, string, string], satinOn: boolean) {
  const S = 1024;
  const [c, g] = canvas(S);
  const p = new Path2D(MOTIF_PATHS[m]);
  g.translate(S / 2, S / 2);
  g.scale(S / 92, S / 92);
  const line = m === "kvity";
  g.lineJoin = "round";
  g.lineCap = "round";
  if (mode === "three") {
    g.strokeStyle = colors[1];
    g.lineWidth = line ? 5 : 4;
    g.stroke(p);
  }
  g.fillStyle = colors[0];
  g.fill(p);
  if (line) {
    g.strokeStyle = mode === "three" ? colors[1] : colors[0];
    g.lineWidth = 2.4;
    g.stroke(p);
  }
  if (mode === "three") {
    // світлий відблиск у верхній частині силуету
    g.save();
    g.clip(p);
    const grad = g.createLinearGradient(0, -30, 0, 10);
    grad.addColorStop(0, colors[2]);
    grad.addColorStop(1, "transparent");
    g.globalAlpha = 0.55;
    g.fillStyle = grad;
    g.fillRect(-46, -46, 92, 92);
    g.restore();
  }
  g.setTransform(1, 0, 0, 1, 0, 0);
  if (satinOn) satin(g, S, S, 0.9);
  return c;
}

// Своя картинка: оригінал / один колір / три кольори ниток (поріг за яскравістю). Світле тло прибираємо.
function imageCanvas(im: HTMLImageElement, mode: ColorMode, colors: [string, string, string], satinOn: boolean) {
  const S = 1024;
  const k = Math.min(S / im.naturalWidth, S / im.naturalHeight);
  const w = Math.max(1, Math.round(im.naturalWidth * k)), h = Math.max(1, Math.round(im.naturalHeight * k));
  const [c, g] = canvas(w, h);
  g.drawImage(im, 0, 0, w, h);
  const data = g.getImageData(0, 0, w, h);
  const d = data.data;
  const cs = colors.map(hexRgb);
  // Біле тло прибираємо лише в картинці без прозорості: у вирізаній уже є альфа, а білі ромашки — частина вишивки.
  let opaque = true;
  for (let i = 3; i < d.length; i += 4 * 97) if (d[i] < 250) { opaque = false; break; }
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] === 0) continue;
    const lum = (d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114) / 255;
    const sat = Math.max(d[i], d[i + 1], d[i + 2]) - Math.min(d[i], d[i + 1], d[i + 2]);
    if (opaque && mode !== "original" && lum > 0.9 && sat < 24) { d[i + 3] = 0; continue; } // біле тло фото
    if (mode === "mono") { [d[i], d[i + 1], d[i + 2]] = cs[0]; }
    else if (mode === "three") { const t = lum < 0.38 ? cs[1] : lum < 0.68 ? cs[0] : cs[2]; [d[i], d[i + 1], d[i + 2]] = t; }
  }
  g.putImageData(data, 0, 0);
  if (satinOn && mode !== "original") satin(g, w, h, 0.9);
  return c;
}

const imgCache = new Map<string, Promise<HTMLImageElement>>();
export function loadImage(url: string) {
  let p = imgCache.get(url);
  if (!p) {
    p = new Promise((res, rej) => {
      const im = new Image();
      im.onload = () => res(im);
      im.onerror = rej;
      im.src = url;
    });
    imgCache.set(url, p);
  }
  return p;
}

export async function embroideryCanvas(l: EmbroideryLayer) {
  if (l.motif === "image") {
    if (!l.image) return null;
    const im = await loadImage(l.image).catch(() => null);
    return im ? imageCanvas(im, l.colorMode, l.colors, l.satin) : null;
  }
  const asset = MOTIF_IMAGES[l.motif];
  if (asset) {
    const im = await loadImage(asset).catch(() => null);
    if (im) return imageCanvas(im, l.colorMode, l.colors, l.satin);
  }
  return motifCanvas(l.motif, l.colorMode === "original" ? "three" : l.colorMode, l.colors, l.satin);
}
