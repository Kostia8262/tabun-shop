"use client";

import { useEffect, useRef } from "react";

// Спільна поведінка модальних вікон: Esc закриває, фокус заходить усередину й не виходить за межі (Tab),
// після закриття повертається на кнопку, що відкрила вікно; сторінка під вікном не прокручується.
export function useDialog<T extends HTMLElement>(open: boolean, onClose: () => void, opts: { lockScroll?: boolean } = {}) {
  const ref = useRef<T>(null);
  const close = useRef(onClose);
  close.current = onClose;
  const lock = opts.lockScroll !== false;

  useEffect(() => {
    if (!open) return;
    const opener = document.activeElement as HTMLElement | null;
    const box = ref.current;
    const focusables = () =>
      Array.from(box?.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), input:not([disabled]):not([type=hidden]):not(.hidden), select, textarea, [tabindex]:not([tabindex="-1"])') || []).filter(
        (el) => el.offsetParent !== null,
      );
    requestAnimationFrame(() => (focusables()[0] || box)?.focus());

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        close.current();
        return;
      }
      if (e.key !== "Tab" || !box) return;
      const els = focusables();
      if (!els.length) return;
      const first = els[0], last = els[els.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      } else if (!box.contains(document.activeElement)) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    if (lock) document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      if (lock) document.body.style.overflow = prevOverflow;
      if (opener && document.contains(opener)) opener.focus();
    };
  }, [open, lock]);

  return ref;
}
