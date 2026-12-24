"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

// Поява блоків .fade-up при прокрутці (як js/anim.js у My Computer Academy).
// 1) Те, що вже на екрані, позначаємо .visible ДО ввімкнення html.anim-on — без спалаху й без зсуву.
// 2) Решту ловить IntersectionObserver; нові вузли (клієнтська навігація, фільтри) — MutationObserver.
export function Reveal() {
  const pathname = usePathname();

  useEffect(() => {
    const root = document.documentElement;
    if (!("IntersectionObserver" in window) || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      root.classList.remove("anim-on");
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            e.target.classList.add("visible");
            io.unobserve(e.target);
          }
        }
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.08 },
    );
    const scan = (first: boolean) => {
      const vh = window.innerHeight;
      document.querySelectorAll<HTMLElement>(".fade-up:not(.visible):not([data-reveal-watch])").forEach((el) => {
        if (first) {
          const r = el.getBoundingClientRect();
          if (r.top < vh && r.bottom > 0) {
            el.classList.add("visible");
            return;
          }
        }
        el.dataset.revealWatch = "";
        io.observe(el);
      });
    };
    // Перший прохід у цьому ефекті: на старті сторінки anim-on ще немає — видиме не ховаємо.
    scan(!root.classList.contains("anim-on"));
    root.classList.add("anim-on");

    let raf = 0;
    const mo = new MutationObserver(() => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => scan(false));
    });
    const main = document.getElementById("main") || document.body;
    mo.observe(main, { childList: true, subtree: true });
    return () => {
      io.disconnect();
      mo.disconnect();
      cancelAnimationFrame(raf);
      document.querySelectorAll<HTMLElement>("[data-reveal-watch]").forEach((el) => delete el.dataset.revealWatch);
    };
  }, [pathname]);

  return null;
}
