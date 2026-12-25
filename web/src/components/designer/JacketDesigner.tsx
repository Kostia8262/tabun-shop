"use client";

// Конструктор курток для швидкої прикидки дизайнів. Ліворуч — 3D, праворуч — деталі.
// Клік по куртці: вибрати деталь (режим «Деталь») або поставити вибрану вишивку (режим «Вишивка»).
import { useCallback, useEffect, useRef, useState } from "react";
import {
  BUTTON_DEFAULT_COLOR, BUTTON_LABELS, POCKET_SETS, BUTTON_STYLES, FRINGE_IDS, FRINGE_META, HARDWARE_IDS, HARDWARE_META, HIDEABLE,
  MOTIF_IMAGES, MOTIF_KEYS, MOTIF_LABELS, PART_IDS, PART_META, horseJacket, newLayer, sanitize,
  type ColorMode, type DesignConfig, type EmbroideryLayer, type FringeId, type FringePart, type HardwareId, type HardwareItem,
  type PartCfg, type PartId, type Surface,
} from "@/lib/designer/schema";
import type { JacketScene, PickInfo, View } from "./scene";
import { Icon } from "@/components/Icon";

type Row = { id: number; name: string; preview: string | null; updatedAt: string };
type Section = "variants" | "colors" | "parts" | "tape" | "fringe" | "embroidery" | "lining" | "hardware";

async function upload(file: File, kind?: "preview"): Promise<string> {
  const fd = new FormData();
  fd.append("file", file);
  const r = await fetch(`/api/admin/designer/upload${kind ? `?kind=${kind}` : ""}`, { method: "POST", body: fd });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || "Не вдалося завантажити");
  return j.url as string;
}

