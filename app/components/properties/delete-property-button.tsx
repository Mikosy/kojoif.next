"use client";

import { useActionState } from "react";
import { Loader2, Trash2 } from "lucide-react";
import type { PropertyState } from "@/app/dashboard/properties/actions";

type Props = {
  action: (state: PropertyState, formData: FormData) => Promise<PropertyState>;
};

export function DeletePropertyButton({ action }: Props) {
  const [state, formAction, pending] = useActionState<PropertyState, FormData>(action, {});

  return (
    <form
      action={formAction}
      onSubmit={(e) => {
        if (!confirm("Delete this property? This cannot be undone.")) e.preventDefault();
      }}
      className="flex flex-col items-end gap-1"
    >
      <button
        type="submit"
        disabled={pending}
        className="inline-flex items-center gap-2 rounded-full border border-[var(--k-warm)]/60 px-4 py-2.5 text-sm font-medium transition hover:bg-[var(--k-warm)]/15 disabled:opacity-60"
      >
        {pending ? <Loader2 size={15} className="animate-spin" /> : <Trash2 size={15} />}
        Delete
      </button>
      {state.error && <p role="alert" className="max-w-xs text-right text-xs text-[var(--k-ink)]/70">{state.error}</p>}
    </form>
  );
}