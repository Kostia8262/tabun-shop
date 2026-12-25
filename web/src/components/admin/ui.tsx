"use client";

import { useActionState, useEffect, useRef } from "react";
import { useFormStatus } from "react-dom";
import type { ActionState } from "@/app/admin/actions";

export function Submit({ children, className = "btn btn-primary", pendingText = "Зберігаю…", name, value }: { children: React.ReactNode; className?: string; pendingText?: string; name?: string; value?: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className={className} disabled={pending} name={name} value={value}>
      {pending ? pendingText : children}
    </button>
  );
}

// Форма на server action з повідомленням про результат під кнопкою.
export function ActionForm({
  action, children, className = "", resetOnOk = false, onOk,
}: {
  action: (s: ActionState, fd: FormData) => Promise<ActionState>;
  children: React.ReactNode;
  className?: string;
  resetOnOk?: boolean;
  onOk?: () => void;
}) {
  const [state, run] = useActionState(action, null);
  const ref = useRef<HTMLFormElement>(null);
  // onOk часто передають стрілкою, нова на кожному рендері: реагуємо лише на новий результат дії,
  // інакше після першого успіху onOk спрацьовував на кожен рендер (підтвердження «Так, …» одразу закривалось).
  const onOkRef = useRef(onOk);
  onOkRef.current = onOk;
  useEffect(() => {
    if (state?.ok) {
      if (resetOnOk) ref.current?.reset();
      onOkRef.current?.();
    }
  }, [state, resetOnOk]);
  return (
    <form ref={ref} action={run} className={className}>
      {children}
      {state?.error && <p role="alert" className="body-s mt-3 rounded-s bg-[#b3261e14] px-3 py-2 text-error">{state.error}</p>}
      {state?.ok && <p role="status" className="body-s mt-3 rounded-s bg-[#3f6b3a14] px-3 py-2 text-success">{state.ok}</p>}
    </form>
  );
}

export function Field({ label, children, hint, className = "" }: { label: string; children: React.ReactNode; hint?: string; className?: string }) {
  return (
    <label className={`block ${className}`}>
      <span className="caption mb-1.5 block font-medium text-fg-muted">{label}</span>
      {children}
      {hint && <span className="caption mt-1 block text-fg-subtle">{hint}</span>}
    </label>
  );
}
