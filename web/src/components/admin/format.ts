// Формати для адмінки (працюють і на сервері, і в браузері; час — київський).
export const money = (n: number, cur = "UAH") => (cur === "UAH" ? `${Math.round(n).toLocaleString("uk-UA").replace(/,/g, " ")} ₴` : `${n} ${cur}`);

const TZ = "Europe/Kyiv";
export function dt(iso: string) {
  const d = new Date(iso);
  const today = new Date();
  const sameDay = d.toLocaleDateString("uk-UA", { timeZone: TZ }) === today.toLocaleDateString("uk-UA", { timeZone: TZ });
  const time = d.toLocaleTimeString("uk-UA", { timeZone: TZ, hour: "2-digit", minute: "2-digit" });
  return sameDay ? `сьогодні ${time}` : `${d.toLocaleDateString("uk-UA", { timeZone: TZ, day: "2-digit", month: "2-digit" })} ${time}`;
}
export const dtFull = (iso: string) => new Date(iso).toLocaleString("uk-UA", { timeZone: TZ, day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });

export function toneClass(tone: string) {
  if (tone === "accent") return "bg-accent-soft text-accent";
  if (tone === "primary") return "bg-primary-soft text-primary";
  if (tone === "success") return "bg-[#3f6b3a1f] text-success";
  return "bg-surface-alt text-fg-subtle";
}
