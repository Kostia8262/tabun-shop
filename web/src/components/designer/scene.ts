// 3D-сцена конструктора: куртка вестерн-крою, зібрана з окремих деталей формулами (без файлу моделі).
// Кожна деталь — своя сітка й свій матеріал, тож колір і картинку можна задати будь-якій окремо.
// Координати — метри, Y угору, перед куртки дивиться в +Z. Низ куртки — y = 0 у групі `jacket`.
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { DecalGeometry } from "three/examples/jsm/geometries/DecalGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import {
  FRINGE_IDS, HARDWARE_IDS, HIDEABLE, PART_IDS, PART_META,
  type ButtonStyle, type DesignConfig, type EmbroideryLayer, type FringeId, type HardwareId, type PartId,
} from "@/lib/designer/schema";
import { denimCanvas, embroideryCanvas, furCanvas, tapeCanvas } from "./textures";

// ——— Форма тулуба: напівширина a і напівглибина b перерізу на висоті y (суперееліпс, n = 2.6 — трохи «коробкою»).
const PROFILE: [number, number, number][] = [
  [0.0, 0.265, 0.165], [0.06, 0.262, 0.163], [0.2, 0.256, 0.158], [0.36, 0.268, 0.166], [0.46, 0.264, 0.158],
  [0.525, 0.254, 0.146], [0.565, 0.24, 0.128], [0.594, 0.21, 0.104], [0.612, 0.158, 0.086], [0.625, 0.092, 0.076],
];
export const NECK_Y = 0.625;
const SE = 2.6;
const HALF = Math.PI / 2;

function ab(y: number): [number, number] {
  const p = PROFILE;
  if (y <= p[0][0]) return [p[0][1], p[0][2]];
  for (let i = 1; i < p.length; i++) {
    if (y <= p[i][0]) {
      const t = (y - p[i - 1][0]) / (p[i][0] - p[i - 1][0]);
      const s = t * t * (3 - 2 * t);
      return [p[i - 1][1] + (p[i][1] - p[i - 1][1]) * s, p[i - 1][2] + (p[i][2] - p[i - 1][2]) * s];
    }
  }
  return [p[p.length - 1][1], p[p.length - 1][2]];
}
const spow = (v: number) => Math.sign(v) * Math.pow(Math.abs(v), 2 / SE);

// θ = 0 — центр переду, θ = π — центр спини; θ росте в бік +X (ліва пола того, хто носить).
export function bodyPoint(th: number, y: number, out = new THREE.Vector3()) {
  const [a, b] = ab(y);
  return out.set(a * spow(Math.sin(th)), y, b * spow(Math.cos(th)));
}
const _p1 = new THREE.Vector3(), _p2 = new THREE.Vector3(), _p3 = new THREE.Vector3(), _p4 = new THREE.Vector3();
export function bodyNormal(th: number, y: number, out = new THREE.Vector3()) {
  const e = 0.002;
  bodyPoint(th + e, y, _p1).sub(bodyPoint(th - e, y, _p2));
  bodyPoint(th, y + e, _p3).sub(bodyPoint(th, y - e, _p4));
  return out.crossVectors(_p1, _p3).normalize();
}
// Точка на тулубі → (θ, y): обернення суперееліпса.
export function bodyCoords(p: THREE.Vector3) {
  const [a, b] = ab(p.y);
  const ux = p.x / a, uz = p.z / b;
  const sx = Math.sign(ux) * Math.pow(Math.abs(ux), SE / 2), sz = Math.sign(uz) * Math.pow(Math.abs(uz), SE / 2);
  let th = Math.atan2(sx, sz);
  if (th < -HALF) th += Math.PI * 2;
  return { th, y: p.y };
}

