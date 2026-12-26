"use client";

import { useActionState } from "react";
import { Loader2 } from "lucide-react";
import type { RepairUpdateState } from "@/app/dashboard/repairs/actions";
import { REPAIR_STATUSES } from "@/lib/repairs";

const input =
  "w-full rounded-xl border border-[var(--k-ink)]/15 bg-[var(--k-card)] px-4 py-3 text-sm text-[var(--k-ink)] outline-none transition placeholder:text-[var(--k-ink)]/40 focus:border-[var(--k-primary)] focus:ring-4 focus:ring-[var(--k-brand)]/30";

type Props = {
  action: (state: RepairUpdateState, formData: FormData) => Promise<RepairUpdateState>;
  status: string;
  note: string;
};

export function RepairUpdateForm({ action, status, note }: Props) {
  const [state, formAction, pending] = useActionState<RepairUpdateState, FormData>(action, {});

  return (
    <form action={formAction} className="mt-4 grid gap-4">
      <div className="max-w-xs">
        <label htmlFor="status" className="mb-1.5 block text-sm font-medium">Status</label>
        <select id="status" name="status" defaultValue={status} className={input}>
          {REPAIR_STATUSES.map((s) => (
            <option key={s.value} value={s.value}>{s.label}</option>
          ))}
        </select>
      </div>
      <div>
        <label htmlFor="note" className="mb-1.5 block text-sm font-medium">Note to the tenant (optional)</label>
        <textarea
          id="note"
          name="note"
          rows={3}
          maxLength={1000}
          defaultValue={note}
          placeholder="e.g. A plumber will visit on Thursday morning."
          className={input}
        />
      </div>

      {state.error && (
        <p role="alert" className="rounded-2xl border border-[var(--k-warm)]/40 bg-[var(--k-warm)]/15 px-4 py-2.5 text-sm">
          {state.error}
        </p>
      )}
      {state.success && (
        <p role="status" className="rounded-2xl bg-[var(--k-brand-soft)] px-4 py-2.5 text-sm">
          Saved. The tenant can see this.
        </p>
      )}

      <div>
        <button
          type="submit"
          disabled={pending}
          className="inline-flex items-center gap-2 rounded-full bg-[var(--k-primary)] px-6 py-3 text-sm font-semibold text-[var(--k-on-primary)] transition hover:bg-[var(--k-primary-hover)] disabled:opacity-60"
        >
          {pending && <Loader2 size={16} className="animate-spin" />}
          Save update
        </button>
      </div>
    </form>
  );
}