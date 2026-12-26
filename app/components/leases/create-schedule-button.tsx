"use client";

import { useActionState } from "react";
import { CalendarPlus, Loader2 } from "lucide-react";

type State = { error?: string };

export function CreateScheduleButton({
  action,
}: {
  action: (state: State, formData: FormData) => Promise<State>;
}) {
  const [state, formAction, pending] = useActionState<State, FormData>(action, {});

  return (
    <form
      action={formAction}
      onSubmit={(e) => {
        if (!confirm("Create the rent charges for this lease's whole period?")) e.preventDefault();
      }}
      className="flex flex-col items-end gap-1"
    >
      <button
        type="submit"
        disabled={pending}
        className="inline-flex items-center gap-2 rounded-full bg-[var(--k-primary)] px-5 py-2.5 text-sm font-semibold text-[var(--k-on-primary)] transition hover:bg-[var(--k-primary-hover)] disabled:opacity-60"
      >
        {pending ? <Loader2 size={15} className="animate-spin" /> : <CalendarPlus size={15} />}
        Create rent charges
      </button>
      {state.error && (
        <p role="alert" className="max-w-xs text-right text-xs text-[var(--k-ink)]/70">
          {state.error}
        </p>
      )}
    </form>
  );
}