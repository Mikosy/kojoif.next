"use client";

import { useActionState } from "react";
import { Loader2, PlayCircle, StopCircle } from "lucide-react";

type State = { error?: string };
type Action = (state: State, formData: FormData) => Promise<State>;
type Item = { action: Action; label: string; message: string; tone: "primary" | "warning" };

function ActionButton({ action, label, message, tone }: Item) {
  const [state, formAction, pending] = useActionState<State, FormData>(action, {});
  const style =
    tone === "primary"
      ? "bg-[var(--k-primary)] text-[var(--k-on-primary)] hover:bg-[var(--k-primary-hover)]"
      : "border border-[var(--k-warm)]/60 hover:bg-[var(--k-warm)]/15";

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
        className={`inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold transition disabled:opacity-60 ${style}`}
      >
        {pending ? (
          <Loader2 size={15} className="animate-spin" />
        ) : tone === "primary" ? (
          <PlayCircle size={15} />
        ) : (
          <StopCircle size={15} />
        )}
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

export function LeaseActions({ items }: { items: Item[] }) {
  return (
    <>
      {items.map((item) => (
        <ActionButton key={item.label} {...item} />
      ))}
    </>
  );
}