// Лінія кокетки: на спинці — клин униз до центру, на поличках — два «зубці» над кишенями.
export function yokeY(th: number) {
  const t = ((th % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
  if (t > HALF && t < Math.PI * 1.5) {
    const d = Math.abs(t - Math.PI) / HALF;
    return 0.405 + 0.06 * d;
  }
  const s = Math.min(1, Math.abs(t > Math.PI ? t - Math.PI * 2 : t) / HALF);
  return 0.465 - 0.038 * Math.max(0, 1 - Math.abs(s - 0.45) / 0.45);
}

// ——— Рукав: трубка від плеча вниз-убік (поза «А»). s — відстань від плеча, φ — кут навколо рукава.
const SLEEVE_L = 0.6, ALPHA = 0.42;
type SleeveFrame = { S: THREE.Vector3; d: THREE.Vector3; e1: THREE.Vector3; e2: THREE.Vector3 };
function sleeveFrame(side: 1 | -1): SleeveFrame {
  const S = new THREE.Vector3(0.2 * side, 0.535, 0);
  const d = new THREE.Vector3(Math.sin(ALPHA) * side, -Math.cos(ALPHA), 0).normalize();
  const e1 = new THREE.Vector3(0, 0, 1);
  const e2 = new THREE.Vector3().crossVectors(d, e1).normalize();
  return { S, d, e1, e2 };
}
const FR = { L: sleeveFrame(1), R: sleeveFrame(-1) };
const sleeveR = (s: number) => (s < 0.1 ? 0.082 - (0.004 * (s + 0.03)) / 0.13 : 0.078 - (0.023 * (s - 0.1)) / (SLEEVE_L - 0.1));
function tubePoint(f: SleeveFrame, s: number, phi: number, extra: number, out: THREE.Vector3) {
  const r = sleeveR(s) + extra;
  return out.copy(f.S).addScaledVector(f.d, s).addScaledVector(f.e2, Math.cos(phi) * r).addScaledVector(f.e1, Math.sin(phi) * r * 0.94);
}
// Посадка рукава. Пройма — овал на тулубі від плечової точки до пахви; головка рукава йде від шва
// кривою Безьє: спершу вздовж тулуба й трохи назовні (окат), далі вливається в трубу рукава в точці SB.
const S0 = -0.03, SB = 0.15;
const ARM = { yc: 0.5, ry: 0.095, dth: 0.42 };
const _a = new THREE.Vector3(), _an = new THREE.Vector3(), _t = new THREE.Vector3(), _c1 = new THREE.Vector3(), _c2 = new THREE.Vector3();
// +1 — верх рукава, −1 — пахва (у лівого й правого рукава φ = 0 дивиться в різні боки).
const armUp = (f: SleeveFrame, phi: number) => Math.cos(phi) * Math.sign(f.e2.y);
function armhole(f: SleeveFrame, phi: number, extra: number, out: THREE.Vector3, n: THREE.Vector3) {
  const side = Math.sign(f.S.x);
  const y = ARM.yc + ARM.ry * armUp(f, phi);
  const th = side * (HALF - ARM.dth * Math.sin(phi));
  bodyPoint(th, y, out);
  bodyNormal(th, y, n);
  return out.addScaledVector(n, extra + 0.0018);
}
export function sleevePoint(f: SleeveFrame, s: number, phi: number, extra = 0, out = new THREE.Vector3()) {
  if (s >= SB) return tubePoint(f, s, phi, extra, out);
  const t = Math.max(0, (s - S0) / (SB - S0)), u = 1 - t;
  armhole(f, phi, extra, _a, _an);
  tubePoint(f, SB, phi, extra, _t);
  // окат: від шва — по нормалі тулуба й у бік труби; до труби — уздовж осі рукава
  // старт — у бік труби з невеликим відходом від тулуба (без «бортика» на шві), на верху — окат над плечем
  const top = Math.max(0, armUp(f, phi));
  _c1.copy(_a).lerp(_t, 0.3).addScaledVector(_an, 0.004 + 0.012 * top);
  _c2.copy(_t).addScaledVector(f.d, -0.055);
  return out.copy(_a).multiplyScalar(u * u * u)
    .addScaledVector(_c1, 3 * u * u * t)
    .addScaledVector(_c2, 3 * u * t * t)
    .addScaledVector(_t, t * t * t);
}
const sleeveNormal = (f: SleeveFrame, phi: number, out = new THREE.Vector3()) => out.copy(f.e2).multiplyScalar(Math.cos(phi)).addScaledVector(f.e1, Math.sin(phi)).normalize();

// ——— Сітки
function gridGeometry(nu: number, nv: number, at: (i: number, j: number, p: THREE.Vector3, n: THREE.Vector3) => [number, number]) {
  const pos: number[] = [], nor: number[] = [], uv: number[] = [], idx: number[] = [];
  const p = new THREE.Vector3(), n = new THREE.Vector3();
  for (let j = 0; j <= nv; j++) {
    for (let i = 0; i <= nu; i++) {
      const [u, v] = at(i / nu, j / nv, p, n);
      pos.push(p.x, p.y, p.z);
      nor.push(n.x, n.y, n.z);
      uv.push(u, v);
    }
  }
  const row = nu + 1;
  // Обхід трикутників — за напрямом нормалі: лицьова сторона дивиться назовні (інакше DoubleSide перевертає світло).
  const v3 = (k: number) => new THREE.Vector3(pos[k * 3], pos[k * 3 + 1], pos[k * 3 + 2]);
  const mid = Math.floor(nv / 2) * row + Math.floor(nu / 2);
  const geo = new THREE.Vector3().crossVectors(v3(mid + 1).sub(v3(mid)), v3(mid + row + 1).sub(v3(mid)));
  const flip = geo.dot(new THREE.Vector3(nor[mid * 3], nor[mid * 3 + 1], nor[mid * 3 + 2])) < 0;
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
    const a = j * row + i, b = a + 1, c = a + row, d = c + 1;
    if (flip) idx.push(a, d, b, a, c, d); else idx.push(a, b, d, a, d, c);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeBoundingBox();
  // межі UV — для режиму «картинка на всю деталь»
  let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity;
  for (let k = 0; k < uv.length; k += 2) { u0 = Math.min(u0, uv[k]); u1 = Math.max(u1, uv[k]); v0 = Math.min(v0, uv[k + 1]); v1 = Math.max(v1, uv[k + 1]); }
  g.userData.uv = { u0, u1, v0, v1 };
  return g;
}
const R_UV = 0.21; // середній «радіус» тулуба: u = θ·R ≈ метри по колу

// Тулуб усередині пройми ховається під рукав: інакше він прошиває окат.
function armholeSink(th: number, y: number) {
  const t = ((th % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
  const dth = Math.min(Math.abs(t - HALF), Math.abs(t - Math.PI * 1.5));
  const q = Math.hypot((y - ARM.yc) / ARM.ry, dth / ARM.dth);
  if (q >= 0.97) return 0;
  const k = Math.min(1, (0.97 - q) / 0.25);
  // лише верх пройми: на боках окат і так іде під тулуб, там просідання відкрило б щілину
  const up = Math.min(1, Math.max(0, (y - ARM.yc) / (0.45 * ARM.ry)));
  return 0.035 * k * k * (3 - 2 * k) * up * up * (3 - 2 * up);
}
function bodyPatch(th0: number, th1: number, y0: (th: number) => number, y1: (th: number) => number, off: number, nu = 48, nv = 36) {
  return gridGeometry(nu, nv, (fu, fv, p, n) => {
    const th = th0 + (th1 - th0) * fu;
    const lo = y0(th), hi = y1(th);
    const y = lo + (hi - lo) * fv;
    bodyPoint(th, y, p);
    bodyNormal(th, y, n);
    p.addScaledVector(n, off - armholeSink(th, y));
    return [th * R_UV, y];
  });
}
function sleevePatch(f: SleeveFrame, s0: number, s1: number, extra: number, flip: boolean) {
  const g = gridGeometry(48, s0 < SB ? 28 : 16, (fu, fv, p, n) => {
    const phi = fu * Math.PI * 2;
    const s = s0 + (s1 - s0) * fv;
    sleevePoint(f, s, phi, extra, p);
    sleeveNormal(f, phi, n);
    return [(flip ? 1 - fu : fu) * 0.45, -s];
  });
  if (s0 < SB) g.computeVertexNormals();
  return g;
}

// Комір: стійка вгору й відворот назовні; спереду розрив і два кути.
function collarGeometry() {
  const gap = 0.13;
  return gridGeometry(64, 14, (fu, fv, p, n) => {
    const th = gap + (Math.PI * 2 - gap * 2) * fu;
    const base = bodyPoint(th, NECK_Y - 0.006, new THREE.Vector3());
    const out = new THREE.Vector3(base.x, 0, base.z).normalize();
    const front = Math.pow(Math.max(0, Math.cos(th)), 8);
    const fold = 0.03 + 0.03 * front;
    if (fv < 0.35) {
      const k = fv / 0.35;
      p.copy(base).addScaledVector(out, 0.003 + 0.002 * k).add(new THREE.Vector3(0, 0.026 * k, 0));
      n.copy(out);
    } else {
      const k = (fv - 0.35) / 0.65;
      p.copy(base).add(new THREE.Vector3(0, 0.026 + 0.004 * Math.sin(k * Math.PI) - 0.036 * k * (0.75 + front * 0.9), 0)).addScaledVector(out, 0.006 + fold * Math.sin(k * HALF));
      n.copy(out).add(new THREE.Vector3(0, 0.9, 0)).normalize();
    }
    return [th * R_UV * 0.6, fv * 0.08];
  });
}

// Клапан кишені з «зубцем» донизу.
function pocketGeometry(side: 1 | -1) {
  const thc = 0.6 * side, w = 0.24, top = 0.405, h = 0.048, tip = 0.02;
  return gridGeometry(20, 8, (fu, fv, p, n) => {
    const u = fu * 2 - 1;
    const th = thc + u * w * 0.5;
    const bottom = top - h - tip * (1 - Math.abs(u));
    const y = bottom + (top - bottom) * fv;
    bodyPoint(th, y, p);
    bodyNormal(th, y, n);
    p.addScaledVector(n, 0.0045 + 0.002 * (1 - fv));
    return [fu * 0.13, y];
  });
}

// Нагрудна накладна кишеня з клапаном (на кокетці).
const CHEST = { th: 0.5, w: 0.34, bag: [0.468, 0.548] as const, flapTop: 0.556, flapH: 0.032, tip: 0.014 };
function chestPocketGeometry(side: 1 | -1) {
  const c = CHEST, thc = c.th * side;
  const bag = gridGeometry(16, 10, (fu, fv, p, n) => {
    const th = thc + (fu - 0.5) * c.w, y = c.bag[0] + (c.bag[1] - c.bag[0]) * fv;
    bodyPoint(th, y, p);
    bodyNormal(th, y, n);
    p.addScaledVector(n, 0.0035);
    return [fu * 0.09, y];
  });
  const flap = gridGeometry(20, 8, (fu, fv, p, n) => {
    const u = fu * 2 - 1, th = thc + u * (c.w * 0.53);
    const bottom = c.flapTop - c.flapH - c.tip * (1 - Math.abs(u));
    const y = bottom + (c.flapTop - bottom) * fv;
    bodyPoint(th, y, p);
    bodyNormal(th, y, n);
    p.addScaledVector(n, 0.0062 + 0.0015 * (1 - fv));
    return [fu * 0.1, y];
  });
  const g = mergeGeometries([bag, flap])!;
  bag.dispose(); flap.dispose();
  g.computeBoundingBox();
  g.userData.uv = { u0: 0, u1: 0.1, v0: c.bag[0], v1: c.flapTop };
  return g;
}
// Бічна кишеня з листочкою: скісна смуга внизу поли.
function sideWeltGeometry(side: 1 | -1) {
  return gridGeometry(18, 3, (fu, fv, p, n) => {
    const th = side * (0.74 + 0.26 * fu), y = 0.11 + 0.14 * fu + (fv - 0.5) * 0.024;
    bodyPoint(th, y, p);
    bodyNormal(th, y, n);
    p.addScaledVector(n, 0.0035 + 0.0012 * Math.sin(fv * Math.PI));
    return [fu * 0.16, fv * 0.024];
  });
}

type Pick = { kind: "part"; part: PartId } | { kind: "tape" } | { kind: "fringe"; id: FringeId } | { kind: "hardware"; id: HardwareId } | { kind: "embroidery"; id: string };
export type PickInfo = { pick: Pick; surface: { surface: "body"; a: number; b: number } | { surface: "sleeveL" | "sleeveR"; a: number; b: number } | null };
export type View = "front" | "back" | "side";

const SLEEVE_PARTS: Record<"L" | "R", PartId[]> = { L: ["insertL", "sleeveL", "cuffL"], R: ["insertR", "sleeveR", "cuffR"] };
const BODY_TARGETS: PartId[] = [
  "frontL", "frontR", "back", "yokeFrontL", "yokeFrontR", "yokeBack", "placket", "pocketL", "pocketR", "waistband", "chestL", "chestR", "sideL", "sideR",
];

export class JacketScene {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private jacket = new THREE.Group();
  private parts = {} as Record<PartId, THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>>;
  private lining: THREE.Mesh[] = [];
  private liningMat = new THREE.MeshStandardMaterial({ side: THREE.BackSide, roughness: 0.95 });
  private hw = {} as Record<HardwareId, THREE.Group>;
  private hwAt = {} as Record<HardwareId, { p: THREE.Vector3; n: THREE.Vector3; up: THREE.Vector3 }[]>;
  private hwMat = {} as Record<HardwareId, { main: THREE.MeshPhysicalMaterial; accent: THREE.MeshPhysicalMaterial }>;
  private zipper = new THREE.Group();
  private zipTapeMat = new THREE.MeshStandardMaterial({ roughness: 0.85 });
  private stitchMat = new THREE.LineDashedMaterial({ dashSize: 0.006, gapSize: 0.004 });
  private stitches = new THREE.Group();
  private partStitches = {} as Partial<Record<PartId, THREE.Group>>; // строчка знімних деталей — зникає разом із ними
  private tape = new THREE.Group();
  private tapeMat = new THREE.MeshStandardMaterial({ roughness: 0.8, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2 });
  private fringe = new Map<FringeId, THREE.InstancedMesh>();
  private fringeMat = new THREE.MeshStandardMaterial({ roughness: 0.9 });
  private decals = new Map<string, { key: string; meshes: THREE.Mesh[]; tex: THREE.Texture | null }>();
  private denim: THREE.CanvasTexture;
  private fur: THREE.CanvasTexture;
  private texCache = new Map<string, Promise<THREE.Texture>>();
  private keys = { tape: "", hw: "", fringe: {} as Record<string, string> };
  private raf = 0;
  private gen = 0;
  private selected: PartId | null = null;
  private down: { x: number; y: number } | null = null;
  onPick: ((p: PickInfo) => void) | null = null;

  constructor(private host: HTMLElement) {
    const r = (this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }));
    r.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    r.setSize(host.clientWidth, host.clientHeight);
    r.toneMapping = THREE.ACESFilmicToneMapping;
    r.toneMappingExposure = 1.05;
    host.appendChild(r.domElement);
    r.domElement.style.touchAction = "none";

    const pm = new THREE.PMREMGenerator(r);
    this.scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    const sun = new THREE.DirectionalLight(0xffffff, 1.4);
    sun.position.set(0.8, 3, 2);
    const back = new THREE.DirectionalLight(0xffffff, 0.7);
    back.position.set(-1, 2, -2.5);
    this.scene.add(sun, back, new THREE.HemisphereLight(0xffffff, 0xb8ae9e, 0.5));

    this.camera = new THREE.PerspectiveCamera(30, host.clientWidth / host.clientHeight, 0.05, 30);
    const target = new THREE.Vector3(0, 0.8, 0);
    this.camera.position.set(0, 0.95, -2.3);
    this.controls = new OrbitControls(this.camera, r.domElement);
    this.controls.target.copy(target);
    this.controls.enableDamping = true;
    this.controls.enablePan = false;
    this.controls.minDistance = 0.7;
    this.controls.maxDistance = 4;
    this.controls.autoRotateSpeed = 1.4;
    this.fit();

    this.denim = this.canvasTex(denimCanvas());
    this.fur = this.canvasTex(furCanvas());
    this.jacket.position.y = 0.45;
    this.scene.add(this.jacket);
    this.build();
    this.stand();

    r.domElement.addEventListener("pointerdown", this.onDown);
    r.domElement.addEventListener("pointerup", this.onUp);
    window.addEventListener("resize", this.resize);
    const loop = () => {
      this.raf = requestAnimationFrame(loop);
      this.controls.update();
      r.render(this.scene, this.camera);
    };
    loop();
  }

  private canvasTex(c: HTMLCanvasElement) {
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 8;
    return t;
  }

  private addPart(id: PartId, g: THREE.BufferGeometry) {
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ roughness: 0.88, side: THREE.DoubleSide }));
    m.userData.pick = { kind: "part", part: id } satisfies Pick;
    this.parts[id] = m;
    this.jacket.add(m);
  }

  // Геометрія деталей будується один раз; далі міняються лише матеріали, стрічка, бахрома й вишивка.
  private build() {
    const zero = () => 0, neck = () => NECK_Y;
    this.addPart("frontL", bodyPatch(0, HALF, zero, yokeY, 0));
    this.addPart("frontR", bodyPatch(-HALF, 0, zero, yokeY, 0));
    this.addPart("back", bodyPatch(HALF, Math.PI * 1.5, zero, yokeY, 0, 64));
    this.addPart("yokeFrontL", bodyPatch(0, HALF, yokeY, neck, 0, 40, 16));
    this.addPart("yokeFrontR", bodyPatch(-HALF, 0, yokeY, neck, 0, 40, 16));
    this.addPart("yokeBack", bodyPatch(HALF, Math.PI * 1.5, yokeY, neck, 0, 56, 16));
    this.addPart("waistband", bodyPatch(-HALF, Math.PI * 1.5, () => -0.002, () => 0.055, 0.003, 128, 4));
    const pk = 0.068;
    this.addPart("placket", bodyPatch(-pk, pk, () => 0.055, () => NECK_Y - 0.012, 0.0022, 6, 40));
    this.addPart("pocketL", pocketGeometry(1));
    this.addPart("pocketR", pocketGeometry(-1));
    this.addPart("chestL", chestPocketGeometry(1));
    this.addPart("chestR", chestPocketGeometry(-1));
    this.addPart("sideL", sideWeltGeometry(1));
    this.addPart("sideR", sideWeltGeometry(-1));
    this.addPart("collar", collarGeometry());
    for (const side of ["L", "R"] as const) {
      const f = FR[side], flip = side === "R";
      this.addPart(`insert${side}`, sleevePatch(f, -0.03, 0.16, 0, flip));
      this.addPart(`sleeve${side}`, sleevePatch(f, 0.16, SLEEVE_L - 0.065, 0, flip));
      this.addPart(`cuff${side}`, sleevePatch(f, SLEEVE_L - 0.065, SLEEVE_L, 0.004, flip));
      const inner = new THREE.Mesh(sleevePatch(f, -0.03, SLEEVE_L, -0.003, flip), this.liningMat);
      this.lining.push(inner);
      this.jacket.add(inner);
    }
    const innerBody = new THREE.Mesh(bodyPatch(-HALF, Math.PI * 1.5, zero, () => NECK_Y - 0.004, -0.004, 128, 40), this.liningMat);
    this.lining.push(innerBody);
    this.jacket.add(innerBody);

    // Фурнітура: кожна група — окремий предмет зі своїм матеріалом (сітки — за стилем, у buildHardware).
    const up = new THREE.Vector3(0, 1, 0);
    const at = (p: THREE.Vector3, n: THREE.Vector3, u = up) => ({ p: p.clone().addScaledVector(n, 0.004), n: n.clone(), up: u.clone() });
    this.hwAt.placket = [0.11, 0.21, 0.31, 0.41, 0.53].map((y) => at(bodyPoint(0, y), bodyNormal(0, y)));
    this.hwAt.pocketL = [at(bodyPoint(0.6, 0.345), bodyNormal(0.6, 0.345))];
    this.hwAt.pocketR = [at(bodyPoint(-0.6, 0.345), bodyNormal(-0.6, 0.345))];
    const cy = CHEST.flapTop - CHEST.flapH - CHEST.tip + 0.009;
    for (const [id, sd] of [["chestL", 1], ["chestR", -1]] as const) {
      const n = bodyNormal(CHEST.th * sd, cy);
      this.hwAt[id] = [at(bodyPoint(CHEST.th * sd, cy).addScaledVector(n, 0.0045), n)];
    }
    this.hwAt.cuffL = [at(sleevePoint(FR.L, SLEEVE_L - 0.032, -HALF + 0.3, 0.004), sleeveNormal(FR.L, -HALF + 0.3), FR.L.d.clone().negate())];
    this.hwAt.cuffR = [at(sleevePoint(FR.R, SLEEVE_L - 0.032, -HALF + 0.3, 0.004), sleeveNormal(FR.R, -HALF + 0.3), FR.R.d.clone().negate())];
    for (const id of HARDWARE_IDS) {
      const g = new THREE.Group();
      this.hw[id] = g;
      this.hwMat[id] = { main: new THREE.MeshPhysicalMaterial(), accent: new THREE.MeshPhysicalMaterial() };
      this.jacket.add(g);
    }
    this.jacket.add(this.zipper);

    // Строчка: подвійні пунктири вздовж швів.
    const line = (pts: THREE.Vector3[]) => {
      const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), this.stitchMat);
      l.computeLineDistances();
      this.stitches.add(l);
    };
    const along = (th0: number, th1: number, y: (th: number) => number, off: number, n = 90) =>
      Array.from({ length: n + 1 }, (_, i) => {
        const th = th0 + ((th1 - th0) * i) / n, yy = y(th);
        return bodyPoint(th, yy).addScaledVector(bodyNormal(th, yy), off);
      });
    for (const dy of [0.004, 0.011]) {
      line(along(-HALF, Math.PI * 1.5, (th) => yokeY(th) - dy, 0.0012, 220));
      line(along(-HALF, Math.PI * 1.5, () => 0.055 + dy * 0.5, 0.0035, 220));
    }
    for (const t of [-pk + 0.008, pk - 0.008]) {
      line(Array.from({ length: 41 }, (_, i) => { const y = 0.06 + (i / 40) * (NECK_Y - 0.08); return bodyPoint(t, y).addScaledVector(bodyNormal(t, y), 0.0034); }));
    }
    // строчка навколо нагрудних і бічних кишень
    const own = (id: PartId, pts: THREE.Vector3[]) => {
      const g = (this.partStitches[id] ??= new THREE.Group());
      const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), this.stitchMat);
      l.computeLineDistances();
      g.add(l);
      this.jacket.add(g);
    };
    const on = (th: number, y: number, off: number) => bodyPoint(th, y).addScaledVector(bodyNormal(th, y), off);
    for (const [id, sd] of [["chestL", 1], ["chestR", -1]] as const) {
      const c = CHEST, th0 = c.th * sd - c.w / 2 + 0.018, th1 = c.th * sd + c.w / 2 - 0.018, y0 = c.bag[0] + 0.005;
      own(id, [
        ...Array.from({ length: 11 }, (_, i) => on(th0, c.flapTop - c.flapH - 0.002 - (i / 10) * (c.flapTop - c.flapH - 0.002 - y0), 0.0045)),
        ...Array.from({ length: 21 }, (_, i) => on(th0 + ((th1 - th0) * i) / 20, y0, 0.0045)),
        ...Array.from({ length: 11 }, (_, i) => on(th1, y0 + (i / 10) * (c.flapTop - c.flapH - 0.002 - y0), 0.0045)),
      ]);
      const fw = c.w * 0.53 - 0.014;
      own(id, Array.from({ length: 41 }, (_, i) => {
        const u = (i / 40) * 2 - 1, y = c.flapTop - c.flapH - c.tip * (1 - Math.abs(u)) + 0.005;
        return on(c.th * sd + u * fw, y, 0.0082);
      }));
    }
    for (const [id, sd] of [["sideL", 1], ["sideR", -1]] as const) {
      for (const dv of [-0.009, 0.009]) own(id, Array.from({ length: 31 }, (_, i) => {
        const fu = i / 30;
        return on(sd * (0.74 + 0.26 * fu), 0.11 + 0.14 * fu + dv, 0.0052);
      }));
    }
    // шов пройми
    for (const f of [FR.L, FR.R]) line(Array.from({ length: 97 }, (_, i) => sleevePoint(f, S0 + 0.006, (i / 96) * Math.PI * 2, 0.0022)));
    for (const f of [FR.L, FR.R]) for (const s of [0.16, SLEEVE_L - 0.065]) {
      line(Array.from({ length: 61 }, (_, i) => sleevePoint(f, s + 0.005, (i / 60) * Math.PI * 2, 0.0025)));
    }
    this.jacket.add(this.stitches, this.tape);
  }

  // Стійка-манекен: тонкий стрижень і диск.
  private stand() {
    const mat = new THREE.MeshStandardMaterial({ color: 0x2b2b2e, metalness: 0.6, roughness: 0.4 });
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1.08, 16), mat);
    pole.position.y = 0.54;
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 0.02, 48), mat);
    disc.position.y = 0.01;
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.065, 0.09, 32), new THREE.MeshStandardMaterial({ color: 0xe9e3d8, roughness: 0.6 }));
    neck.position.y = 0.45 + NECK_Y + 0.01;
    this.scene.add(pole, disc, neck);
  }

  private texture(url: string) {
    let p = this.texCache.get(url);
    if (!p) {
      p = new THREE.TextureLoader().loadAsync(url).then((t) => {
        t.colorSpace = THREE.SRGBColorSpace;
        t.anisotropy = 8;
        return t;
      });
      this.texCache.set(url, p);
    }
    return p;
  }

  // Застосувати варіант. Асинхронні частини (картинки) перевіряють, що варіант за цей час не змінився.
  async apply(c: DesignConfig) {
    const gen = ++this.gen;
    const stale = () => gen !== this.gen;
    const liningTint = new THREE.Color(c.base).lerp(new THREE.Color("#ffffff"), 0.45);

    for (const id of PART_IDS) {
      const m = this.parts[id], p = c.parts[id], mat = m.material;
      m.visible = !p.hidden;
      const color = p.color ?? (PART_META[id].group === "base" ? c.base : c.trim);
      const fur = id === "collar" && c.lining.type === "fur" && c.lining.furCollar;
      let map: THREE.Texture = fur ? this.fur : this.denim;
      if (p.image && !fur) {
        const t = await this.texture(p.image).catch(() => null);
        if (stale()) return;
        if (t) map = t;
      }
      const uvb = m.geometry.userData.uv as { u0: number; u1: number; v0: number; v1: number };
      const tex = map.clone();
      tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
      if (p.image && !fur && p.fit === "fit") {
        const w = uvb.u1 - uvb.u0, h = uvb.v1 - uvb.v0;
        tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
        tex.repeat.set(1 / w, 1 / h);
        tex.offset.set(-uvb.u0 / w, -uvb.v0 / h);
      } else {
        const tile = p.image && !fur ? p.scale / 100 : fur ? 0.08 : 0.05;
        tex.repeat.set(1 / tile, 1 / tile);
      }
      tex.needsUpdate = true;
      mat.map?.dispose();
      mat.map = tex;
      mat.color.set(p.image && !fur && !p.tint ? "#ffffff" : fur ? c.lining.color : color);
      mat.roughness = fur ? 1 : 0.88;
      mat.emissive.set(id === this.selected ? "#3a3a3a" : "#000000");
      mat.needsUpdate = true;
    }

    // Підкладка: немає — видно виворіт деніму (світліший), тканина — свій колір, хутро — шерпа.
    const lt = c.lining.type;
    this.liningMat.map = lt === "fur" ? this.fur : lt === "none" ? this.denim : null;
    this.liningMat.color.copy(lt === "none" ? liningTint : new THREE.Color(c.lining.color));
    this.liningMat.needsUpdate = true;

    this.applyHardware(c);
    this.stitchMat.color.set(c.stitch.color);
    this.stitches.visible = c.stitch.on;
    for (const [id, g] of Object.entries(this.partStitches) as [PartId, THREE.Group][]) g.visible = c.stitch.on && !c.parts[id].hidden;

    const tapeKey = JSON.stringify(c.tape);
    if (tapeKey !== this.keys.tape) {
      this.keys.tape = tapeKey;
      await this.buildTape(c);
      if (stale()) return;
    }
    for (const id of FRINGE_IDS) {
      const key = JSON.stringify([c.fringe.on, c.fringe.parts[id], c.tape.on, c.tape.width]);
      if (key === this.keys.fringe[id]) continue;
      this.keys.fringe[id] = key;
      this.buildFringe(c, id);
    }
    await this.buildEmbroidery(c, stale);
  }

  private async buildTape(c: DesignConfig) {
    this.tape.children.forEach((m) => (m as THREE.Mesh).geometry.dispose());
    this.tape.clear();
    if (!c.tape.on) return;
    let tex: THREE.Texture;
    if (c.tape.image) {
      const t = await this.texture(c.tape.image).catch(() => null);
      tex = t ? t.clone() : this.canvasTex(tapeCanvas(c.tape.color));
    } else tex = this.canvasTex(tapeCanvas(c.tape.color));
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.needsUpdate = true;
    this.tapeMat.map?.dispose();
    this.tapeMat.map = tex;
    this.tapeMat.color.set("#ffffff");
    this.tapeMat.needsUpdate = true;
    const w = c.tape.width / 100, tile = c.tape.repeat / 100;
    const strip = (th0: number, th1: number) => {
      const N = 120;
      const pts: THREE.Vector3[] = [];
      let len = 0;
      const prev = new THREE.Vector3();
      return gridGeometry(N, 1, (fu, fv, p, n) => {
        const th = th0 + (th1 - th0) * fu;
        const yc = yokeY(th) - w / 2 - 0.001;
        const y = yc - w / 2 + w * fv;
        bodyPoint(th, y, p);
        bodyNormal(th, y, n);
        p.addScaledVector(n, 0.0028);
        if (fv === 0) {
          if (fu > 0) len += p.distanceTo(prev);
          prev.copy(p);
          pts.push(p.clone());
        } else len = 0, prev.set(0, 0, 0);
        return [0, fv];
      });
    };
    for (const [a, b] of [[0.07, HALF + 0.02], [-HALF - 0.02, -0.07], [HALF, Math.PI * 1.5]] as const) {
      const g = strip(a, b);
      // u за довжиною дуги вздовж низу стрічки — візерунок не тягнеться на клині
      const pos = g.getAttribute("position"), uv = g.getAttribute("uv");
      const row = 121;
      let acc = 0;
      for (let i = 0; i < row; i++) {
        if (i > 0) acc += new THREE.Vector3().fromBufferAttribute(pos, i).distanceTo(new THREE.Vector3().fromBufferAttribute(pos, i - 1));
        uv.setX(i, acc / tile);
        uv.setX(i + row, acc / tile);
      }
      uv.needsUpdate = true;
      const m = new THREE.Mesh(g, this.tapeMat);
      m.userData.pick = { kind: "tape" } satisfies Pick;
      this.tape.add(m);
    }
  }

  private buildFringe(c: DesignConfig, id: FringeId) {
    const old = this.fringe.get(id);
    if (old) {
      this.jacket.remove(old);
      old.geometry.dispose();
      old.dispose();
      this.fringe.delete(id);
    }
    const f = c.fringe.parts[id];
    if (!c.fringe.on || !f.on) return;
    const L = f.length / 100, step = 0.1 / f.density;
    const drop = c.tape.on ? c.tape.width / 100 + 0.002 : 0.003;
    const tops: [THREE.Vector3, THREE.Vector3][] = [];
    let seed = 3 + FRINGE_IDS.indexOf(id) * 7919;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const onLine = (th0: number, th1: number) => {
      let th = th0;
      while (th < th1) {
        const y0 = yokeY(th) - drop;
        const len = L * (0.92 + rnd() * 0.16);
        const top = bodyPoint(th, y0).addScaledVector(bodyNormal(th, y0), 0.005);
        const yb = Math.max(0.02, y0 - len);
        const bot = bodyPoint(th, yb).addScaledVector(bodyNormal(th, yb), 0.014 + rnd() * 0.01);
        bot.y = y0 - len;
        tops.push([top, bot]);
        const [a] = ab(y0);
        th += step / a;
      }
    };
    if (id === "back") onLine(HALF + 0.22, Math.PI * 1.5 - 0.22);
    else if (id === "frontL") onLine(0.1, HALF - 0.2);
    else if (id === "frontR") onLine(-HALF + 0.2, -0.1);
    else {
      const fr = id === "sleeveL" ? FR.L : FR.R;
      for (let s = SB + 0.01; s < SLEEVE_L - 0.09; s += step) {
        const top = sleevePoint(fr, s, -HALF, 0.003);
        tops.push([top, top.clone().add(new THREE.Vector3(0, -L * 0.75 * (0.92 + rnd() * 0.16), -0.01))]);
      }
    }
    const g = new THREE.CylinderGeometry(0.0016, 0.0013, 1, 4, 1).translate(0, -0.5, 0);
    const im = new THREE.InstancedMesh(g, this.fringeMat, tops.length);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), down = new THREE.Vector3(0, -1, 0), dir = new THREE.Vector3();
    const c1 = new THREE.Color(f.color), c2 = new THREE.Color(f.color2 ?? f.color);
    tops.forEach(([a, b], i) => {
      dir.subVectors(b, a);
      const len = dir.length();
      q.setFromUnitVectors(down, dir.normalize());
      m.compose(a, q, new THREE.Vector3(1, len, 1));
      im.setMatrixAt(i, m);
      im.setColorAt(i, Math.floor(i / 3) % 2 ? c2 : c1);
    });
    this.fringeMat.color.set("#ffffff");
    im.userData.pick = { kind: "fringe", id } satisfies Pick;
    this.fringe.set(id, im);
    this.jacket.add(im);
  }

  // Сітки ґудзика за стилем; лицьова сторона дивиться в +Z.
  private buttonMeshes(style: ButtonStyle, mats: { main: THREE.Material; accent: THREE.Material }) {
    const lathe = (pts: [number, number][]) => new THREE.LatheGeometry(pts.map(([r, h]) => new THREE.Vector2(r, h)), 28).rotateX(HALF);
    const out: THREE.Mesh[] = [];
    const add = (g: THREE.BufferGeometry, m: THREE.Material) => out.push(new THREE.Mesh(g, m));
    const holes = (r: number, z: number) => {
      const hg = new THREE.CylinderGeometry(0.0011, 0.0011, 0.0012, 10).rotateX(HALF);
      for (const [x, y] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) add(hg.clone().translate(x * r, y * r, z), mats.accent);
    };
    if (style === "metal") {
      add(lathe([[0, 0], [0.0088, 0], [0.0088, 0.0026], [0.0078, 0.0042], [0.006, 0.0046], [0.0045, 0.0041], [0.003, 0.0046], [0, 0.0048]]), mats.main);
      add(new THREE.TorusGeometry(0.0072, 0.0007, 8, 32).translate(0, 0, 0.0043), mats.main);
    } else if (style === "snap") {
      add(lathe([[0, 0], [0.0072, 0], [0.0072, 0.0012], [0.0062, 0.0026], [0.004, 0.0037], [0, 0.004]]), mats.main);
      add(new THREE.TorusGeometry(0.0068, 0.0008, 8, 32).translate(0, 0, 0.0012), mats.main);
    } else if (style === "pearl") {
      add(lathe([[0, 0], [0.0062, 0], [0.0058, 0.0022], [0.0042, 0.0036], [0, 0.0041]]), mats.main);
      add(new THREE.TorusGeometry(0.0066, 0.0009, 8, 32).translate(0, 0, 0.0012), mats.accent);
    } else if (style === "wood" || style === "horn") {
      add(lathe([[0, 0], [0.0088, 0], [0.009, 0.0022], [0.0078, 0.003], [0.006, 0.0024], [0, 0.0022]]), mats.main);
      holes(0.0019, 0.0024);
    } else {
      // конхо: зубчастий диск із куполом
      const sh = new THREE.Shape(), R = 0.0125, N = 12;
      for (let i = 0; i <= N * 8; i++) {
        const a = (i / (N * 8)) * Math.PI * 2, r = R * (0.9 + 0.1 * Math.abs(Math.cos((a * N) / 2)));
        if (i === 0) sh.moveTo(Math.cos(a) * r, Math.sin(a) * r); else sh.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      add(new THREE.ExtrudeGeometry(sh, { depth: 0.0012, bevelEnabled: true, bevelThickness: 0.0005, bevelSize: 0.0005, bevelSegments: 2, curveSegments: 4 }), mats.main);
      add(lathe([[0, 0.0012], [0.0055, 0.0012], [0.0045, 0.0032], [0, 0.0042]]), mats.main);
      add(new THREE.TorusGeometry(0.0085, 0.0005, 6, 48).translate(0, 0, 0.0017), mats.accent);
    }
    return out;
  }

  private applyHardware(c: DesignConfig) {
    const h = c.hardware;
    const key = JSON.stringify([h.style, h.closure]);
    if (key !== this.keys.hw) {
      this.keys.hw = key;
      for (const id of HARDWARE_IDS) {
        const g = this.hw[id];
        g.traverse((o) => (o as THREE.Mesh).geometry?.dispose());
        g.clear();
        if (id === "placket" && h.closure === "zipper") continue;
        for (const a of this.hwAt[id]) {
          const b = new THREE.Group();
          for (const m of this.buttonMeshes(h.style, this.hwMat[id])) b.add(m);
          b.position.copy(a.p);
          b.up.copy(a.up);
          b.lookAt(a.p.clone().add(a.n));
          b.traverse((o) => { o.userData.pick = { kind: "hardware", id } satisfies Pick; });
          g.add(b);
        }
      }
      this.buildZipper(h.closure === "zipper");
    }
    for (const id of HARDWARE_IDS) {
      const it = h.items[id], { main, accent } = this.hwMat[id];
      const metal = h.style === "metal" || h.style === "snap" || h.style === "concho";
      main.color.set(it.color);
      main.metalness = metal ? 0.9 : 0;
      main.roughness = metal ? 0.3 : h.style === "pearl" ? 0.22 : h.style === "horn" ? 0.3 : 0.7;
      main.clearcoat = h.style === "pearl" || h.style === "horn" ? 1 : 0;
      main.iridescence = h.style === "pearl" ? 1 : 0;
      main.iridescenceIOR = 1.6;
      if (h.style === "pearl" || h.style === "concho") {
        accent.color.set(h.style === "pearl" ? "#cfcac2" : it.color).multiplyScalar(h.style === "concho" ? 0.6 : 1);
        accent.metalness = 0.9; accent.roughness = 0.3;
      } else {
        accent.color.set(it.color).multiplyScalar(0.3);
        accent.metalness = 0; accent.roughness = 0.9;
      }
      // ґудзик зникає разом із деталлю, на якій сидить
      const host = id === "placket" ? null : c.parts[id];
      this.hw[id].visible = it.on && !host?.hidden;
    }
    this.zipper.visible = h.closure === "zipper" && h.items.placket.on;
    this.zipTapeMat.color.set(h.zipperColor);
  }

  // Блискавка по центру переду: тасьма, зубці й бігунок із язичком.
  private buildZipper(on: boolean) {
    this.zipper.children.forEach((o) => (o as THREE.Mesh).geometry.dispose());
    this.zipper.clear();
    if (!on) return;
    const mat = this.hwMat.placket.main;
    const y0 = 0.065, y1 = NECK_Y - 0.03;
    const tape = gridGeometry(2, 60, (fu, fv, p, n) => {
      const y = y0 + (y1 - y0) * fv, th = (fu - 0.5) * 0.11;
      bodyPoint(th, y, p);
      bodyNormal(th, y, n);
      p.addScaledVector(n, 0.0034);
      return [fu, fv];
    });
    const tm = new THREE.Mesh(tape, this.zipTapeMat);
    const step = 0.0032, count = Math.floor((y1 - y0) / step);
    const teeth = new THREE.InstancedMesh(new THREE.BoxGeometry(0.0042, 0.0019, 0.0016), mat, count);
    const m = new THREE.Matrix4(), dummy = new THREE.Object3D();
    for (let i = 0; i < count; i++) {
      const y = y0 + i * step, n = bodyNormal(0, y);
      dummy.position.copy(bodyPoint(0, y)).addScaledVector(n, 0.0042).add(new THREE.Vector3(i % 2 ? 0.0011 : -0.0011, 0, 0));
      dummy.up.set(0, 1, 0);
      dummy.lookAt(dummy.position.clone().add(n));
      dummy.updateMatrix();
      m.copy(dummy.matrix);
      teeth.setMatrixAt(i, m);
    }
    const n1 = bodyNormal(0, y1), p1 = bodyPoint(0, y1 - 0.008).addScaledVector(n1, 0.0055);
    const slider = new THREE.Mesh(new THREE.BoxGeometry(0.009, 0.014, 0.003), mat);
    slider.position.copy(p1);
    slider.lookAt(p1.clone().add(n1));
    const pull = new THREE.Mesh(new THREE.BoxGeometry(0.0065, 0.022, 0.0012), mat);
    pull.position.copy(bodyPoint(0, y1 - 0.026).addScaledVector(n1, 0.0075));
    pull.lookAt(pull.position.clone().add(n1));
    for (const o of [tm, teeth, slider, pull]) {
      o.userData.pick = { kind: "hardware", id: "placket" } satisfies Pick;
      this.zipper.add(o);
    }
  }

  private placement(l: EmbroideryLayer) {
    if (l.surface === "body") {
      const p = bodyPoint(l.a, l.b), n = bodyNormal(l.a, l.b);
      return { p, n, up: new THREE.Vector3(0, 1, 0), targets: BODY_TARGETS, depth: 0.12 };
    }
    const f = l.surface === "sleeveL" ? FR.L : FR.R;
    const p = sleevePoint(f, l.a, l.b), n = sleeveNormal(f, l.b);
    return { p, n, up: f.d.clone().negate(), targets: SLEEVE_PARTS[l.surface === "sleeveL" ? "L" : "R"], depth: 0.05 };
  }

  private async buildEmbroidery(c: DesignConfig, stale: () => boolean) {
    const seen = new Set<string>();
    for (const l of c.embroidery) {
      seen.add(l.id);
      const key = JSON.stringify([l, HIDEABLE.map((id) => c.parts[id].hidden)]);
      const old = this.decals.get(l.id);
      if (old?.key === key) continue;
      const cv = await embroideryCanvas(l);
      if (stale()) return;
      this.dropDecal(l.id);
      if (!cv) continue;
      const tex = this.canvasTex(cv);
      tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
      const mat = new THREE.MeshStandardMaterial({ map: tex, transparent: true, alphaTest: 0.2, roughness: 0.55, polygonOffset: true, polygonOffsetFactor: -6, depthWrite: false });
      const { p, n, up, targets, depth } = this.placement(l);
      const dummy = new THREE.Object3D();
      dummy.position.copy(p);
      dummy.up.copy(up);
      dummy.lookAt(p.clone().add(n));
      dummy.rotateZ((-l.rotation * Math.PI) / 180);
      const w = l.size / 100;
      const size = new THREE.Vector3(w, (w * cv.height) / cv.width, depth);
      this.jacket.updateMatrixWorld(true);
      const meshes: THREE.Mesh[] = [];
      const wp = this.jacket.localToWorld(p.clone());
      const wq = new THREE.Quaternion().setFromRotationMatrix(this.jacket.matrixWorld).multiply(dummy.quaternion);
      const euler = new THREE.Euler().setFromQuaternion(wq);
      for (const id of targets) {
        if (c.parts[id].hidden) continue;
        const target = this.parts[id];
        const g = new DecalGeometry(target, wp, euler, size);
        if (!g.getAttribute("position")?.count) { g.dispose(); continue; }
        const dm = new THREE.Mesh(g, mat);
        dm.userData.pick = { kind: "embroidery", id: l.id } satisfies Pick;
        dm.renderOrder = 2;
        this.scene.add(dm); // DecalGeometry — уже у світових координатах
        meshes.push(dm);
      }
      this.decals.set(l.id, { key, meshes, tex });
    }
    for (const id of [...this.decals.keys()]) if (!seen.has(id)) this.dropDecal(id);
  }

  private dropDecal(id: string) {
    const d = this.decals.get(id);
    if (!d) return;
    for (const m of d.meshes) {
      this.scene.remove(m);
      m.geometry.dispose();
      (m.material as THREE.Material).dispose();
    }
    d.tex?.dispose();
    this.decals.delete(id);
  }

  highlight(id: PartId | null) {
    this.selected = id;
    for (const pid of PART_IDS) this.parts[pid].material.emissive.set(pid === id ? "#3a3a3a" : "#000000");
  }

  view(v: View) {
    const t = this.controls.target, d = this.camera.position.distanceTo(t);
    const ang = v === "front" ? 0 : v === "back" ? Math.PI : HALF;
    this.camera.position.set(t.x + Math.sin(ang) * d, t.y + 0.12, t.z + Math.cos(ang) * d);
    this.controls.autoRotate = false;
  }
  setSpin(on: boolean) { this.controls.autoRotate = on; }

  // Мініатюра варіанта — квадрат 480 з поточного ракурсу.
  async snapshot(): Promise<Blob | null> {
    this.renderer.render(this.scene, this.camera);
    const src = this.renderer.domElement;
    const S = 480, c = document.createElement("canvas");
    c.width = c.height = S;
    const g = c.getContext("2d")!;
    g.fillStyle = "#f4efe6";
    g.fillRect(0, 0, S, S);
    const k = Math.min(src.width, src.height);
    g.drawImage(src, (src.width - k) / 2, (src.height - k) / 2, k, k, 0, 0, S, S);
    return new Promise((res) => c.toBlob(res, "image/png"));
  }

  private onDown = (e: PointerEvent) => { this.down = { x: e.clientX, y: e.clientY }; };
  private onUp = (e: PointerEvent) => {
    if (!this.down || Math.hypot(e.clientX - this.down.x, e.clientY - this.down.y) > 5) return;
    this.down = null;
    const rect = this.renderer.domElement.getBoundingClientRect();
    const ndc = new THREE.Vector2(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
    const ray = new THREE.Raycaster();
    ray.setFromCamera(ndc, this.camera);
    const shown = (o: THREE.Object3D) => { for (let x: THREE.Object3D | null = o; x; x = x.parent) if (!x.visible) return false; return true; };
    const objs = [
      ...Object.values(this.parts), ...this.tape.children, ...[...this.decals.values()].flatMap((d) => d.meshes), ...this.fringe.values(),
      ...HARDWARE_IDS.flatMap((id) => this.hw[id].children), ...this.zipper.children,
    ].filter(shown);
    const hit = ray.intersectObjects(objs, true)[0];
    if (!hit || !this.onPick) return;
    const pick = hit.object.userData.pick as Pick;
    const local = this.jacket.worldToLocal(hit.point.clone());
    let surface: PickInfo["surface"] = null;
    const partOf = pick.kind === "part" ? pick.part : null;
    const sleeveSide = partOf && SLEEVE_PARTS.L.includes(partOf) ? "L" : partOf && SLEEVE_PARTS.R.includes(partOf) ? "R" : null;
    if (sleeveSide) {
      const f = FR[sleeveSide];
      const q = local.clone().sub(f.S);
      const s = q.dot(f.d);
      const rad = q.addScaledVector(f.d, -s);
      surface = { surface: sleeveSide === "L" ? "sleeveL" : "sleeveR", a: Math.max(0, Math.min(0.6, s)), b: Math.atan2(rad.dot(f.e1), rad.dot(f.e2)) };
    } else if (pick.kind !== "fringe" && pick.kind !== "hardware") {
      const bc = bodyCoords(local);
      surface = { surface: "body", a: bc.th, b: Math.max(0.02, Math.min(0.62, bc.y)) };
    }
    this.onPick({ pick, surface });
  };

  private resize = () => {
    const w = this.host.clientWidth, h = this.host.clientHeight;
    if (!w || !h) return;
    this.renderer.setSize(w, h);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.fit();
  };
  // Вузьке вікно (телефон) — камера далі, щоб рукави влазили в кадр.
  private fit() {
    const t = this.controls.target, dir = this.camera.position.clone().sub(t).normalize();
    const d = 2.3 * Math.max(1, 1.05 / this.camera.aspect);
    this.camera.position.copy(t).addScaledVector(dir, d);
  }
  observe() {
    const ro = new ResizeObserver(this.resize);
    ro.observe(this.host);
    return () => ro.disconnect();
  }

  dispose() {
    cancelAnimationFrame(this.raf);
    window.removeEventListener("resize", this.resize);
    this.controls.dispose();
    for (const id of [...this.decals.keys()]) this.dropDecal(id);
    this.scene.traverse((o) => {
      const m = o as THREE.Mesh;
      m.geometry?.dispose();
      const mat = m.material as THREE.Material | THREE.Material[] | undefined;
      if (Array.isArray(mat)) mat.forEach((x) => x.dispose()); else mat?.dispose();
    });
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }
}
