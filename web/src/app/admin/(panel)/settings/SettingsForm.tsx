"use client";

import { useActionState } from "react";
import { saveSettings, testNotify } from "@/app/admin/actions";
import { ActionForm, Field, Submit } from "@/components/admin/ui";

export function SettingsForm({ emails, kinds, fopLimit }: { emails: string; kinds: string[]; fopLimit: string }) {
  return (
    <ActionForm action={saveSettings} className="space-y-4">
      <Field label="Пошта для сповіщень" hint="Кілька адрес — через кому. Сюди приходитимуть листи про події нижче.">
        <textarea name="notify_emails" defaultValue={emails} rows={2} className="input !h-auto py-2" placeholder="owner@gmail.com, manager@gmail.com" />
      </Field>
      <fieldset>
        <legend className="caption mb-1.5 font-medium text-fg-muted">Що надсилати на пошту</legend>
        {[["order", "Нові замовлення"], ["custom", "Заявки на вишивку"], ["stock", "Розмір закінчився / остання одиниця"]].map(([k, l]) => (
          <label key={k} className="body-s flex min-h-11 items-center gap-3"><input type="checkbox" name={`kind_${k}`} defaultChecked={kinds.includes(k)} className="size-5 accent-[var(--ws-primary)]" /> {l}</label>
        ))}
      </fieldset>
      <Field label="Річний ліміт доходу ФОП, ₴" hint="Для шкали на Огляді. 0 — не показувати.">
        <input name="fop_limit" defaultValue={fopLimit} inputMode="numeric" className="input sm:max-w-[240px]" />
      </Field>
      <Submit>Зберегти</Submit>
    </ActionForm>
  );
}

export function TestButton() {
  const [state, run, pending] = useActionState(testNotify, null);
  return (
    <form action={run}>
      <button className="btn btn-secondary btn-s" disabled={pending}>{pending ? "Надсилаю…" : "Надіслати тестове сповіщення"}</button>
      {state?.ok && <p role="status" className="body-s mt-3 text-fg-muted">{state.ok}</p>}
    </form>
  );
}
