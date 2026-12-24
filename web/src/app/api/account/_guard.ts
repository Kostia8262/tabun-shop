import "server-only";
import { sameOrigin } from "@/lib/auth";
import { AccountError } from "@/lib/customer";
import { json } from "@/lib/server";
import { langFromPath, type Lang } from "@/lib/i18n";

// Помилки кабінету пишуться українською (lib/customer.ts, маршрути); для сторінок /en перекладаємо тут.
// Мова — з Referer: запити йдуть зі сторінки кабінету того ж сайту (/en/account або /account).
const EN: Record<string, string> = {
  "Чужий запит": "Request rejected",
  "Щось пішло не так. Спробуйте ще раз.": "Something went wrong. Please try again.",
  "Забагато спроб, зачекайте хвилину": "Too many attempts, please wait a minute",
  "Потрібен вхід": "Please sign in",
  "Неправильний запит": "Invalid request",
  "Перевірте e-mail": "Please check your email",
  "Бот не підключено": "The sign-in bot isn't connected yet",
  "Вхід тимчасово недоступний. Замовлення можна оформити без кабінету.": "Sign-in is temporarily unavailable. You can still place an order without an account.",
  "Вкажіть український номер: +38 0XX XXX XX XX": "Enter a Ukrainian number: +38 0XX XXX XX XX",
  "Забагато спроб. Спробуйте за годину.": "Too many attempts. Try again in an hour.",
  "Код ще не надіслано або спроба застаріла. Почніть вхід ще раз.": "The code hasn't been sent yet or has expired. Please start again.",
  "Забагато невірних спроб. Почніть вхід ще раз.": "Too many wrong attempts. Please start again.",
  "Невірний код": "Wrong code",
};

export function reqLang(req: Request): Lang {
  try { return langFromPath(new URL(req.headers.get("referer") || "").pathname); } catch { return "uk"; }
}

/** Текст помилки мовою сторінки, з якої прийшов запит. */
export function accMsg(req: Request, uk: string) {
  return reqLang(req) === "en" ? EN[uk] ?? uk : uk;
}

// Спільне для /api/account/*: лише зі своїх сторінок, помилки кабінету — текстом для людини.
export async function handle(req: Request, fn: () => Promise<Response>) {
  if (req.method !== "GET" && !(await sameOrigin(req))) return json({ error: accMsg(req, "Чужий запит") }, 403);
  try {
    return await fn();
  } catch (e) {
    if (e instanceof AccountError) return json({ error: accMsg(req, e.message) }, e.status);
    console.error("account:", e);
    return json({ error: accMsg(req, "Щось пішло не так. Спробуйте ще раз.") }, 500);
  }
}
