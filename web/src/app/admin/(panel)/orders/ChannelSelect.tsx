"use client";

import { useRouter } from "next/navigation";
import { CHANNELS } from "@/lib/shop-meta";

// Фільтр джерела замовлення — випадний список у рядку з пошуком (окремий рядок чипів не потрібен).
export function ChannelSelect({ value, base }: { value: string; base: string }) {
  const router = useRouter();
  return (
    <label className="relative min-w-0 flex-1 sm:flex-none">
      <span className="sr-only">Джерело</span>
      <select
        value={value}
        onChange={(e) => {
          const p = new URLSearchParams(base);
          if (e.target.value) p.set("channel", e.target.value); else p.delete("channel");
          const s = p.toString();
          router.push(`/admin/orders${s ? `?${s}` : ""}`);
        }}
        className="input !pr-8 sm:!w-auto sm:max-w-[200px]"
      >
        <option value="">Джерело</option>
        {CHANNELS.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
      </select>
    </label>
  );
}
