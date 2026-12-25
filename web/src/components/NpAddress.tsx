"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Icon } from "@/components/Icon";
import { useLang } from "@/components/LangProvider";

// Місто й відділення з довідника Нової пошти з автодоповненням.
// Довідник недоступний або клієнт не обрав зі списку — поле лишається звичайним текстом (ручне введення не блокуємо).
// У формі зʼявляються поля city, branch і приховані npCityRef, npWhRef.

type City = { ref: string; name: string; label: string; area: string };
type Wh = { ref: string; number: string; name: string; short: string; kind: string; maxKg: number };
export type NpMode = "np-branch" | "np-courier" | "up-branch";
// Швидкий вибір: найчастіші міста кнопками (як у Rozetka і Prom) — назва йде в пошук, збіг обираємо сам.
const POPULAR = ["Київ", "Львів", "Одеса", "Дніпро", "Харків"];

function useDebounced<T>(v: T, ms = 250) {
  const [d, setD] = useState(v);
  useEffect(() => {
    const t = setTimeout(() => setD(v), ms);
    return () => clearTimeout(t);
  }, [v, ms]);
  return d;
}

function Combo<T>({
  name, label, value, setValue, items, loading, open, setOpen, onPick, render, error, hint, placeholder, autoComplete, maxLength,
}: {
  name: string; label: string; value: string; setValue: (v: string) => void; items: T[]; loading: boolean; open: boolean; setOpen: (o: boolean) => void;
  onPick: (it: T) => void; render: (it: T) => React.ReactNode; error?: string; hint?: string; placeholder?: string; autoComplete?: string; maxLength: number;
}) {
  const id = useId();
  const { t } = useLang();
  const [active, setActive] = useState(-1);
  useEffect(() => setActive(-1), [items]);
  const show = open && (items.length > 0 || loading);
  return (
    <div className="relative">
      <label htmlFor={id} className="body-s mb-1.5 block font-medium">{label}</label>
      <input
        id={id} name={name} value={value} maxLength={maxLength} placeholder={placeholder} autoComplete={autoComplete}
        className="input" aria-invalid={!!error} role="combobox" aria-expanded={show} aria-controls={id + "-list"} aria-autocomplete="list"
        onChange={(e) => { setValue(e.target.value); setOpen(true); }}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        onKeyDown={(e) => {
          if (!show) return;
          if (e.key === "ArrowDown") { e.preventDefault(); setActive((a) => Math.min(items.length - 1, a + 1)); }
          else if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => Math.max(0, a - 1)); }
          else if (e.key === "Enter" && active >= 0) { e.preventDefault(); onPick(items[active]); setOpen(false); }
          else if (e.key === "Escape") setOpen(false);
        }}
      />
      {show && (
        <ul id={id + "-list"} role="listbox" className="anim-dropdown absolute inset-x-0 top-full z-30 mt-1 max-h-72 overflow-auto rounded-m border border-line bg-surface py-1 shadow-(--ws-shadow-m)">
          {loading && items.length === 0 ? (
            <li className="px-3 py-2" aria-busy="true">
              <span className="sr-only">{t({ uk: "Шукаємо…", en: "Searching…" })}</span>
              <span aria-hidden className="block space-y-2 py-1">
                <span className="skeleton block h-3 w-3/4 rounded-xs" />
                <span className="skeleton block h-3 w-1/2 rounded-xs" />
                <span className="skeleton block h-3 w-2/3 rounded-xs" />
              </span>
            </li>
          ) : items.map((it, i) => (
            <li
              key={i} role="option" aria-selected={i === active}
              className={`cursor-pointer px-3 py-2 ${i === active ? "bg-primary-soft" : "hover:bg-surface-alt"}`}
              onMouseDown={(e) => { e.preventDefault(); onPick(it); setOpen(false); }}
            >{render(it)}</li>
          ))}
        </ul>
      )}
      {error ? <span className="caption mt-1 flex items-center gap-1 text-error" role="alert"><Icon name="alert" size={14} />{error}</span> : hint ? <span className="caption mt-1 block text-fg-subtle">{hint}</span> : null}
    </div>
  );
}

