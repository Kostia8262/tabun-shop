const PATHS: Record<string, React.ReactNode> = {
  search: (<><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></>),
  user: (<><circle cx="12" cy="8" r="4" /><path d="M4 21c0-4 3.6-7 8-7s8 3 8 7" /></>),
  heart: <path d="M12 20s-7-4.4-9.2-9A5 5 0 0 1 12 6a5 5 0 0 1 9.2 5c-2.2 4.6-9.2 9-9.2 9Z" />,
  bag: (<><path d="M5 8h14l-1 12H6L5 8Z" /><path d="M9 8V6a3 3 0 0 1 6 0v2" /></>),
  grid: (<><rect x="4" y="4" width="6" height="6" rx="1" /><rect x="14" y="4" width="6" height="6" rx="1" /><rect x="4" y="14" width="6" height="6" rx="1" /><rect x="14" y="14" width="6" height="6" rx="1" /></>),
  menu: <path d="M4 7h16M4 12h16M4 17h16" />,
  close: <path d="M6 6l12 12M18 6 6 18" />,
  chevronDown: <path d="m6 9 6 6 6-6" />,
  chevronRight: <path d="m9 6 6 6-6 6" />,
  chevronLeft: <path d="m15 6-6 6 6 6" />,
  arrowRight: <path d="M5 12h14m-5-5 5 5-5 5" />,
  plus: <path d="M12 5v14M5 12h14" />,
  minus: <path d="M5 12h14" />,
  filter: <path d="M4 6h16M7 12h10M10 18h4" />,
  truck: (<><path d="M3 7h11v9H3zM14 10h4l3 3v3h-7z" /><circle cx="7" cy="17.5" r="1.5" /><circle cx="17" cy="17.5" r="1.5" /></>),
  return: <path d="M9 14 4 9l5-5M4 9h11a5 5 0 0 1 0 10h-3" />,
  needle: <path d="M4 20 18 6m0 0 2-2m-2 2-1.5-1.5M8 16c-3 0-4 2-4 4" />,
  cube: (<><path d="m12 3 8 4.5v9L12 21l-8-4.5v-9L12 3Z" /><path d="m4 7.5 8 4.5 8-4.5M12 12v9" /></>),
  rotate: <path d="M20 12a8 8 0 1 1-2.3-5.7M20 4v4h-4" />,
  check: <path d="m5 12 5 5 9-10" />,
  trash: <path d="M5 7h14M10 7V5h4v2m-7 0 1 12h8l1-12" />,
  ruler: (<><rect x="3" y="8" width="18" height="8" rx="1" /><path d="M7 8v3M11 8v4M15 8v3M19 8v4" /></>),
  instagram: (<><rect x="4" y="4" width="16" height="16" rx="5" /><circle cx="12" cy="12" r="3.5" /><circle cx="17" cy="7" r=".6" /></>),
  telegram: <path d="m21 4-18 7.5 6 2 2 6 3.5-4.5 5 3.5L21 4Zm-12 9.5 9-6.5" />,
  facebook: <path d="M14 8h3V4h-3a4 4 0 0 0-4 4v3H7v4h3v6h4v-6h3l1-4h-4V8Z" />,
  tiktok: <path d="M14 4v11.5a3.5 3.5 0 1 1-3.5-3.5M14 4c.4 2.6 2.2 4.2 5 4.5" />,
  whatsapp: (<><path d="M4 20l1.3-4A8 8 0 1 1 8.4 19L4 20Z" /><path d="M9 8.5c0 3.5 3 6.5 6.5 6.5l1-1.5-2-1-1 .8a5 5 0 0 1-2.8-2.8l.8-1-1-2L9 8.5Z" /></>),
  viber: (<><path d="M12 3c-5 0-8 1.5-8 7 0 3.5 1.5 5.3 4 6.2V20l3-3c5.5.2 9-1 9-7 0-5.5-3-7-8-7Z" /><path d="M13 7a3 3 0 0 1 3 3M13 9.5a.8.8 0 0 1 .8.8M9.5 8.5c0 2.5 2 5 5 5l.8-1-1.5-1-.7.5A3.5 3.5 0 0 1 11.5 10l.5-.7-1-1.5-1.5.7Z" /></>),
  card: (<><rect x="3" y="6" width="18" height="12" rx="2" /><path d="M3 10h18M7 15h3" /></>),
  mail: (<><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m4 7 8 6 8-6" /></>),
  chat: <path d="M4 5h16v11H9l-5 4V5Zm4 5h.01M12 10h.01M16 10h.01" />,
  alert: (<><circle cx="12" cy="12" r="9" /><path d="M12 7v6m0 3.5v.5" /></>),
  upload: <path d="M12 16V4m-5 5 5-5 5 5M4 16v4h16v-4" />,
  download: <path d="M12 4v12m-5-5 5 5 5-5M4 16v4h16v-4" />,
  home: <path d="M4 11 12 4l8 7v9h-5v-6H9v6H4v-9Z" />,
  gift: (<><rect x="3" y="8" width="18" height="4" rx="1" /><path d="M5 12v8h14v-8M12 8v12M12 8S10.5 4 8 4a2 2 0 0 0 0 4h4Zm0 0s1.5-4 4-4a2 2 0 0 1 0 4h-4Z" /></>),
  tag: (<><path d="M3 12V4h8l9 9-8 8-9-9Z" /><circle cx="7.5" cy="8.5" r="1.5" /></>),
  box: (<><path d="M4 8 12 4l8 4v8l-8 4-8-4V8Z" /><path d="m4 8 8 4 8-4M12 12v8" /></>),
  bell: (<><path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15L6 16Z" /><path d="M10 20a2 2 0 0 0 4 0" /></>),
  settings: (<><circle cx="12" cy="12" r="3" /><path d="M12 3v3m0 12v3M3 12h3m12 0h3M5.6 5.6l2.1 2.1m8.6 8.6 2.1 2.1M5.6 18.4l2.1-2.1m8.6-8.6 2.1-2.1" /></>),
  list: <path d="M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01" />,
  logout: <path d="M14 4h5v16h-5M10 8l-4 4 4 4M6 12h10" />,
  copy: (<><rect x="8" y="8" width="12" height="12" rx="2" /><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3" /></>),
  phone: <path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a1 1 0 0 1-1 1A16 16 0 0 1 4 5a1 1 0 0 1 1-1Z" />,
};

export function Icon({ name, size = 20, className = "", strokeWidth = 1.6 }: { name: keyof typeof PATHS | string; size?: number; className?: string; strokeWidth?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      {PATHS[name]}
    </svg>
  );
}

// Знак TABUN: кінь «хрестиком», як на рушниках, — сітка 15×11 стібків. Колір — акцент (теракота).
const HORSE_CROSS = "M11.15 0.15l.7 .7m0-.7l-.7 .7M12.15 0.15l.7 .7m0-.7l-.7 .7M10.15 1.15l.7 .7m0-.7l-.7 .7M11.15 1.15l.7 .7m0-.7l-.7 .7M12.15 1.15l.7 .7m0-.7l-.7 .7M13.15 1.15l.7 .7m0-.7l-.7 .7M9.15 2.15l.7 .7m0-.7l-.7 .7M10.15 2.15l.7 .7m0-.7l-.7 .7M11.15 2.15l.7 .7m0-.7l-.7 .7M13.15 2.15l.7 .7m0-.7l-.7 .7M14.15 2.15l.7 .7m0-.7l-.7 .7M8.15 3.15l.7 .7m0-.7l-.7 .7M9.15 3.15l.7 .7m0-.7l-.7 .7M10.15 3.15l.7 .7m0-.7l-.7 .7M14.15 3.15l.7 .7m0-.7l-.7 .7M0.15 4.15l.7 .7m0-.7l-.7 .7M1.15 4.15l.7 .7m0-.7l-.7 .7M7.15 4.15l.7 .7m0-.7l-.7 .7M8.15 4.15l.7 .7m0-.7l-.7 .7M9.15 4.15l.7 .7m0-.7l-.7 .7M10.15 4.15l.7 .7m0-.7l-.7 .7M1.15 5.15l.7 .7m0-.7l-.7 .7M2.15 5.15l.7 .7m0-.7l-.7 .7M3.15 5.15l.7 .7m0-.7l-.7 .7M4.15 5.15l.7 .7m0-.7l-.7 .7M5.15 5.15l.7 .7m0-.7l-.7 .7M6.15 5.15l.7 .7m0-.7l-.7 .7M7.15 5.15l.7 .7m0-.7l-.7 .7M8.15 5.15l.7 .7m0-.7l-.7 .7M9.15 5.15l.7 .7m0-.7l-.7 .7M10.15 5.15l.7 .7m0-.7l-.7 .7M2.15 6.15l.7 .7m0-.7l-.7 .7M3.15 6.15l.7 .7m0-.7l-.7 .7M4.15 6.15l.7 .7m0-.7l-.7 .7M5.15 6.15l.7 .7m0-.7l-.7 .7M6.15 6.15l.7 .7m0-.7l-.7 .7M7.15 6.15l.7 .7m0-.7l-.7 .7M8.15 6.15l.7 .7m0-.7l-.7 .7M9.15 6.15l.7 .7m0-.7l-.7 .7M10.15 6.15l.7 .7m0-.7l-.7 .7M2.15 7.15l.7 .7m0-.7l-.7 .7M3.15 7.15l.7 .7m0-.7l-.7 .7M4.15 7.15l.7 .7m0-.7l-.7 .7M5.15 7.15l.7 .7m0-.7l-.7 .7M6.15 7.15l.7 .7m0-.7l-.7 .7M7.15 7.15l.7 .7m0-.7l-.7 .7M8.15 7.15l.7 .7m0-.7l-.7 .7M9.15 7.15l.7 .7m0-.7l-.7 .7M10.15 7.15l.7 .7m0-.7l-.7 .7M2.15 8.15l.7 .7m0-.7l-.7 .7M3.15 8.15l.7 .7m0-.7l-.7 .7M9.15 8.15l.7 .7m0-.7l-.7 .7M10.15 8.15l.7 .7m0-.7l-.7 .7M2.15 9.15l.7 .7m0-.7l-.7 .7M3.15 9.15l.7 .7m0-.7l-.7 .7M9.15 9.15l.7 .7m0-.7l-.7 .7M10.15 9.15l.7 .7m0-.7l-.7 .7M1.15 10.15l.7 .7m0-.7l-.7 .7M4.15 10.15l.7 .7m0-.7l-.7 .7M8.15 10.15l.7 .7m0-.7l-.7 .7M11.15 10.15l.7 .7m0-.7l-.7 .7";

export function Logo({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2.5 font-display text-[22px] leading-7 tracking-[0.06em] ${className}`} style={{ fontFamily: "var(--font-display)" }}>
      <svg width="34" height="25" viewBox="0 0 15 11" fill="none" stroke="var(--ws-accent)" strokeWidth=".34" strokeLinecap="round" aria-hidden="true" className="shrink-0">
        <path d={HORSE_CROSS} />
      </svg>
      TABUN
    </span>
  );
}
