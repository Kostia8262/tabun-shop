"use client";

import { saveCustom } from "@/app/admin/actions";
import { ActionForm, Submit } from "@/components/admin/ui";
import { CUSTOM_STATUSES } from "@/lib/shop-meta";

export function CustomEdit({ number, status, note }: { number: string; status: string; note: string }) {
  return (
    <details className="mt-3 border-t border-line pt-3">
      <summary className="body-s cursor-pointer font-medium text-primary">Статус і нотатка</summary>
      <ActionForm action={saveCustom} className="mt-3 space-y-3">
        <input type="hidden" name="number" value={number} />
        <select name="status" defaultValue={status} className="input" aria-label="Статус заявки">
          {CUSTOM_STATUSES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
        </select>
        <textarea name="manager_note" defaultValue={note} rows={2} placeholder="Ціна, строк, що погодили" className="input !h-auto py-2" aria-label="Нотатка" />
        <Submit className="btn btn-primary btn-s">Зберегти</Submit>
      </ActionForm>
    </details>
  );
}