export function NpAddress({ mode, errors = {}, initial }: { mode: NpMode; errors?: { city?: string; branch?: string }; initial?: { city?: string; branch?: string; cityRef?: string; whRef?: string } }) {
  const np = mode !== "up-branch";
  const { t } = useLang();
  const [city, setCity] = useState(initial?.city || "");
  const [cityRef, setCityRef] = useState(initial?.cityRef || "");
  const [branch, setBranch] = useState(initial?.branch || "");
  const [whRef, setWhRef] = useState(initial?.whRef || "");
  const [cities, setCities] = useState<City[]>([]);
  const [whs, setWhs] = useState<Wh[]>([]);
  const [cOpen, setCOpen] = useState(false);
  const [wOpen, setWOpen] = useState(false);
  const [cLoad, setCLoad] = useState(false);
  const [wLoad, setWLoad] = useState(false);
  const [down, setDown] = useState(false);
  const cq = useDebounced(city), wq = useDebounced(branch);
  const picked = useRef({ city: initial?.city || "", branch: initial?.branch || "" });
  const autoPick = useRef("");

  // Пошук міста — лише поки текст не збігається з обраним зі списку.
  useEffect(() => {
    if (!np || cq.trim().length < 2 || cq === picked.current.city) { setCities([]); return; }
    if (/[a-z]/i.test(cq) && !/[а-яіїєґ]/i.test(cq)) { setCities([]); setDown(false); return; } // латиниця — довідник її не знає
    const ac = new AbortController();
    setCLoad(true);
    fetch(`/api/np/cities?q=${encodeURIComponent(cq)}`, { signal: ac.signal })
      .then((r) => r.json())
      .then((j) => {
        const items: City[] = j.items || [];
        setDown(!!j.error);
        const hit = autoPick.current && items.find((c) => c.name === autoPick.current);
        autoPick.current = "";
        if (hit) { pickCity(hit); setCOpen(false); return; }
        setCities(items);
      })
      .catch(() => {})
      .finally(() => setCLoad(false));
    return () => ac.abort();
  }, [cq, np]);

  useEffect(() => {
    if (mode !== "np-branch" || !cityRef || (wq && wq === picked.current.branch)) { if (!cityRef) setWhs([]); return; }
    const ac = new AbortController();
    setWLoad(true);
    const q = wq.replace(/^(відділення|поштомат)\s*№?\s*/i, "").trim();
    fetch(`/api/np/warehouses?city=${cityRef}&q=${encodeURIComponent(q)}`, { signal: ac.signal })
      .then((r) => r.json())
      .then((j) => { setWhs(j.items || []); setDown(!!j.error); })
      .catch(() => {})
      .finally(() => setWLoad(false));
    return () => ac.abort();
  }, [wq, cityRef, mode]);

  function pickCity(c: City) {
    picked.current.city = c.label; setCity(c.label); setCityRef(c.ref); setBranch(""); setWhRef(""); picked.current.branch = ""; setCities([]);
  }

  const branchLabel = mode === "np-courier" ? t({ uk: "Вулиця, будинок, квартира", en: "Street, building, flat" }) : mode === "up-branch" ? t({ uk: "Індекс або адреса відділення", en: "Postcode or branch address" }) : t({ uk: "Відділення або поштомат", en: "Branch or parcel locker" });
  // Довідник НП знає лише кирилицю: «Kyiv» — порожньо. Кажемо прямо, а не мовчимо (UX-аудит 25.12.2026, /en).
  const latin = /[a-z]/i.test(city) && !/[а-яіїєґ]/i.test(city);
  const cityHint = !np ? undefined
    : down ? t({ uk: "Довідник Нової пошти не відповідає — впишіть місто й відділення вручну, ми перевіримо", en: "Nova Poshta's directory isn't responding. Type the city and branch yourself and we'll check them" })
    : latin && !cityRef ? t({ uk: "Пишіть назву українською, напр. Київ", en: "Type the city in Ukrainian, e.g. Київ (Kyiv), Львів (Lviv)" })
    : !cityRef && city.length > 1 ? t({ uk: "Оберіть місто зі списку — так швидше відправимо", en: "Pick your city from the list so we can ship faster" }) : undefined;

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {np && !cityRef && !city && !down && (
        <div className="flex flex-wrap gap-2 sm:col-span-2" aria-label={t({ uk: "Популярні міста", en: "Popular cities" })}>
          {POPULAR.map((c) => (
            <button key={c} type="button" className="chip h-10 min-w-0 px-3 font-normal" onClick={() => { autoPick.current = c; setCity(c); }}>{c}</button>
          ))}
        </div>
      )}
      <input type="hidden" name="npCityRef" value={np ? cityRef : ""} />
      <input type="hidden" name="npWhRef" value={mode === "np-branch" ? whRef : ""} />
      {np ? (
        <Combo<City>
          name="city" label={t({ uk: "Місто", en: "City" })} value={city} maxLength={80} autoComplete="off" placeholder={t({ uk: "Почніть вводити назву", en: "Start typing the name" })}
          setValue={(v) => { setCity(v); if (v !== picked.current.city) { setCityRef(""); setWhRef(""); } }}
          items={cities} loading={cLoad} open={cOpen} setOpen={setCOpen} error={errors.city} hint={cityHint}
          onPick={pickCity}
          render={(c) => <><span className="body-s block">{c.name}</span><span className="caption text-fg-subtle">{c.label}</span></>}
        />
      ) : (
        <label className="block">
          <span className="body-s mb-1.5 block font-medium">{t({ uk: "Місто", en: "City" })}</span>
          <input name="city" value={city} onChange={(e) => setCity(e.target.value)} autoComplete="address-level2" className="input" aria-invalid={!!errors.city} maxLength={80} />
          {errors.city && <span className="caption mt-1 flex items-center gap-1 text-error" role="alert"><Icon name="alert" size={14} />{errors.city}</span>}
        </label>
      )}
      {mode === "np-branch" && cityRef ? (
        <Combo<Wh>
          name="branch" label={branchLabel} value={branch} maxLength={160} autoComplete="off" placeholder={t({ uk: "Номер або вулиця", en: "Number or street" })}
          setValue={(v) => { setBranch(v); if (v !== picked.current.branch) setWhRef(""); }}
          items={whs} loading={wLoad} open={wOpen} setOpen={setWOpen} error={errors.branch}
          hint={!whRef && branch && !down ? t({ uk: "Оберіть відділення зі списку", en: "Pick a branch from the list" }) : undefined}
          onPick={(w) => { picked.current.branch = w.name; setBranch(w.name); setWhRef(w.ref); }}
          render={(w) => (
            <>
              <span className="body-s block">{w.kind === "Postomat" ? t({ uk: "Поштомат", en: "Parcel locker" }) : t({ uk: "Відділення", en: "Branch" })} №{w.number}</span>
              <span className="caption text-fg-subtle">{w.short}{w.maxKg ? t({ uk: ` · до ${w.maxKg} кг`, en: ` · up to ${w.maxKg} kg` }) : ""}</span>
            </>
          )}
        />
      ) : (
        <label className="block">
          <span className="body-s mb-1.5 block font-medium">{branchLabel}</span>
          <input name="branch" value={branch} onChange={(e) => setBranch(e.target.value)} className="input" aria-invalid={!!errors.branch} maxLength={160}
            placeholder={mode === "np-branch" ? t({ uk: "Спершу оберіть місто", en: "Choose a city first" }) : undefined} />
          {errors.branch && <span className="caption mt-1 flex items-center gap-1 text-error" role="alert"><Icon name="alert" size={14} />{errors.branch}</span>}
        </label>
      )}
    </div>
  );
}
