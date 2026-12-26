"use client";

import { useActionState } from "react";
import { Loader2, Send } from "lucide-react";
import { createRepair, type RepairState } from "@/app/portal/repairs/actions";
import { CAUSES } from "@/lib/repairs";

const input =
  "w-full rounded-xl border border-[var(--k-ink)]/15 bg-white/80 px-4 py-3 text-sm text-[var(--k-ink)] outline-none transition placeholder:text-[var(--k-ink)]/40 focus:border-[var(--k-primary)] focus:ring-4 focus:ring-[var(--k-brand)]/30";

export function RepairForm({ units }: { units: { id: string; label: string }[] }) {
  const [state, formAction, pending] = useActionState<RepairState, FormData>(createRepair, {});
  const v = state.values ?? { unitId: units[0]?.id ?? "", title: "", details: "", cause: "" };

  return (
    <form action={formAction} className="mt-4 space-y-4">
      {units.length > 1 ? (
        <div>
          <label htmlFor="unitId" className="mb-1.5 block text-sm font-medium">Which home?</label>
          <select id="unitId" name="unitId" defaultValue={v.unitId} className={input}>
            {units.map((u) => (
              <option key={u.id} value={u.id}>{u.label}</option>
            ))}
          </select>
        </div>
      ) : (
        <input type="hidden" name="unitId" value={units[0]?.id ?? ""} />
      )}

      <div>
        <label htmlFor="title" className="mb-1.5 block text-sm font-medium">What is wrong?</label>
        <input id="title" name="title" required maxLength={100} defaultValue={v.title} placeholder="e.g. Kitchen tap is leaking" className={input} />
      </div>

      <div>
        <label htmlFor="details" className="mb-1.5 block text-sm font-medium">Details</label>
        <textarea id="details" name="details" required rows={4} maxLength={2000} defaultValue={v.details} placeholder="Where is it, since when, and how bad is it?" className={input} />
      </div>

      <div>
        <label htmlFor="cause" className="mb-1.5 block text-sm font-medium">Did you cause it?</label>
        <select id="cause" name="cause" required defaultValue={v.cause} className={input}>
          <option value="" disabled>Choose one</option>
          {CAUSES.map((c) => (
            <option key={c.value} value={c.value}>{c.label}</option>
          ))}
        </select>
        <p className="mt-1.5 text-xs text-[var(--k-ink)]/55">
          Please be honest. Faults you didn&rsquo;t cause are normally the landlord&rsquo;s to repair.
        </p>
      </div>

      {state.error && (
        <p role="alert" className="rounded-2xl border border-[var(--k-warm)]/40 bg-[var(--k-warm)]/15 px-4 py-2.5 text-sm">
          {state.error}
        </p>
      )}
      {state.success && (
        <p role="status" className="rounded-2xl bg-[var(--k-brand-soft)] px-4 py-2.5 text-sm">
          Sent. Your landlord can now see it.
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        className="inline-flex items-center gap-2 rounded-full bg-[var(--k-primary)] px-6 py-3 text-sm font-semibold text-[var(--k-on-primary)] transition hover:bg-[var(--k-primary-hover)] disabled:opacity-60"
      >
        {pending ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}
        Send request
      </button>
    </form>
  );
}