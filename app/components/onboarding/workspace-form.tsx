"use client";

import { useActionState } from "react";
import { Loader2 } from "lucide-react";
import { createWorkspace, type WorkspaceState } from "@/app/onboarding/actions";

export function WorkspaceForm() {
  const [state, action, pending] = useActionState<WorkspaceState, FormData>(createWorkspace, {});

  return (
    <form action={action} className="mt-6 space-y-3.5">
      <input
        name="name"
        aria-label="Workspace name"
        required
        minLength={2}
        maxLength={80}
        placeholder="e.g. Adeyemi Properties"
        className="w-full rounded-full border border-transparent bg-white px-5 py-3.5 text-sm text-[var(--k-ink)] shadow-sm outline-none transition placeholder:text-[var(--k-ink)]/40 focus:border-[var(--k-primary)] focus:ring-4 focus:ring-[var(--k-brand)]/40"
      />
      {state.error && (
        <p role="alert" className="rounded-2xl bg-[var(--k-sand)] px-4 py-2.5 text-xs text-[var(--k-ink)]">
          {state.error}
        </p>
      )}
      <button
        type="submit"
        disabled={pending}
        className="flex w-full items-center justify-center gap-2 rounded-full bg-[var(--k-primary)] px-4 py-3.5 text-sm font-semibold text-white transition hover:bg-[var(--k-primary-hover)] disabled:opacity-60"
      >
        {pending && <Loader2 size={16} className="animate-spin" />}
        Create workspace
      </button>
    </form>
  );
}