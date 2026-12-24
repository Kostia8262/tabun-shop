import "server-only";
import { sameOrigin } from "@/lib/auth";
import { AccountError } from "@/lib/customer";
import { json } from "@/lib/server";

// Спільне для /api/account/*: лише зі своїх сторінок, помилки кабінету — текстом для людини.
export async function handle(req: Request, fn: () => Promise<Response>) {
  if (req.method !== "GET" && !(await sameOrigin(req))) return json({ error: "Чужий запит" }, 403);
  try {
    return await fn();
  } catch (e) {
    if (e instanceof AccountError) return json({ error: e.message }, e.status);
    console.error("account:", e);
    return json({ error: "Щось пішло не так. Спробуйте ще раз." }, 500);
  }
}
