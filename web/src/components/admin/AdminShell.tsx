"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Icon, Logo } from "@/components/Icon";
import { logout } from "@/app/admin/actions";

const NAV = [
  { href: "/admin", label: "Огляд", icon: "home" },
  { href: "/admin/orders", label: "Замовлення", icon: "list", badge: "orders" },
  { href: "/admin/stock", label: "Склад", icon: "box" },
  { href: "/admin/products", label: "Товари", icon: "tag", desktopOnly: true }, // на телефоні — посиланням у «Ще» і на складі
  { href: "/admin/hero", label: "Слайдер головної", icon: "grid", desktopOnly: true }, // на телефоні — посиланням у «Ще»
  { href: "/admin/designer", label: "Конструктор", icon: "cube", desktopOnly: true }, // прикидка дизайнів курток у 3D
  { href: "/admin/custom", label: "Вишивка", icon: "needle", badge: "custom" },
  { href: "/admin/gifts", label: "Сертифікати", icon: "gift", desktopOnly: true }, // на телефоні — посиланням у «Ще»
  { href: "/admin/mailing", label: "Розсилки", icon: "mail", desktopOnly: true },
  { href: "/admin/settings", label: "Налаштування", icon: "settings" },
] as const;

type Poll = { unread: number; newOrders: number; newCustom: number; latest: { id: number; title: string; body: string; link: string | null } | null };

