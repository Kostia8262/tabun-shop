import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { isAdmin, loginConfigured } from "@/lib/auth";
import { Logo } from "@/components/Icon";
import { LoginForm } from "./LoginForm";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Вхід в адмінку", robots: { index: false, follow: false } };

export default async function Login() {
  if (await isAdmin()) redirect("/admin");
  return (
    <div className="grid min-h-dvh place-items-center bg-bg px-4">
      <div className="w-full max-w-[380px] rounded-m border border-line bg-surface p-6 sm:p-8">
        <Logo />
        <h1 className="h4 mt-6">Вхід в адмінку</h1>
        {loginConfigured() ? (
          <LoginForm />
        ) : (
          <p className="body-s mt-4 text-fg-muted">Пароль ще не задано на сервері: додайте ADMIN_PASSWORD_HASH у .env (див. README).</p>
        )}
      </div>
    </div>
  );
}
