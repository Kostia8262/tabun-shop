import { NextResponse, type NextRequest } from "next/server";

const SITE = () => process.env.SITE_URL || "https://tabun.mycomputer.education";

export function middleware(req: NextRequest) {
  const { pathname, search } = req.nextUrl;

  // Адмінка — другий рубіж: без cookie входу сторінки ведуть на вхід, API відповідає 401.
  // Сесію по базі перевіряє requireAdmin() у кожній сторінці й дії — тут лише наявність cookie.
  if (pathname === "/admin" || pathname.startsWith("/admin/") || pathname.startsWith("/api/admin/")) {
    if (pathname === "/admin/login" || pathname.startsWith("/admin/login/")) return NextResponse.next();
    if (req.cookies.get("tabun_admin")?.value) return NextResponse.next();
    if (pathname.startsWith("/api/")) return NextResponse.json({ error: "Потрібен вхід" }, { status: 401 });
    // Адреса з SITE_URL: за проксі req.url має внутрішній хост 127.0.0.1:3021, а відносну Next тут не приймає.
    return NextResponse.redirect(new URL("/admin/login", SITE()), 303);
  }
  if (pathname.startsWith("/api/")) return NextResponse.next();

  // Вітрина: /en/… — англійська як є; /uk/… — дубль української, ведемо на чисту адресу; решта — українська.
  if (pathname === "/en" || pathname.startsWith("/en/")) return withAlternates(NextResponse.next(), pathname === "/en" ? "/" : pathname.slice(3));
  if (pathname === "/uk" || pathname.startsWith("/uk/")) {
    // Наш власний rewrite може прийти сюди вдруге (на сервері так і було 24.12) — його пропускаємо, інакше вічний 301.
    if (req.headers.get("x-tabun-rewrite") === "1") return NextResponse.next();
    return NextResponse.redirect(new URL((pathname.slice(3) || "/") + search, SITE()), 301);
  }
  const url = req.nextUrl.clone();
  url.pathname = `/uk${pathname === "/" ? "" : pathname}`;
  // За проксі LiteSpeed приходить x-forwarded-proto: https, і nextUrl стає https://localhost:3021/…
  // Next вважає такий rewrite зовнішнім і проксює його сам собі по TLS — 500 (EPROTO). Сам застосунок
  // слухає http, тож внутрішній rewrite — завжди http.
  url.protocol = "http:";
  const headers = new Headers(req.headers);
  headers.set("x-tabun-rewrite", "1");
  return withAlternates(NextResponse.rewrite(url, { request: { headers } }), pathname);
}

// Пари мовних версій для пошуковиків заголовком Link (замість <link rel="alternate"> у кожній сторінці).
function withAlternates(res: NextResponse, bare: string) {
  const site = SITE().replace(/\/$/, "");
  const uk = `${site}${bare}`, en = `${site}/en${bare === "/" ? "" : bare}`;
  res.headers.set("Link", `<${uk}>; rel="alternate"; hreflang="uk", <${en}>; rel="alternate"; hreflang="en", <${uk}>; rel="alternate"; hreflang="x-default"`);
  return res;
}

// Статика (_next, файли з крапкою: картинки, моделі, favicon) — повз middleware.
export const config = { matcher: ["/((?!_next/|apple-icon|.*\\.[a-zA-Z0-9]+$).*)"] };
