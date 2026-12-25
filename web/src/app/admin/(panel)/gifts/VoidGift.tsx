"use client";

import { useState } from "react";
import { giftVoidAction } from "@/app/admin/actions";
import { ActionForm, Submit } from "@/components/admin/ui";

export function VoidGift({ id, code }: { id: number; code: string | null }) {
  const [open, setOpen] = useState(false);
  if (!open)
    return <button type="button" className="btn btn-secondary btn-s mt-3" onClick={() => setOpen(true)}>Анулювати</button>;
  return (
    <ActionForm action={giftVoidAction} className="mt-3 flex flex-wrap items-center gap-2">
      <input type="hidden" name="id" value={id} />
      <input name="note" placeholder="Причина (втрачено, повернення коштів…)" maxLength={200} className="input h-9 min-w-0 flex-1 sm:max-w-[320px]" />
      <Submit className="btn btn-accent btn-s" pendingText="Анулюю…">Так, анулювати {code ?? ""}</Submit>
      <button type="button" className="btn btn-secondary btn-s" onClick={() => setOpen(false)}>Ні</button>
    </ActionForm>
  );
}
