"use client";

import { login } from "../actions";
import { ActionForm, Field, Submit } from "@/components/admin/ui";

export function LoginForm() {
  return (
    <ActionForm action={login} className="mt-6 space-y-4">
      <Field label="Пароль">
        <input name="password" type="password" autoComplete="current-password" required autoFocus className="input" />
      </Field>
      <Submit className="btn btn-primary w-full" pendingText="Перевіряю…">Увійти</Submit>
    </ActionForm>
  );
}
