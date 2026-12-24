"use client";

import { useActionState } from "react";
import { npCheck, tgLoginConnect, saveNpSettings, saveSettings, testNotify } from "@/app/admin/actions";
import { ActionForm, Field, Submit } from "@/components/admin/ui";
import { NpAddress } from "@/components/NpAddress";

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

type NpSet = { cityRef: string; cityName: string; whRef: string; whName: string; payer: string; weight: number; dims: string; description: string; label: string };

export function NpSettingsForm({ st }: { st: NpSet }) {
  return (
    <ActionForm action={saveNpSettings} className="space-y-4">
      <NpAddress mode="np-branch" initial={{ city: st.cityName, branch: st.whName, cityRef: st.cityRef, whRef: st.whRef }} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Доставку оплачує" hint="Покупець — тариф при отриманні; магазин — тариф піде в маржу замовлення">
          <select name="np_payer" defaultValue={st.payer} className="input">
            <option value="Recipient">Покупець</option>
            <option value="Sender">Магазин</option>
          </select>
        </Field>
        <Field label="Наклейка">
          <select name="np_label" defaultValue={st.label} className="input">
            <option value="a4">А4, звичайний принтер</option>
            <option value="zebra">Термопринтер 100×100</option>
          </select>
        </Field>
        <Field label="Вага посилки, кг"><input name="np_weight" defaultValue={st.weight} inputMode="decimal" className="input" /></Field>
        <Field label="Габарити, см" hint="Довжина × ширина × висота"><input name="np_dims" defaultValue={st.dims} className="input" placeholder="40x30x8" /></Field>
      </div>
      <Field label="Опис вантажу"><input name="np_description" defaultValue={st.description} maxLength={60} className="input" /></Field>
      <Submit>Зберегти</Submit>
    </ActionForm>
  );
}

export function TgLoginButton() {
  const [state, run, pending] = useActionState(tgLoginConnect, null);
  return (
    <form action={run}>
      <button className="btn btn-secondary btn-s" disabled={pending}>{pending ? "Підключаю…" : "Підключити бота до сайту"}</button>
      {state?.ok && <p role="status" className="body-s mt-3 text-success">{state.ok}</p>}
      {state?.error && <p role="alert" className="body-s mt-3 text-error">{state.error}</p>}
    </form>
  );
}

export function NpCheckButton() {
  const [state, run, pending] = useActionState(npCheck, null);
  return (
    <form action={run}>
      <button className="btn btn-secondary btn-s" disabled={pending}>{pending ? "Перевіряю…" : "Перевірити ключ і відправника"}</button>
      {state?.ok && <p role="status" className="body-s mt-3 text-success">{state.ok}</p>}
      {state?.error && <p role="alert" className="body-s mt-3 text-error">{state.error}</p>}
    </form>
  );
}
