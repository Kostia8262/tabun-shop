"use client";

import { useLang } from "./LangProvider";
import { useEffect, useRef, useState } from "react";
import { Icon } from "./Icon";
import { COMPANY } from "@/lib/company";
import { useStore } from "@/lib/store";

// Плаваюча кнопка «Написати нам», як .tg-widget у My Computer Academy:
// коло з пульсацією в правому нижньому куті; тут розкривається на три месенджери.
// Кружки — в основному кольорі сайту, не у фірмових кольорах месенджерів (рішення власника 25.12.2026).
export const MESSENGERS = [
  { key: "telegram", label: "Telegram", href: COMPANY.messengers.telegram, blank: true },
  { key: "viber", label: "Viber", href: COMPANY.messengers.viber, blank: false },
  { key: "whatsapp", label: "WhatsApp", href: COMPANY.messengers.whatsapp, blank: true },
] as const;

export function MessengerWidget() {
  const { t } = useLang();
  const [open, setOpen] = useState(false);
  // Поки показано банер cookie, кнопка ховається: на телефоні він закриває правий нижній кут.
  const [ready, setReady] = useState(false);
  const { cartOpen } = useStore();
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (localStorage.getItem("tabun_consent_v1")) setReady(true);
    const onSeen = () => setReady(true);
    // Кнопка «Написати» в нижній панелі картки (там кругла кнопка схована) відкриває той самий список.
    const onToggle = () => { setReady(true); setOpen((v) => !v); };
    window.addEventListener("tabun:consent-seen", onSeen);
    window.addEventListener("tabun:messengers", onToggle);
    return () => { window.removeEventListener("tabun:consent-seen", onSeen); window.removeEventListener("tabun:messengers", onToggle); };
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    const onDown = (e: PointerEvent) => {
      const el = e.target as Element;
      if (box.current && !box.current.contains(el) && !el.closest?.("[data-msg-toggle]")) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown);
    return () => { document.removeEventListener("keydown", onKey); document.removeEventListener("pointerdown", onDown); };
  }, [open]);

  // При відкритому кошику кнопка ховається: інакше лягає поверх «Продовжити покупки».
  if (!ready || cartOpen) return null;
  return (
    <div ref={box} className="anim-pop fixed bottom-[calc(var(--ws-buybar-h,0px)_+_16px)] right-4 z-(--z-overlay) flex flex-col items-end gap-3 sm:bottom-[calc(var(--ws-buybar-h,0px)_+_24px)] sm:right-6">
      {open && (
        <ul id="messenger-list" className="anim-stagger flex flex-col gap-2" aria-label={t({ uk: "Месенджери", en: "Messengers" })}>
          {MESSENGERS.map((m) => (
            <li key={m.key}>
              <a
                href={m.href}
                {...(m.blank ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                onClick={() => setOpen(false)}
                className="flex items-center gap-3 rounded-s border border-line bg-surface py-2 pl-2 pr-4 shadow-(--ws-shadow-m) transition-transform duration-150 hover:-translate-y-0.5 active:scale-[.97]"
              >
                <span className="grid h-9 w-9 place-items-center rounded-full bg-primary text-on-primary">
                  <Icon name={m.key} size={18} strokeWidth={1.8} />
                </span>
                <span className="body-s font-bold text-fg">{m.label}</span>
              </a>
            </li>
          ))}
        </ul>
      )}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls="messenger-list"
        aria-label={open ? t({ uk: "Закрити", en: "Close" }) : t({ uk: "Написати нам у месенджер", en: "Message us" })}
        title={t({ uk: "Написати нам", en: "Message us" })}
        className="msg-fab relative grid h-12 w-12 place-items-center rounded-full bg-primary text-on-primary shadow-(--ws-shadow-m) transition-transform hover:-translate-y-0.5 hover:scale-105 active:scale-95 sm:h-[60px] sm:w-[60px]"
      >
        {!open && <span className="pointer-events-none absolute inset-0 animate-[tabun-ping_2.4s_cubic-bezier(0,0,.2,1)_infinite] rounded-full bg-primary opacity-50 motion-reduce:hidden" />}
        <Icon key={open ? "close" : "chat"} name={open ? "close" : "chat"} size={24} className="anim-fade relative" />
      </button>
    </div>
  );
}
