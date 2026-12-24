"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Icon } from "./Icon";
import { lhref, type Lang } from "@/lib/i18n";

/**
 * Маленька стрілка «назад» біля заголовка внутрішньої сторінки.
 * Прийшли з цього ж сайту — повертаємо туди, звідки прийшли (історія браузера, з прокруткою).
 * Відкрили сторінку напряму (з пошуку, з посилання) — ведемо на батьківську сторінку з крихт або на головну.
 */
export function BackButton({ lang, fallback = "/", className = "" }: { lang: Lang; fallback?: string; className?: string }) {
  const router = useRouter();
  const en = lang === "en";
  const to = lhref(lang, fallback);
  return (
    <Link
      href={to}
      onClick={(e) => {
        // Клієнтські переходи Next не міняють document.referrer, тож дивимось і на адресу першого завантаження:
        // якщо вона інша — у цьому документі вже був перехід сайтом, і крок назад лишиться в магазині.
        let inSite = false;
        try {
          const first = (performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined)?.name;
          inSite = (!!first && first !== location.href) || (!!document.referrer && new URL(document.referrer).origin === location.origin);
        } catch {}
        if (inSite && window.history.length > 1) { e.preventDefault(); router.back(); }
      }}
      aria-label={en ? "Back" : "Назад"}
      title={en ? "Back" : "Назад"}
      className={`back-btn grid h-9 w-9 shrink-0 place-items-center rounded-full border border-line bg-surface text-fg-muted transition-colors hover:border-line-strong hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${className}`}
    >
      <Icon name="chevronLeft" size={18} />
    </Link>
  );
}
