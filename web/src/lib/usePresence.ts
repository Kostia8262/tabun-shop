"use client";

import { useEffect, useState } from "react";

// Тримає панель у DOM ще на час анімації закриття: mounted — малювати, state — для data-state="open|closing".
// Якщо користувач просить менше руху — закривається одразу.
export function usePresence(open: boolean, ms = 260) {
  const [mounted, setMounted] = useState(open);
  useEffect(() => {
    if (open) {
      setMounted(true);
      return;
    }
    if (!mounted) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const id = window.setTimeout(() => setMounted(false), reduce ? 0 : ms);
    return () => window.clearTimeout(id);
  }, [open, mounted, ms]);
  return { mounted: open || mounted, state: open ? ("open" as const) : ("closing" as const) };
}

// Лічильник, що зростає лише коли value збільшилось уже після першого показу (для «підстрибування»).
export function useBump(value: number, armed: boolean) {
  const [tick, setTick] = useState(0);
  const [prev, setPrev] = useState<number | null>(null);
  useEffect(() => {
    if (!armed) return;
    if (prev !== null && value > prev) setTick((t) => t + 1);
    setPrev(value);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, armed]);
  return tick;
}
