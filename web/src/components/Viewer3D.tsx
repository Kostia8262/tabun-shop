"use client";

import { useEffect, useRef, useState } from "react";
import { Icon } from "./Icon";
import { useLang } from "./LangProvider";

// 3D-примірка: модель куртки на скляному манекені без голови, рук і ніг.
// Перенесено з 3d/viewer.html; модель стиснута draco + webp (63 МБ → 2,7 МБ).
type View = "front" | "back" | "side";
const ANGLES: Record<View, number> = { front: 0, back: Math.PI, side: Math.PI / 2 };

export function Viewer3D({ src, title, lift = 0 }: { src: string; title: string; lift?: number }) {
  const host = useRef<HTMLDivElement>(null);
  const api = useRef<{ view: (v: View) => void; setSpin: (on: boolean) => void } | null>(null);
  const { t } = useLang();
  const [progress, setProgress] = useState(0);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [spin, setSpin] = useState(true);
  const [active, setActive] = useState<View>("back");

  useEffect(() => {
    let disposed = false;
    let cleanup = () => {};
    (async () => {
      const THREE = await import("three");
      const { OrbitControls } = await import("three/examples/jsm/controls/OrbitControls.js");
      const { GLTFLoader } = await import("three/examples/jsm/loaders/GLTFLoader.js");
      const { DRACOLoader } = await import("three/examples/jsm/loaders/DRACOLoader.js");
      const { RoomEnvironment } = await import("three/examples/jsm/environments/RoomEnvironment.js");
      const el = host.current;
      if (!el || disposed) return;

      const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      renderer.setSize(el.clientWidth, el.clientHeight);
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFShadowMap;
      el.appendChild(renderer.domElement);

      const scene = new THREE.Scene();
      const pmrem = new THREE.PMREMGenerator(renderer);
      scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

      const camera = new THREE.PerspectiveCamera(30, el.clientWidth / el.clientHeight, 0.05, 50);
      const H = 0.72, HEM = 0.42;
      const target = new THREE.Vector3(0, (HEM + H) * 0.55, 0);
      camera.position.set(0, target.y + 0.15, 2.9);
      const controls = new OrbitControls(camera, renderer.domElement);
      controls.target.copy(target);
      controls.enableDamping = true;
      controls.enablePan = false;
      controls.minDistance = 0.8;
      controls.maxDistance = 5;
      controls.autoRotate = true;
      controls.autoRotateSpeed = 1.2;

      const sun = new THREE.DirectionalLight(0xffffff, 1.6);
      sun.position.set(0.6, 5, 1.2);
      sun.castShadow = true;
      sun.shadow.mapSize.set(1024, 1024);
      scene.add(sun, new THREE.AmbientLight(0xffffff, 0.35));

      const glass = new THREE.MeshPhysicalMaterial({ color: 0xffffff, transmission: 0.85, roughness: 0.12, thickness: 0.4, transparent: true, opacity: 0.55 });
      const neckY = HEM + H;
      const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.06, 0.16, 32), glass);
      neck.position.y = neckY + 0.02;
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.055, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), glass);
      cap.position.y = neckY + 0.1;
      const hips = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.15, 0.16, 48), glass);
      hips.position.y = HEM + 0.02 + lift; // lift — коли низ моделі (бахрома) нижчий за поділ
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, HEM - 0.06 + lift, 16), glass);
      pole.position.y = (HEM - 0.06 + lift) / 2 + 0.02;
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.025, 48), glass);
      base.position.y = 0.012;
      const mannequin = new THREE.Group();
      mannequin.add(neck, cap, hips, pole, base);
      scene.add(mannequin);

      const ground = new THREE.Mesh(new THREE.PlaneGeometry(6, 6), new THREE.ShadowMaterial({ opacity: 0.12 }));
      ground.rotation.x = -Math.PI / 2;
      ground.receiveShadow = true;
      scene.add(ground);

      const draco = new DRACOLoader();
      draco.setDecoderPath("/draco/");
      const loader = new GLTFLoader();
      loader.setDRACOLoader(draco);
      const pivot = new THREE.Group();
      scene.add(pivot);

      loader.load(
        src,
        (gltf) => {
          if (disposed) return;
          const model = gltf.scene;
          model.rotation.y = -Math.PI / 2;
          const box = new THREE.Box3().setFromObject(model);
          const size = box.getSize(new THREE.Vector3());
          const k = H / size.y;
          model.scale.setScalar(k);
          const box2 = new THREE.Box3().setFromObject(model);
          const c = box2.getCenter(new THREE.Vector3());
          model.position.x -= c.x;
          model.position.z -= c.z;
          model.position.y += HEM - box2.min.y;
          model.traverse((o) => {
            if ((o as { isMesh?: boolean }).isMesh) o.castShadow = true;
          });
          pivot.add(model);
          setReady(true);
          api.current?.view("back");
        },
        (e) => e.total && setProgress(Math.round((e.loaded / e.total) * 100)),
        () => setFailed(true),
      );

      let raf = 0;
      let tween: { from: number; to: number; t: number } | null = null;
      const tick = () => {
        raf = requestAnimationFrame(tick);
        if (tween) {
          tween.t = Math.min(1, tween.t + 0.04);
          const e = 1 - Math.pow(1 - tween.t, 3);
          const a = tween.from + (tween.to - tween.from) * e;
          const r = Math.hypot(camera.position.x - target.x, camera.position.z - target.z);
          camera.position.x = target.x + Math.sin(a) * r;
          camera.position.z = target.z + Math.cos(a) * r;
          if (tween.t >= 1) tween = null;
        }
        controls.update();
        renderer.render(scene, camera);
      };
      tick();

      api.current = {
        view: (v) => {
          controls.autoRotate = false;
          setSpin(false);
          const cur = Math.atan2(camera.position.x - target.x, camera.position.z - target.z);
          let to = ANGLES[v];
          while (to - cur > Math.PI) to -= Math.PI * 2;
          while (cur - to > Math.PI) to += Math.PI * 2;
          tween = { from: cur, to, t: 0 };
          setActive(v);
        },
        setSpin: (on) => {
          controls.autoRotate = on;
        },
      };

      const ro = new ResizeObserver(() => {
        renderer.setSize(el.clientWidth, el.clientHeight);
        camera.aspect = el.clientWidth / el.clientHeight;
        camera.updateProjectionMatrix();
      });
      ro.observe(el);

      cleanup = () => {
        cancelAnimationFrame(raf);
        ro.disconnect();
        controls.dispose();
        draco.dispose();
        renderer.dispose();
        el.removeChild(renderer.domElement);
      };
    })().catch(() => setFailed(true));
    return () => {
      disposed = true;
      cleanup();
    };
  }, [src]);

  return (
    <div className="relative h-full w-full bg-surface-alt">
      <div ref={host} className="h-full w-full touch-none" aria-label={`${t({ uk: "3D-модель", en: "3D model" })}: ${title}`} />
      {!ready && !failed && (
        <div className="skeleton absolute inset-0 grid place-items-center">
          <span className="relative z-[1] rounded-s bg-surface/90 px-4 py-2 body-s text-fg-muted">{t({ uk: "Завантаження моделі…", en: "Loading the model…" })} {progress}%</span>
        </div>
      )}
      {failed && <div className="absolute inset-0 grid place-items-center body-s text-error">{t({ uk: "Не вдалося завантажити 3D-модель", en: "Couldn't load the 3D model" })}</div>}
      {ready && (
        <div className="absolute inset-x-0 bottom-4 flex flex-wrap justify-center gap-2 px-3">
          {(["front", "back", "side"] as View[]).map((v) => (
            <button key={v} onClick={() => api.current?.view(v)} className={`btn btn-s ${active === v && !spin ? "btn-primary" : "btn-secondary bg-surface/90"}`}>
              {v === "front" ? t({ uk: "Перед", en: "Front" }) : v === "back" ? t({ uk: "Спина", en: "Back" }) : t({ uk: "Бік", en: "Side" })}
            </button>
          ))}
          <button
            onClick={() => {
              const on = !spin;
              setSpin(on);
              api.current?.setSpin(on);
            }}
            className={`btn btn-s ${spin ? "btn-primary" : "btn-secondary bg-surface/90"}`}
            aria-pressed={spin}
          >
            <Icon name="rotate" size={14} /> {t({ uk: "Обертання", en: "Rotate" })}
          </button>
        </div>
      )}
    </div>
  );
}
