"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { heroActiveAction, heroDeleteAction, heroOrderAction, heroSaveAction, type ActionState } from "@/app/admin/actions";
import { Field } from "@/components/admin/ui";
import { Icon } from "@/components/Icon";

export type HeroItem = {
  id: number; thumb: string; w: number; h: number;
  slug: string; href: string; titleUk: string; titleEn: string; altUk: string; altEn: string; active: boolean;
};
type Prod = { slug: string; name: string; price: string };
type Up = { key: number; name: string; pct: number; error?: string; done?: boolean };

const MAX_MB = 10;
const TYPES = ["image/jpeg", "image/png", "image/webp"];

export function HeroBoard({ items, products }: { items: HeroItem[]; products: Prod[] }) {
  const router = useRouter();
  const [order, setOrder] = useState(items.map((x) => x.id));
  const [msg, setMsg] = useState<ActionState>(null);
  const [pending, start] = useTransition();
  const [drag, setDrag] = useState<number | null>(null);
  const [over, setOver] = useState<number | null>(null);
  const byId = new Map(items.map((x) => [x.id, x]));
  const idsKey = items.map((x) => x.id).join(",");

  // Сервер віддав новий список (завантаження, видалення) — беремо його порядок.
  useEffect(() => setOrder(idsKey ? idsKey.split(",").map(Number) : []), [idsKey]);

  const saveOrder = (next: number[]) => {
    const prev = order;
    setOrder(next);
    start(async () => {
      const r = await heroOrderAction(next);
      setMsg(r);
      if (r?.error) setOrder(prev);
      else router.refresh();
    });
  };
  const move = (id: number, d: number) => {
    const k = order.indexOf(id), to = k + d;
    if (k < 0 || to < 0 || to >= order.length) return;
    const next = [...order];
    next.splice(k, 1);
    next.splice(to, 0, id);
    saveOrder(next);
    // Фокус лишається на тій самій кнопці слайду, що переїхав.
    requestAnimationFrame(() => document.getElementById(`hero-${id}-${d < 0 ? "up" : "down"}`)?.focus());
  };
  const dropOn = (target: number) => {
    if (drag == null || drag === target) return;
    const next = order.filter((x) => x !== drag);
    next.splice(next.indexOf(target) + (order.indexOf(drag) < order.indexOf(target) ? 1 : 0), 0, drag);
    saveOrder(next);
  };
  const run = (fn: () => Promise<ActionState>) => start(async () => {
    const r = await fn();
    setMsg(r);
    if (!r?.error) router.refresh();
  });

  const shown = order.map((id) => byId.get(id)).filter(Boolean) as HeroItem[];
  const activeCount = shown.filter((x) => x.active).length;

  return (
    <>
      <Uploader onDone={() => router.refresh()} />

      <section aria-labelledby="hero-list" className="space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="hero-list" className="h5">Слайди</h2>
          <p className="caption text-fg-subtle">
            {shown.length ? `На головній: ${activeCount} з ${shown.length}${activeCount ? "" : " — показуються куртки з каталогу"}` : "Ще немає жодного слайду"}
          </p>
        </div>
        {msg?.error && <p role="alert" className="body-s rounded-s bg-[#b3261e14] px-3 py-2 text-error">{msg.error}</p>}
        {msg?.ok && <p role="status" className="body-s rounded-s bg-[#3f6b3a14] px-3 py-2 text-success">{msg.ok}</p>}

        <ol className="space-y-3">
          {shown.map((it, k) => (
            <li
              key={it.id}
              id={`hero-${it.id}`}
              onDragOver={(e) => { if (drag != null) { e.preventDefault(); setOver(it.id); } }}
              onDragLeave={() => setOver((o) => (o === it.id ? null : o))}
              onDrop={(e) => { e.preventDefault(); dropOn(it.id); setDrag(null); setOver(null); }}
              className={`rounded-m border bg-surface p-3 sm:p-4 ${over === it.id && drag !== it.id ? "border-primary" : "border-line"} ${drag === it.id ? "opacity-50" : ""}`}
            >
              <div className="flex flex-wrap items-center gap-3">
                <span
                  draggable
                  onDragStart={(e) => {
                    setDrag(it.id);
                    e.dataTransfer.effectAllowed = "move";
                    e.dataTransfer.setData("text/plain", String(it.id));
                    const li = document.getElementById(`hero-${it.id}`);
                    if (li) e.dataTransfer.setDragImage(li, 24, 24);
                  }}
                  onDragEnd={() => { setDrag(null); setOver(null); }}
                  title="Перетягніть, щоб змінити порядок"
                  className="hidden h-10 w-6 cursor-grab select-none place-items-center text-fg-subtle active:cursor-grabbing lg:grid"
                  aria-hidden
                >
                  <svg width="12" height="20" viewBox="0 0 12 20" fill="currentColor"><circle cx="3" cy="4" r="1.6" /><circle cx="9" cy="4" r="1.6" /><circle cx="3" cy="10" r="1.6" /><circle cx="9" cy="10" r="1.6" /><circle cx="3" cy="16" r="1.6" /><circle cx="9" cy="16" r="1.6" /></svg>
                </span>
                <span className="label-s w-6 text-center tabular-nums text-fg-subtle">{k + 1}</span>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={it.thumb} alt="" width={it.w} height={it.h} className="h-16 w-24 shrink-0 rounded-s bg-surface-alt object-cover" />
                <div className="min-w-0 flex-1">
                  <p className="body-s truncate font-medium">{label(it, products)}</p>
                  <p className={`caption ${it.active ? "text-success" : "text-fg-subtle"}`}>
                    {it.active ? "Показується" : it.altUk ? "Приховано" : "Новий: заповніть опис фото й увімкніть"}
                  </p>
                </div>
                <div className="flex items-center gap-1">
                  <button id={`hero-${it.id}-up`} type="button" className="icon-btn border border-line" disabled={pending || k === 0} onClick={() => move(it.id, -1)} aria-label={`Вище: слайд ${k + 1}`}>
                    <span className="rotate-180"><Icon name="chevronDown" size={18} /></span>
                  </button>
                  <button id={`hero-${it.id}-down`} type="button" className="icon-btn border border-line" disabled={pending || k === shown.length - 1} onClick={() => move(it.id, 1)} aria-label={`Нижче: слайд ${k + 1}`}>
                    <Icon name="chevronDown" size={18} />
                  </button>
                </div>
              </div>

              <details className="mt-3 border-t border-line pt-3">
                <summary className="body-s flex min-h-10 cursor-pointer items-center font-medium text-primary">Підпис, посилання й опис фото</summary>
                <SlideForm it={it} products={products} />
              </details>

              <div className="mt-3 flex flex-wrap gap-2 border-t border-line pt-3">
                <button
                  type="button"
                  className="btn btn-secondary btn-s"
                  aria-pressed={it.active}
                  disabled={pending}
                  onClick={() => run(() => heroActiveAction(it.id, !it.active))}
                >
                  {it.active ? "Приховати" : "Показати на головній"}
                </button>
                <button
                  type="button"
                  className="btn btn-s ml-auto text-error hover:bg-[#b3261e14]"
                  disabled={pending}
                  onClick={() => { if (confirm(`Видалити слайд ${k + 1} з головної? Фото лишиться в архіві на сервері.`)) run(() => heroDeleteAction(it.id)); }}
                >
                  <Icon name="trash" size={16} /> Видалити
                </button>
              </div>
            </li>
          ))}
        </ol>
      </section>
    </>
  );
}

