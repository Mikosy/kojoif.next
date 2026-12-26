"use client";

import { useActionState } from "react";
import { Loader2, Trash2 } from "lucide-react";

type State = { error?: string };

type Props = {
  action: (state: State, formData: FormData) => Promise<State>;
  message: string;
  label?: string;
};

export function ConfirmDeleteButton({ action, message, label = "Delete" }: Props) {
  const [state, formAction, pending] = useActionState<State, FormData>(action, {});

  return (
    <form
      action={formAction}
      onSubmit={(e) => {
        if (!confirm(message)) e.preventDefault();
      }}
      className="flex flex-col items-end gap-1"
    >
      <button
        type="submit"
        disabled={pending}
        className="inline-flex items-center gap-2 rounded-full border border-[var(--k-warm)]/60 px-4 py-2.5 text-sm font-medium transition hover:bg-[var(--k-warm)]/15 disabled:opacity-60"
      >
        {pending ? <Loader2 size={15} className="animate-spin" /> : <Trash2 size={15} />}
        {label}
      </button>
      {state.error && (
        <p role="alert" className="max-w-xs text-right text-xs text-[var(--k-ink)]/70">
          {state.error}
        </p>
      )}
    </form>
  );
}