function Color({ value, onChange, label }: { value: string; onChange: (v: string) => void; label: string }) {
  const [text, setText] = useState(value);
  useEffect(() => setText(value), [value]);
  return (
    <span className="inline-flex items-center gap-2">
      <input type="color" aria-label={label} value={value} onChange={(e) => onChange(e.target.value)} className="h-9 w-11 cursor-pointer rounded-s border border-line bg-surface p-0.5" />
      <input
        aria-label={`${label}, HEX`}
        className="input h-9 w-[92px] px-2 font-mono text-[13px]"
        value={text}
        onChange={(e) => { setText(e.target.value); if (/^#[0-9a-f]{6}$/i.test(e.target.value)) onChange(e.target.value.toLowerCase()); }}
      />
    </span>
  );
}

function Range({ label, value, min, max, step = 1, unit = "", onChange }: { label: string; value: number; min: number; max: number; step?: number; unit?: string; onChange: (v: number) => void }) {
  return (
    <label className="block">
      <span className="caption flex justify-between text-fg-muted"><span>{label}</span><span className="tabular-nums">{Math.round(value * 10) / 10}{unit}</span></span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} className="mt-1 w-full accent-[var(--ws-primary)]" />
    </label>
  );
}

function Check({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="body-s flex cursor-pointer items-center gap-2">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="size-4 accent-[var(--ws-primary)]" />
      {label}
    </label>
  );
}

function ImagePick({ value, onChange, label = "Картинка" }: { value: string | null; onChange: (v: string | null) => void; label?: string }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  return (
    <div className="flex flex-wrap items-center gap-2">
      {value && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={value} alt="" className="size-10 rounded-s border border-line object-cover" />
      )}
      <label className="btn btn-secondary btn-s cursor-pointer">
        {busy ? "Завантажую…" : value ? "Замінити" : label}
        <input type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" disabled={busy}
          onChange={async (e) => {
            const f = e.target.files?.[0];
            e.target.value = "";
            if (!f) return;
            setBusy(true); setError("");
            try { onChange(await upload(f)); } catch (x) { setError((x as Error).message); } finally { setBusy(false); }
          }} />
      </label>
      {value && <button type="button" className="btn btn-s" onClick={() => onChange(null)}>Прибрати</button>}
      {error && <p role="alert" className="caption w-full text-error">{error}</p>}
    </div>
  );
}

function Block({ id, title, open, onToggle, children }: { id: Section; title: string; open: boolean; onToggle: (s: Section) => void; children: React.ReactNode }) {
  return (
    <section className="border-b border-line">
      <button type="button" aria-expanded={open} onClick={() => onToggle(id)} className="body-s flex w-full items-center justify-between py-3 text-left font-bold">
        {title}
        <span aria-hidden className={`text-fg-subtle transition-transform ${open ? "-rotate-90" : "rotate-90"}`}><Icon name="chevronRight" size={16} /></span>
      </button>
      {open && <div className="space-y-4 pb-5">{children}</div>}
    </section>
  );
}

const SURFACE_LABEL: Record<Surface, string> = { body: "Тулуб", sleeveL: "Рукав лівий", sleeveR: "Рукав правий" };
const COLOR_MODES: { v: ColorMode; label: string }[] = [
  { v: "three", label: "3 кольори" },
  { v: "mono", label: "1 колір" },
  { v: "original", label: "Оригінал" },
];
const PRESETS: { label: string; v: Partial<Pick<DesignConfig, "base" | "trim">> }[] = [
  { label: "Сірий", v: { base: "#6f7378", trim: "#5f6368" } },
  { label: "Індиго", v: { base: "#2f4566", trim: "#26385a" } },
  { label: "Світлий", v: { base: "#8fa6c1", trim: "#7f97b3" } },
  { label: "Чорний", v: { base: "#2a2a2d", trim: "#222225" } },
  { label: "Молочний", v: { base: "#ece4d4", trim: "#e2d8c4" } },
];

export function JacketDesigner() {
  const host = useRef<HTMLDivElement>(null);
  const scene = useRef<JacketScene | null>(null);
  const [cfg, setCfgRaw] = useState<DesignConfig>(horseJacket);
  const history = useRef<{ list: DesignConfig[]; at: number; t: number }>({ list: [], at: -1, t: 0 });
  const [open, setOpen] = useState<Section>("parts");
  const [part, setPart] = useState<PartId | null>("back");
  const [fringeId, setFringeId] = useState<FringeId>("back");
  const [layer, setLayer] = useState<string | null>("horse");
  const [mode, setMode] = useState<"part" | "place">("part");
  const [spin, setSpin] = useState(false);
  const [ready, setReady] = useState(false);
  const [rows, setRows] = useState<Row[]>([]);
  const [current, setCurrent] = useState<{ id: number | null; name: string }>({ id: null, name: "Квітковий кінь — варіант" });
  const [msg, setMsg] = useState<{ ok?: string; error?: string } | null>(null);
  const [saving, setSaving] = useState(false);

  // Зміна з історією: повзунки зливаються в один крок, якщо рухати їх без пауз.
  const setCfg = useCallback((fn: (c: DesignConfig) => DesignConfig) => {
    setCfgRaw((prev) => {
      const next = fn(prev);
      const h = history.current;
      const nowT = Date.now();
      if (nowT - h.t > 600 || h.at < 0) {
        h.list = h.list.slice(0, h.at + 1);
        h.list.push(prev);
        if (h.list.length > 60) h.list.shift();
        h.at = h.list.length - 1;
      }
      h.t = nowT;
      return next;
    });
  }, []);
  const undo = () => {
    const h = history.current;
    if (h.at < 0) return;
    const prev = h.list[h.at];
    h.list = h.list.slice(0, h.at);
    h.at--;
    h.t = 0;
    setCfgRaw(prev);
  };

  // Сцена: three.js вантажимо лише в браузері.
  useEffect(() => {
    let alive = true;
    let stop = () => {};
    import("./scene").then(({ JacketScene }) => {
      if (!alive || !host.current) return;
      const s = new JacketScene(host.current);
      scene.current = s;
      stop = s.observe();
      setReady(true);
    });
    return () => { alive = false; stop(); scene.current?.dispose(); scene.current = null; };
  }, []);
  useEffect(() => { if (ready) scene.current?.apply(cfg); }, [cfg, ready]);
  useEffect(() => { scene.current?.setSpin(spin); }, [spin, ready]);
  useEffect(() => { scene.current?.highlight(open === "parts" ? part : null); }, [part, open, ready]);

  // Клік по куртці.
  const onPick = useCallback((p: PickInfo) => {
    if (mode === "place" && layer && p.surface) {
      const sf = p.surface;
      setCfg((c) => ({ ...c, embroidery: c.embroidery.map((l) => (l.id === layer ? { ...l, surface: sf.surface, a: sf.a, b: sf.b } : l)) }));
      return;
    }
    if (p.pick.kind === "part") { setPart(p.pick.part); setOpen("parts"); }
    else if (p.pick.kind === "tape") setOpen("tape");
    else if (p.pick.kind === "fringe") { setFringeId(p.pick.id); setOpen("fringe"); }
    else if (p.pick.kind === "hardware") setOpen("hardware");
    else if (p.pick.kind === "embroidery") { setLayer(p.pick.id); setOpen("embroidery"); }
  }, [mode, layer, setCfg]);
  useEffect(() => { if (scene.current) scene.current.onPick = onPick; }, [onPick, ready]);

  useEffect(() => {
    const k = (e: KeyboardEvent) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z" && !(e.target as HTMLElement).closest("input")) { e.preventDefault(); undo(); } };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  });

  useEffect(() => {
    fetch("/api/admin/designer").then((r) => r.json()).then((j) => setRows(j.items ?? [])).catch(() => {});
  }, []);

  // ——— оновлення частин конфігурації
  const setPartCfg = (id: PartId, patch: Partial<PartCfg>) =>
    setCfg((c) => {
      const parts = { ...c.parts, [id]: { ...c.parts[id], ...patch } };
      const pair = PART_META[id].pair;
      if (c.symmetric && pair) parts[pair] = { ...parts[pair], ...patch };
      return { ...c, parts };
    });
  const setFringePart = (id: FringeId, patch: Partial<FringePart>) =>
    setCfg((c) => {
      const parts = { ...c.fringe.parts, [id]: { ...c.fringe.parts[id], ...patch } };
      const pair = FRINGE_META[id].pair;
      if (c.symmetric && pair) parts[pair] = { ...parts[pair], ...patch };
      return { ...c, fringe: { ...c.fringe, parts } };
    });
  const setHw = (id: HardwareId, patch: Partial<HardwareItem>) =>
    setCfg((c) => {
      const items = { ...c.hardware.items, [id]: { ...c.hardware.items[id], ...patch } };
      const pair = HARDWARE_META[id].pair;
      if (c.symmetric && pair) items[pair] = { ...items[pair], ...patch };
      return { ...c, hardware: { ...c.hardware, items } };
    });
  const setLayerCfg = (id: string, patch: Partial<EmbroideryLayer>) =>
    setCfg((c) => ({ ...c, embroidery: c.embroidery.map((l) => (l.id === id ? { ...l, ...patch } : l)) }));
  const toggle = (s: Section) => setOpen((o) => (o === s ? ("" as Section) : s));

  async function save(asNew: boolean) {
    if (!current.name.trim()) { setMsg({ error: "Дайте варіанту назву" }); return; }
    setSaving(true); setMsg(null);
    try {
      let preview: string | null = null;
      const blob = await scene.current?.snapshot();
      if (blob) preview = await upload(new File([blob], "preview.png", { type: "image/png" }), "preview").catch(() => null);
      const r = await fetch("/api/admin/designer", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ id: asNew ? null : current.id, name: current.name, config: cfg, preview }),
      });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error || "Не вдалося зберегти");
      setRows(j.items);
      setCurrent((c) => ({ ...c, id: j.id }));
      setMsg({ ok: "Збережено" });
    } catch (e) {
      setMsg({ error: (e as Error).message });
    } finally {
      setSaving(false);
    }
  }
  async function load(id: number) {
    const r = await fetch(`/api/admin/designer?id=${id}`);
    const j = await r.json();
    if (!r.ok) { setMsg({ error: j.error || "Не вдалося відкрити" }); return; }
    setCfg(() => sanitize(j.config));
    setCurrent({ id: j.id, name: j.name });
    setMsg({ ok: `Відкрито «${j.name}»` });
  }
  async function hide(id: number) {
    if (!confirm("Сховати цей варіант зі списку?")) return;
    const r = await fetch(`/api/admin/designer?id=${id}`, { method: "DELETE" });
    const j = await r.json();
    if (r.ok) setRows(j.items);
    if (current.id === id) setCurrent((c) => ({ ...c, id: null }));
  }

  const sel = cfg.embroidery.find((l) => l.id === layer) ?? null;
  const p = part ? cfg.parts[part] : null;
  const inherit = (id: PartId) => (PART_META[id].group === "base" ? cfg.base : cfg.trim);
  const views: [View, string][] = [["front", "Перед"], ["back", "Спина"], ["side", "Бік"]];

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_380px]">
      {/* 3D */}
      <div className="lg:sticky lg:top-4 lg:self-start">
        <div className="relative h-[62vh] min-h-[380px] overflow-hidden rounded-m border border-line bg-[radial-gradient(ellipse_at_50%_35%,#fbf8f2,#ece5d8)] lg:h-[calc(100vh-150px)]">
          <div ref={host} className="absolute inset-0" />
          {!ready && <p className="body-s absolute inset-0 grid place-items-center text-fg-muted">Завантажую 3D…</p>}
          <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
            {views.map(([v, l]) => <button key={v} type="button" className="chip bg-surface" onClick={() => { scene.current?.view(v); setSpin(false); }}>{l}</button>)}
            <button type="button" className="chip bg-surface" aria-pressed={spin} onClick={() => setSpin((s) => !s)}>{spin ? "Зупинити" : "Обертати"}</button>
            <button type="button" className="chip bg-surface" onClick={undo} title="Ctrl+Z">Скасувати</button>
          </div>
          <div className="absolute bottom-3 left-3 right-3 flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-s border border-line bg-surface p-0.5" role="group" aria-label="Що робить клік по куртці">
              <button type="button" aria-pressed={mode === "part"} onClick={() => setMode("part")} className={`caption rounded-xs px-3 py-1.5 ${mode === "part" ? "bg-primary text-on-primary" : "text-fg-muted"}`}>Клік: деталь</button>
              <button type="button" aria-pressed={mode === "place"} onClick={() => { setMode("place"); setOpen("embroidery"); }} className={`caption rounded-xs px-3 py-1.5 ${mode === "place" ? "bg-primary text-on-primary" : "text-fg-muted"}`}>Клік: поставити вишивку</button>
            </div>
            <p className="caption text-fg-subtle">
              {mode === "place" ? (sel ? `Клікніть по куртці — туди переїде «${sel.motif === "image" ? "своя картинка" : MOTIF_LABELS[sel.motif]}»` : "Спершу виберіть вишивку праворуч") : "Крутіть мишкою, клікніть по деталі, щоб її змінити"}
            </p>
          </div>
        </div>
      </div>

      {/* Панель */}
      <div className="rounded-m border border-line bg-surface px-4">
        <Block id="variants" title="Варіанти" open={open === "variants"} onToggle={toggle}>
          <label className="block">
            <span className="caption mb-1 block text-fg-muted">Назва</span>
            <input className="input w-full" value={current.name} maxLength={80} onChange={(e) => setCurrent((c) => ({ ...c, name: e.target.value }))} />
          </label>
          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn btn-primary btn-s" disabled={saving} onClick={() => save(false)}>{saving ? "Зберігаю…" : current.id ? "Зберегти" : "Зберегти варіант"}</button>
            {current.id && <button type="button" className="btn btn-secondary btn-s" disabled={saving} onClick={() => save(true)}>Зберегти як новий</button>}
            <button type="button" className="btn btn-s" onClick={() => { setCfg(() => horseJacket()); setCurrent({ id: null, name: "Квітковий кінь — варіант" }); }}>Почати з «Квіткового коня»</button>
          </div>
          {msg && <p role={msg.error ? "alert" : "status"} className={`body-s rounded-s px-3 py-2 ${msg.error ? "bg-[#b3261e14] text-error" : "bg-[#3f6b3a14] text-success"}`}>{msg.error || msg.ok}</p>}
          {rows.length ? (
            <ul className="grid grid-cols-3 gap-2">
              {rows.map((r) => (
                <li key={r.id} className={`group relative overflow-hidden rounded-s border ${current.id === r.id ? "border-primary" : "border-line"}`}>
                  <button type="button" onClick={() => load(r.id)} className="block w-full text-left">
                    {r.preview
                      // eslint-disable-next-line @next/next/no-img-element
                      ? <img src={r.preview} alt="" className="aspect-square w-full object-cover" />
                      : <span className="grid aspect-square place-items-center bg-surface-alt text-fg-subtle">—</span>}
                    <span className="caption block truncate px-1.5 py-1">{r.name}</span>
                  </button>
                  <button type="button" onClick={() => hide(r.id)} aria-label={`Сховати «${r.name}»`} className="caption absolute right-1 top-1 hidden rounded-xs bg-surface/90 px-1.5 group-hover:block">✕</button>
                </li>
              ))}
            </ul>
          ) : <p className="caption text-fg-subtle">Збережених варіантів ще немає.</p>}
        </Block>

        <Block id="colors" title="Основа й оздоблення" open={open === "colors"} onToggle={toggle}>
          <div className="space-y-1.5">
            <p className="caption text-fg-muted">Основа — полички, спинка, рукави</p>
            <Color label="Колір основи" value={cfg.base} onChange={(v) => setCfg((c) => ({ ...c, base: v }))} />
          </div>
          <div className="space-y-1.5">
            <p className="caption text-fg-muted">Оздоблення — кокетка, комір, манжети, планка, пояс, клапани</p>
            <Color label="Колір оздоблення" value={cfg.trim} onChange={(v) => setCfg((c) => ({ ...c, trim: v }))} />
          </div>
          <div className="flex flex-wrap gap-1.5">
            {PRESETS.map((pr) => (
              <button key={pr.label} type="button" className="chip" onClick={() => setCfg((c) => ({ ...c, ...pr.v }))}>
                <span className="mr-1.5 inline-block size-3 rounded-full border border-line" style={{ background: pr.v.base }} />{pr.label}
              </button>
            ))}
          </div>
          <p className="caption text-fg-subtle">Деталь без свого кольору бере колір своєї групи. Свій колір — у розділі «Деталі».</p>
        </Block>

        <Block id="parts" title="Деталі" open={open === "parts"} onToggle={toggle}>
          <Check label="Симетрично: ліва деталь = права" checked={cfg.symmetric} onChange={(v) => setCfg((c) => ({ ...c, symmetric: v }))} />
          <div className="space-y-1.5">
            <p className="caption text-fg-muted">Кишені спереду</p>
            <div className="flex flex-wrap gap-x-4 gap-y-2">
              {POCKET_SETS.map((ps) => (
                <Check key={ps.label} label={ps.label} checked={ps.parts.some((id) => !cfg.parts[id].hidden)}
                  onChange={(v) => {
                    setCfg((c) => ({ ...c, parts: { ...c.parts, [ps.parts[0]]: { ...c.parts[ps.parts[0]], hidden: !v }, [ps.parts[1]]: { ...c.parts[ps.parts[1]], hidden: !v } } }));
                    if (v) setPart(ps.parts[0]);
                  }} />
              ))}
            </div>
          </div>
          <ul className="grid grid-cols-2 gap-1.5">
            {PART_IDS.map((id) => {
              const pc = cfg.parts[id];
              return (
                <li key={id}>
                  <button type="button" onClick={() => setPart(id)} aria-pressed={part === id}
                    className={`caption flex w-full items-center gap-2 rounded-s border px-2 py-1.5 text-left ${part === id ? "border-primary bg-primary-soft" : "border-line"}`}>
                    <span className="inline-block size-3.5 shrink-0 rounded-full border border-line" style={{ background: pc.image ? "conic-gradient(#c96,#69c,#9c6,#c96)" : pc.color ?? inherit(id) }} />
                    <span className={`truncate ${pc.hidden ? "text-fg-subtle line-through" : ""}`}>{PART_META[id].label}</span>
                  </button>
                </li>
              );
            })}
          </ul>
          {part && p && (
            <div className="space-y-3 rounded-s bg-surface-alt p-3">
              <p className="body-s font-bold">{PART_META[part].label}</p>
              {HIDEABLE.includes(part) && <Check label="Прибрати деталь" checked={p.hidden} onChange={(v) => setPartCfg(part, { hidden: v })} />}
              <Check label={`Колір як у групи (${PART_META[part].group === "base" ? "основа" : "оздоблення"})`} checked={p.color === null}
                onChange={(v) => setPartCfg(part, { color: v ? null : inherit(part) })} />
              {p.color !== null && <Color label="Колір деталі" value={p.color} onChange={(v) => setPartCfg(part, { color: v })} />}
              <div className="space-y-2">
                <p className="caption text-fg-muted">Картинка на деталі — принт, вставка з іншої тканини, шкіра, хутро</p>
                <ImagePick value={p.image} onChange={(v) => setPartCfg(part, { image: v })} />
                {p.image && (
                  <>
                    <div className="flex gap-1.5">
                      <button type="button" className="chip" aria-pressed={p.fit === "tile"} onClick={() => setPartCfg(part, { fit: "tile" })}>Плиткою</button>
                      <button type="button" className="chip" aria-pressed={p.fit === "fit"} onClick={() => setPartCfg(part, { fit: "fit" })}>На всю деталь</button>
                    </div>
                    {p.fit === "tile" && <Range label="Розмір плитки" unit=" см" value={p.scale} min={2} max={60} onChange={(v) => setPartCfg(part, { scale: v })} />}
                    <Check label="Тонувати кольором деталі" checked={p.tint} onChange={(v) => setPartCfg(part, { tint: v, color: v && p.color === null ? inherit(part) : p.color })} />
                  </>
                )}
              </div>
            </div>
          )}
        </Block>

        <Block id="tape" title="Стрічка на кокетці" open={open === "tape"} onToggle={toggle}>
          <Check label="Є стрічка" checked={cfg.tape.on} onChange={(v) => setCfg((c) => ({ ...c, tape: { ...c.tape, on: v } }))} />
          {cfg.tape.on && (
            <>
              <div className="space-y-1.5">
                <p className="caption text-fg-muted">Своя картинка стрічки (фото тесьми, орнамент). Повторюється вздовж кокетки</p>
                <ImagePick value={cfg.tape.image} onChange={(v) => setCfg((c) => ({ ...c, tape: { ...c.tape, image: v } }))} label="Завантажити стрічку" />
              </div>
              {!cfg.tape.image && (
                <div className="space-y-1.5">
                  <p className="caption text-fg-muted">Колір етно-орнаменту за замовчуванням</p>
                  <Color label="Колір стрічки" value={cfg.tape.color} onChange={(v) => setCfg((c) => ({ ...c, tape: { ...c.tape, color: v } }))} />
                </div>
              )}
              <Range label="Ширина" unit=" см" value={cfg.tape.width} min={1} max={8} step={0.5} onChange={(v) => setCfg((c) => ({ ...c, tape: { ...c.tape, width: v } }))} />
              <Range label="Довжина візерунка" unit=" см" value={cfg.tape.repeat} min={2} max={30} step={0.5} onChange={(v) => setCfg((c) => ({ ...c, tape: { ...c.tape, repeat: v } }))} />
            </>
          )}
        </Block>

        <Block id="fringe" title="Бахрома" open={open === "fringe"} onToggle={toggle}>
          <Check label="Є бахрома" checked={cfg.fringe.on} onChange={(v) => setCfg((c) => ({ ...c, fringe: { ...c.fringe, on: v } }))} />
          {cfg.fringe.on && (
            <>
              <ul className="grid grid-cols-2 gap-1.5">
                {FRINGE_IDS.map((id) => {
                  const f = cfg.fringe.parts[id];
                  return (
                    <li key={id} className="flex items-center gap-1.5">
                      <input type="checkbox" aria-label={`Бахрома: ${FRINGE_META[id].label}`} checked={f.on} onChange={(e) => setFringePart(id, { on: e.target.checked })} className="size-4 shrink-0 accent-[var(--ws-primary)]" />
                      <button type="button" onClick={() => setFringeId(id)} aria-pressed={fringeId === id}
                        className={`caption flex min-w-0 flex-1 items-center gap-2 rounded-s border px-2 py-1.5 text-left ${fringeId === id ? "border-primary bg-primary-soft" : "border-line"}`}>
                        <span className="inline-block size-3.5 shrink-0 rounded-full border border-line" style={{ background: f.color2 ? `linear-gradient(90deg, ${f.color} 50%, ${f.color2} 50%)` : f.color }} />
                        <span className={`truncate ${f.on ? "" : "text-fg-subtle line-through"}`}>{FRINGE_META[id].label}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
              <div className="space-y-3 rounded-s bg-surface-alt p-3">
                <p className="body-s font-bold">Бахрома: {FRINGE_META[fringeId].label.toLowerCase()}</p>
                <Check label="Є на цьому шматку" checked={cfg.fringe.parts[fringeId].on} onChange={(v) => setFringePart(fringeId, { on: v })} />
                <Color label="Колір бахроми" value={cfg.fringe.parts[fringeId].color} onChange={(v) => setFringePart(fringeId, { color: v })} />
                <Check label="Другий колір (через три нитки)" checked={cfg.fringe.parts[fringeId].color2 !== null} onChange={(v) => setFringePart(fringeId, { color2: v ? "#b8613c" : null })} />
                {cfg.fringe.parts[fringeId].color2 !== null && <Color label="Другий колір бахроми" value={cfg.fringe.parts[fringeId].color2} onChange={(v) => setFringePart(fringeId, { color2: v })} />}
                <Range label="Довжина" unit=" см" value={cfg.fringe.parts[fringeId].length} min={3} max={30} onChange={(v) => setFringePart(fringeId, { length: v })} />
                <Range label="Густота, ниток на 10 см" value={cfg.fringe.parts[fringeId].density} min={10} max={140} step={5} onChange={(v) => setFringePart(fringeId, { density: v })} />
                <button type="button" className="btn btn-s" onClick={() => setCfg((c) => ({ ...c, fringe: { ...c.fringe, parts: Object.fromEntries(FRINGE_IDS.map((id) => [id, { ...c.fringe.parts[fringeId], on: c.fringe.parts[id].on }])) as Record<FringeId, FringePart> } }))}>
                  Такі ж на всіх шматках
                </button>
              </div>
              <p className="caption text-fg-subtle">Клікніть по бахромі на куртці — відкриється її шматок. «Симетрично» з «Деталей» зв'язує лівий і правий.</p>
            </>
          )}
        </Block>

        <Block id="embroidery" title="Вишивка" open={open === "embroidery"} onToggle={toggle}>
          <ul className="space-y-1.5">
            {cfg.embroidery.map((l) => (
              <li key={l.id}>
                <button type="button" onClick={() => setLayer(l.id)} aria-pressed={layer === l.id}
                  className={`caption flex w-full items-center gap-2 rounded-s border px-2 py-1.5 text-left ${layer === l.id ? "border-primary bg-primary-soft" : "border-line"}`}>
                  <span className="inline-flex gap-0.5">{l.colors.map((c, i) => <span key={i} className="inline-block size-3 rounded-full border border-line" style={{ background: c }} />)}</span>
                  <span className="flex-1 truncate">{l.motif === "image" ? "Своя картинка" : MOTIF_LABELS[l.motif]} · {SURFACE_LABEL[l.surface]} · {Math.round(l.size)} см</span>
                </button>
              </li>
            ))}
          </ul>
          <div className="flex flex-wrap gap-1.5">
            <span className="caption self-center text-fg-muted">Додати:</span>
            {(["body", "sleeveL", "sleeveR"] as Surface[]).map((s) => (
              <button key={s} type="button" className="chip" disabled={cfg.embroidery.length >= 12}
                onClick={() => { const l = newLayer(s); setCfg((c) => ({ ...c, embroidery: [...c.embroidery, l] })); setLayer(l.id); }}>
                + {s === "body" ? "на спину" : SURFACE_LABEL[s].toLowerCase()}
              </button>
            ))}
          </div>
          {sel && (
            <div className="space-y-3 rounded-s bg-surface-alt p-3">
              <label className="block">
                <span className="caption mb-1 block text-fg-muted">Мотив</span>
                <select className="input w-full" value={sel.motif} onChange={(e) => setLayerCfg(sel.id, { motif: e.target.value as EmbroideryLayer["motif"] })}>
                  {MOTIF_KEYS.map((m) => <option key={m} value={m}>{MOTIF_LABELS[m]}</option>)}
                  <option value="image">Своя картинка / ескіз</option>
                </select>
              </label>
              {sel.motif === "image" && (
                <div className="space-y-1.5">
                  <ImagePick value={sel.image} onChange={(v) => setLayerCfg(sel.id, { image: v })} label="Завантажити ескіз" />
                  <p className="caption text-fg-subtle">Біле тло прибирається саме. PNG з прозорістю — найкраще.</p>
                </div>
              )}
              <div className="flex flex-wrap gap-1.5">
                {COLOR_MODES.filter((m) => m.v !== "original" || sel.motif === "image" || !!MOTIF_IMAGES[sel.motif]).map((m) => (
                  <button key={m.v} type="button" className="chip" aria-pressed={sel.colorMode === m.v} onClick={() => setLayerCfg(sel.id, { colorMode: m.v })}>{m.label}</button>
                ))}
              </div>
              {sel.colorMode !== "original" && (
                <div className="space-y-2">
                  {(sel.colorMode === "mono" ? [0] : [0, 1, 2]).map((i) => (
                    <div key={i} className="flex items-center justify-between gap-2">
                      <span className="caption text-fg-muted">{sel.colorMode === "mono" ? "Нитка" : ["Основна нитка", sel.motif === "image" ? "Тіні" : "Контур", "Відблиски"][i]}</span>
                      <Color label={`Колір нитки ${i + 1}`} value={sel.colors[i]} onChange={(v) => { const cs = [...sel.colors] as [string, string, string]; cs[i] = v; setLayerCfg(sel.id, { colors: cs }); }} />
                    </div>
                  ))}
                </div>
              )}
              <Range label="Розмір" unit=" см" value={sel.size} min={2} max={50} step={0.5} onChange={(v) => setLayerCfg(sel.id, { size: v })} />
              <Range label="Поворот" unit="°" value={sel.rotation} min={-180} max={180} onChange={(v) => setLayerCfg(sel.id, { rotation: v })} />
              {sel.surface === "body" ? (
                <>
                  <Range label="Навколо тулуба (0 — центр переду, 180 — центр спини)" unit="°" value={((sel.a * 180) / Math.PI + 360) % 360} min={0} max={360}
                    onChange={(v) => setLayerCfg(sel.id, { a: (v * Math.PI) / 180 })} />
                  <Range label="Висота від низу" unit=" см" value={sel.b * 100} min={2} max={62} step={0.5} onChange={(v) => setLayerCfg(sel.id, { b: v / 100 })} />
                </>
              ) : (
                <>
                  <Range label="Від плеча" unit=" см" value={sel.a * 100} min={0} max={60} step={0.5} onChange={(v) => setLayerCfg(sel.id, { a: v / 100 })} />
                  <Range label="Навколо рукава" unit="°" value={((sel.b * 180) / Math.PI + 360) % 360} min={0} max={360} onChange={(v) => setLayerCfg(sel.id, { b: (v * Math.PI) / 180 })} />
                </>
              )}
              <Check label="Штрихи гладді" checked={sel.satin} onChange={(v) => setLayerCfg(sel.id, { satin: v })} />
              <div className="flex flex-wrap gap-2">
                <button type="button" className="btn btn-secondary btn-s" onClick={() => setMode("place")}>Поставити кліком</button>
                <button type="button" className="btn btn-s" onClick={() => { const l = { ...sel, id: newLayer().id, a: sel.surface === "body" ? sel.a + 0.4 : sel.a + 0.08 }; setCfg((c) => ({ ...c, embroidery: [...c.embroidery, l] })); setLayer(l.id); }} disabled={cfg.embroidery.length >= 12}>Копія</button>
                <button type="button" className="btn btn-s text-error" onClick={() => { setCfg((c) => ({ ...c, embroidery: c.embroidery.filter((l) => l.id !== sel.id) })); setLayer(null); }}>Прибрати</button>
              </div>
            </div>
          )}
        </Block>

        <Block id="lining" title="Підкладка" open={open === "lining"} onToggle={toggle}>
          <div className="flex flex-wrap gap-1.5">
            {([["none", "Без підкладки"], ["fabric", "Тканина"], ["fur", "Хутро"]] as const).map(([v, l]) => (
              <button key={v} type="button" className="chip" aria-pressed={cfg.lining.type === v} onClick={() => setCfg((c) => ({ ...c, lining: { ...c.lining, type: v } }))}>{l}</button>
            ))}
          </div>
          {cfg.lining.type !== "none" && <Color label="Колір підкладки" value={cfg.lining.color} onChange={(v) => setCfg((c) => ({ ...c, lining: { ...c.lining, color: v } }))} />}
          {cfg.lining.type === "fur" && <Check label="Хутряний комір" checked={cfg.lining.furCollar} onChange={(v) => setCfg((c) => ({ ...c, lining: { ...c.lining, furCollar: v } }))} />}
          <p className="caption text-fg-subtle">Підкладку видно знизу й у рукавах — нахиліть куртку мишкою.</p>
        </Block>

        <Block id="hardware" title="Фурнітура й строчка" open={open === "hardware"} onToggle={toggle}>
          <div className="space-y-1.5">
            <p className="caption text-fg-muted">Застібка</p>
            <div className="flex flex-wrap gap-1.5">
              {([["buttons", "Ґудзики"], ["zipper", "Блискавка"]] as const).map(([v, l]) => (
                <button key={v} type="button" className="chip" aria-pressed={cfg.hardware.closure === v} onClick={() => setCfg((c) => ({ ...c, hardware: { ...c.hardware, closure: v } }))}>{l}</button>
              ))}
            </div>
            {cfg.hardware.closure === "zipper" && (
              <Color label="Колір тасьми блискавки" value={cfg.hardware.zipperColor} onChange={(v) => setCfg((c) => ({ ...c, hardware: { ...c.hardware, zipperColor: v } }))} />
            )}
          </div>
          <label className="block">
            <span className="caption mb-1 block text-fg-muted">Тип ґудзиків</span>
            <select className="input w-full" value={cfg.hardware.style}
              onChange={(e) => {
                const style = e.target.value as DesignConfig["hardware"]["style"], color = BUTTON_DEFAULT_COLOR[style];
                setCfg((c) => ({ ...c, hardware: { ...c.hardware, style, items: Object.fromEntries(HARDWARE_IDS.map((id) => [id, { ...c.hardware.items[id], color }])) as Record<HardwareId, HardwareItem> } }));
              }}>
              {BUTTON_STYLES.map((b) => <option key={b} value={b}>{BUTTON_LABELS[b]}</option>)}
            </select>
          </label>
          <ul className="space-y-2">
            {HARDWARE_IDS.map((id) => {
              const it = cfg.hardware.items[id];
              const host = id === "placket" ? null : cfg.parts[id];
              const label = id === "placket" ? (cfg.hardware.closure === "zipper" ? "Блискавка" : "Ґудзики планки") : HARDWARE_META[id].label;
              return (
                <li key={id} className="flex flex-wrap items-center justify-between gap-2">
                  <Check label={host?.hidden ? `${label} (деталь прибрана)` : label} checked={it.on} onChange={(v) => setHw(id, { on: v })} />
                  {it.on && <Color label={`Колір: ${label}`} value={it.color} onChange={(v) => setHw(id, { color: v })} />}
                </li>
              );
            })}
          </ul>
          <div className="space-y-1.5 border-t border-line pt-3">
            <Check label="Контрастна строчка" checked={cfg.stitch.on} onChange={(v) => setCfg((c) => ({ ...c, stitch: { ...c.stitch, on: v } }))} />
            {cfg.stitch.on && <Color label="Колір строчки" value={cfg.stitch.color} onChange={(v) => setCfg((c) => ({ ...c, stitch: { ...c.stitch, color: v } }))} />}
          </div>
        </Block>
        <p className="caption py-4 text-fg-subtle">Це прикидка, а не викрійка: пропорції умовні, вишивка й тканини — для оцінки кольорів і розкладки.</p>
      </div>
    </div>
  );
}