function label(it: HeroItem, products: Prod[]) {
  const p = products.find((x) => x.slug === it.slug);
  if (p) return `${p.name} · ${p.price}`;
  return it.titleUk || it.altUk || "Без підпису";
}

// Своя форма, а не ActionForm: дія через form action у React 19 очищує поля після відповіді,
// і при помилці (криве посилання, порожній опис) власник втратив би все набране.
function SlideForm({ it, products }: { it: HeroItem; products: Prod[] }) {
  const router = useRouter();
  const [slug, setSlug] = useState(it.slug);
  const [st, setSt] = useState<ActionState>(null);
  const [saving, start] = useTransition();
  return (
    <form
      className="mt-3 space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        start(async () => {
          const r = await heroSaveAction(null, fd);
          setSt(r);
          if (!r?.error) router.refresh();
        });
      }}
    >
      <input type="hidden" name="id" value={it.id} />
      <Field label="Товар" hint="З товаром підпис і посилання беруться з каталогу: назва й актуальна ціна.">
        <select name="slug" value={slug} onChange={(e) => setSlug(e.target.value)} className="input">
          <option value="">— Без товару: свій підпис —</option>
          {products.map((p) => <option key={p.slug} value={p.slug}>{p.name} · {p.price}</option>)}
        </select>
      </Field>
      {!slug && (
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Підпис українською" hint="Необовʼязково. Без підпису — лише фото.">
            <input name="title_uk" defaultValue={it.titleUk} maxLength={80} className="input" />
          </Field>
          <Field label="Підпис англійською" hint="Порожньо — як українською.">
            <input name="title_en" defaultValue={it.titleEn} maxLength={80} className="input" />
          </Field>
          <Field label="Посилання" hint="Сторінка сайту без мови, напр. /catalog або /custom, чи повна адреса https://…" className="sm:col-span-2">
            <input name="href" defaultValue={it.href} maxLength={300} inputMode="url" placeholder="/catalog" className="input" />
          </Field>
        </div>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Що на фото — українською *" hint="Для незрячих покупців і пошуковиків. Напр.: «Куртка з вишитим конем, вигляд зі спини».">
          <input name="alt_uk" defaultValue={it.altUk} maxLength={200} required className="input" />
        </Field>
        <Field label="Що на фото — англійською" hint="Порожньо — як українською.">
          <input name="alt_en" defaultValue={it.altEn} maxLength={200} className="input" />
        </Field>
      </div>
      <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? "Зберігаю…" : "Зберегти"}</button>
      {st?.error && <p role="alert" className="body-s rounded-s bg-[#b3261e14] px-3 py-2 text-error">{st.error}</p>}
      {st?.ok && <p role="status" className="body-s rounded-s bg-[#3f6b3a14] px-3 py-2 text-success">{st.ok}</p>}
    </form>
  );
}