export function AdminShell({ children, initial }: { children: React.ReactNode; initial: Poll }) {
  const path = usePathname();
  const router = useRouter();
  const [poll, setPoll] = useState<Poll>(initial);
  const [toast, setToast] = useState<Poll["latest"]>(null);
  const lastId = useRef(initial.latest?.id ?? 0);

  // Нові події: опитування раз на 20 с, спливне повідомлення, системне сповіщення браузера (якщо дозволено).
  useEffect(() => {
    let alive = true;
    const tick = async () => {
      try {
        const r = await fetch("/api/admin/poll", { cache: "no-store" });
        if (!r.ok || !alive) return;
        const p = (await r.json()) as Poll;
        setPoll(p);
        if (p.latest && p.latest.id > lastId.current) {
          lastId.current = p.latest.id;
          setToast(p.latest);
          router.refresh();
          if ("Notification" in window && Notification.permission === "granted" && document.visibilityState !== "visible")
            new Notification(p.latest.title, { body: p.latest.body, tag: `tabun-${p.latest.id}` });
        }
      } catch {}
    };
    const t = setInterval(tick, 20_000);
    const onVis = () => document.visibilityState === "visible" && tick();
    document.addEventListener("visibilitychange", onVis);
    return () => {
      alive = false;
      clearInterval(t);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [router]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 8000);
    return () => clearTimeout(t);
  }, [toast]);

  const active = (href: string) => (href === "/admin" ? path === "/admin" : path.startsWith(href));
  const badge = (b?: string) => (b === "orders" ? poll.newOrders : b === "custom" ? poll.newCustom : 0);
  const title = NAV.find((n) => active(n.href))?.label ?? "Адмінка";

  return (
    <div className="min-h-dvh bg-bg lg:grid lg:grid-cols-[232px_1fr]">
      {/* Бічне меню — десктоп */}
      <aside className="sticky top-0 hidden h-dvh flex-col border-r border-line bg-surface px-4 py-5 lg:flex">
        <Link href="/admin" className="px-2"><Logo /></Link>
        <p className="label-s mt-1 px-2 text-fg-subtle">Адмінка</p>
        <nav className="mt-8 flex flex-col gap-1">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} aria-current={active(n.href) ? "page" : undefined}
              className={`body-s flex h-10 items-center gap-3 rounded-s px-3 ${active(n.href) ? "bg-primary-soft font-semibold text-primary" : "text-fg-muted hover:bg-surface-alt hover:text-fg"}`}>
              <Icon name={n.icon} size={18} /> <span className="flex-1">{n.label}</span>
              {badge("badge" in n ? n.badge : undefined) > 0 && <span className="rounded-full bg-accent px-2 text-[11px] font-semibold leading-5 text-white">{badge("badge" in n ? n.badge : undefined)}</span>}
            </Link>
          ))}
        </nav>
        <div className="mt-auto space-y-1">
          <Link href="/admin/notifications" className="body-s flex h-10 items-center gap-3 rounded-s px-3 text-fg-muted hover:bg-surface-alt">
            <Icon name="bell" size={18} /> <span className="flex-1">Сповіщення</span>
            {poll.unread > 0 && <span className="rounded-full bg-accent px-2 text-[11px] font-semibold leading-5 text-white">{poll.unread}</span>}
          </Link>
          <Link href="/" target="_blank" className="body-s flex h-10 items-center gap-3 rounded-s px-3 text-fg-muted hover:bg-surface-alt"><Icon name="arrowRight" size={18} /> Відкрити сайт</Link>
          <form action={logout}><button className="body-s flex h-10 w-full items-center gap-3 rounded-s px-3 text-fg-muted hover:bg-surface-alt"><Icon name="logout" size={18} /> Вийти</button></form>
        </div>
      </aside>

      <div className="min-w-0">
        {/* Верхня смуга — телефон */}
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-line bg-surface/95 px-4 backdrop-blur lg:hidden">
          <span className="h5">{title}</span>
          <Link href="/admin/notifications" aria-label={`Сповіщення${poll.unread ? `: ${poll.unread} нових` : ""}`} className="relative grid size-11 place-items-center">
            <Icon name="bell" size={22} />
            {poll.unread > 0 && <span className="absolute right-1 top-1 min-w-5 rounded-full bg-accent px-1 text-center text-[11px] font-semibold leading-5 text-white">{poll.unread}</span>}
          </Link>
        </header>

        <main className="mx-auto max-w-[1200px] px-4 pb-28 pt-5 sm:px-6 lg:px-10 lg:pb-12 lg:pt-8">{children}</main>
      </div>

      {/* Нижні вкладки — телефон */}
      <nav className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] lg:hidden" aria-label="Розділи">
        {NAV.filter((n) => !("desktopOnly" in n)).map((n) => (
          <Link key={n.href} href={n.href} aria-current={active(n.href) ? "page" : undefined}
            className={`relative flex h-16 flex-col items-center justify-center gap-1 text-[11px] ${active(n.href) ? "font-semibold text-primary" : "text-fg-subtle"}`}>
            <Icon name={n.icon} size={22} />
            <span>{n.label === "Налаштування" ? "Ще" : n.label}</span>
            {badge("badge" in n ? n.badge : undefined) > 0 && <span className="absolute left-1/2 top-2 ml-2 min-w-5 rounded-full bg-accent px-1 text-center text-[10px] font-semibold leading-5 text-white">{badge("badge" in n ? n.badge : undefined)}</span>}
          </Link>
        ))}
      </nav>

      {toast && (
        <div role="status" className="fixed inset-x-3 bottom-20 z-50 mx-auto max-w-[420px] rounded-m border border-line bg-surface p-4 shadow-[0_12px_32px_#1f1b1633] lg:bottom-6 lg:right-6 lg:left-auto">
          <div className="flex items-start gap-3">
            <div className="min-w-0 flex-1">
              <p className="body-s font-semibold">{toast.title}</p>
              <p className="caption mt-1 line-clamp-3 whitespace-pre-line text-fg-muted">{toast.body}</p>
              {toast.link && <Link href={toast.link} onClick={() => setToast(null)} className="caption mt-2 inline-block font-semibold text-primary underline">Відкрити</Link>}
            </div>
            <button onClick={() => setToast(null)} aria-label="Закрити" className="grid size-8 place-items-center text-fg-subtle"><Icon name="close" size={16} /></button>
          </div>
        </div>
      )}
    </div>
  );
}
