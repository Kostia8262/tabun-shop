import { NextResponse, type NextRequest } from "next/server";

// Другий рубіж адмінки: без cookie входу сторінки ведуть на вхід, API відповідає 401.
// Сесію по базі перевіряє requireAdmin() у кожній сторінці й дії — тут лише наявність cookie.
export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  if (pathname === "/admin/login" || pathname.startsWith("/admin/login/")) return NextResponse.next();
  if (req.cookies.get("tabun_admin")?.value) return NextResponse.next();
  if (pathname.startsWith("/api/")) return NextResponse.json({ error: "Потрібен вхід" }, { status: 401 });
  // Адреса з SITE_URL: за проксі req.url має внутрішній хост 127.0.0.1:3021, а відносну Next тут не приймає.
  return NextResponse.redirect(new URL("/admin/login", process.env.SITE_URL || "https://tabun.mycomputer.education"), 303);
}

export const config = { matcher: ["/admin", "/admin/:path*", "/api/admin/:path*"] };