// Завантаження: кнопка або перетягування, кілька файлів — по черзі, з відсотками.
function Uploader({ onDone }: { onDone: () => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [ups, setUps] = useState<Up[]>([]);
  const [hot, setHot] = useState(false);
  const busy = ups.some((u) => !u.done && !u.error);
  const seq = useRef(0);

  const patch = (key: number, p: Partial<Up>) => setUps((all) => all.map((u) => (u.key === key ? { ...u, ...p } : u)));

  const send = (f: File, key: number) =>
    new Promise<void>((resolve) => {
      const x = new XMLHttpRequest();
      x.open("POST", "/api/admin/hero");
      x.upload.onprogress = (e) => { if (e.lengthComputable) patch(key, { pct: Math.round((e.loaded / e.total) * 100) }); };
      x.onload = () => {
        let err = "";
        try { err = (JSON.parse(x.responseText) as { error?: string }).error || ""; } catch {}
        if (x.status === 201) patch(key, { pct: 100, done: true });
        else patch(key, { error: err || `Помилка ${x.status}` });
        resolve();
      };
      x.onerror = () => { patch(key, { error: "Немає звʼязку з сервером" }); resolve(); };
      const fd = new FormData();
      fd.append("file", f);
      x.send(fd);
    });

  const add = async (files: FileList | null) => {
    if (!files?.length) return;
    const list = Array.from(files).map((f) => ({ f, key: ++seq.current }));
    setUps((all) => [
      ...all.filter((u) => !u.done),
      ...list.map(({ f, key }) => ({
        key, name: f.name, pct: 0,
        error: !TYPES.includes(f.type) ? "Підходять лише фото JPEG, PNG або WebP" : f.size > MAX_MB * 1024 * 1024 ? `Файл більший за ${MAX_MB} МБ` : undefined,
      })),
    ]);
    let any = false;
    for (const { f, key } of list) {
      if (!TYPES.includes(f.type) || f.size > MAX_MB * 1024 * 1024) continue;
      await send(f, key);
      any = true;
    }
    if (input.current) input.current.value = "";
    if (any) onDone();
  };

  return (
    <section aria-labelledby="hero-upload" className="rounded-m border border-line bg-surface p-4 sm:p-5">
      <h2 id="hero-upload" className="h5 mb-3">Додати фото</h2>
      <div
        onDragOver={(e) => { if (e.dataTransfer.types.includes("Files")) { e.preventDefault(); setHot(true); } }}
        onDragLeave={() => setHot(false)}
        onDrop={(e) => { e.preventDefault(); setHot(false); add(e.dataTransfer.files); }}
        className={`flex flex-col items-center gap-3 rounded-m border border-dashed px-4 py-6 text-center ${hot ? "border-primary bg-primary-soft" : "border-line-strong"}`}
      >
        <Icon name="upload" size={24} />
        <p className="body-s text-fg-muted">
          <span className="max-lg:hidden">Перетягніть фото сюди або </span>оберіть на пристрої. JPEG, PNG чи WebP до {MAX_MB} МБ, можна кілька.
          <br />Краще горизонтальні або квадратні, від 1600 px по довгій стороні.
        </p>
        <button type="button" className="btn btn-primary btn-m" disabled={busy} onClick={() => input.current?.click()}>
          {busy ? "Завантажую…" : "Обрати фото"}
        </button>
        <input ref={input} type="file" accept={TYPES.join(",")} multiple className="hidden" onChange={(e) => add(e.target.files)} />
      </div>
      {ups.length > 0 && (
        <ul className="mt-3 space-y-2" aria-live="polite">
          {ups.map((u) => (
            <li key={u.key} className="body-s flex items-center gap-3">
              <span className="min-w-0 flex-1 truncate">{u.name}</span>
              {u.error ? <span className="shrink-0 text-error">{u.error}</span>
                : u.done ? <span className="flex shrink-0 items-center gap-1 text-success"><Icon name="check" size={16} /> Готово</span>
                : (
                  <span className="flex shrink-0 items-center gap-2 tabular-nums text-fg-muted">
                    <span className="block h-1 w-20 overflow-hidden rounded-xs bg-surface-alt"><span className="block h-full bg-primary" style={{ width: `${u.pct}%` }} /></span>
                    {u.pct}%
                  </span>
                )}
            </li>
          ))}
        </ul>
      )}
      {ups.some((u) => u.done) && <p className="caption mt-3 text-fg-subtle">Нові слайди внизу списку й поки приховані: заповніть опис фото й натисніть «Показати на головній».</p>}
    </section>
  );
}
