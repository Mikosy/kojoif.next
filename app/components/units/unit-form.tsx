"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Loader2 } from "lucide-react";
import type { UnitState, UnitValues } from "@/app/dashboard/properties/[id]/units/actions";

const input =
  "w-full rounded-xl border border-[var(--k-ink)]/15 bg-[var(--k-card)] px-4 py-3 text-sm text-[var(--k-ink)] outline-none transition placeholder:text-[var(--k-ink)]/40 focus:border-[var(--k-primary)] focus:ring-4 focus:ring-[var(--k-brand)]/30";

type UnitFormProps = {
  action: (state: UnitState, formData: FormData) => Promise<UnitState>;
  initial?: UnitValues;
  statusLocked?: boolean;
  submitLabel: string;
  cancelHref: string;
};

export function UnitForm({ action, initial, statusLocked, submitLabel, cancelHref }: UnitFormProps) {
  const [state, formAction, pending] = useActionState<UnitState, FormData>(action, {});
  const v = state.values ?? initial ?? { label: "", rent: "", frequency: "YEARLY", status: "VACANT" };

  return (
    <form
      action={formAction}
      className="max-w-2xl space-y-5 rounded-3xl border border-[var(--k-ink)]/10 bg-[var(--k-card)] p-6 shadow-sm sm:p-8"
    >
      <div>
        <label htmlFor="label" className="mb-1.5 block text-sm font-medium">Unit name</label>
        <input id="label" name="label" required maxLength={60} defaultValue={v.label} placeholder="e.g. Flat 2B or Room 4" className={input} />
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="rent" className="mb-1.5 block text-sm font-medium">Rent (₦)</label>
          <input id="rent" name="rent" required inputMode="decimal" defaultValue={v.rent} placeholder="e.g. 350000" className={input} />
        </div>
        <div>
          <label htmlFor="frequency" className="mb-1.5 block text-sm font-medium">Paid</label>
          <select id="frequency" name="frequency" defaultValue={v.frequency} className={input}>
            <option value="MONTHLY">Monthly</option>
            <option value="QUARTERLY">Quarterly</option>
            <option value="YEARLY">Yearly</option>
          </select>
        </div>
      </div>

      {statusLocked ? (
        <p className="rounded-2xl bg-[var(--k-brand-soft)] px-4 py-3 text-sm text-[var(--k-ink)]/75">
          This unit is occupied. Its status changes when the lease ends.
        </p>
      ) : (
        <div>
          <label htmlFor="status" className="mb-1.5 block text-sm font-medium">Status</label>
          <select id="status" name="status" defaultValue={v.status} className={input}>
            <option value="VACANT">Vacant (available to rent)</option>
            <option value="UNAVAILABLE">Unavailable (under repair or not for rent)</option>
          </select>
        </div>
      )}

      {state.error && (
        <p role="alert" className="rounded-2xl border border-[var(--k-warm)]/40 bg-[var(--k-warm)]/15 px-4 py-2.5 text-sm">
          {state.error}
        </p>
      )}

      <div className="flex flex-wrap items-center gap-3 pt-1">
        <button
          type="submit"
          disabled={pending}
          className="inline-flex items-center gap-2 rounded-full bg-[var(--k-primary)] px-6 py-3 text-sm font-semibold text-[var(--k-on-primary)] transition hover:bg-[var(--k-primary-hover)] disabled:opacity-60"
        >
          {pending && <Loader2 size={16} className="animate-spin" />}
          {submitLabel}
        </button>
        <Link href={cancelHref} className="rounded-full px-4 py-3 text-sm font-medium text-[var(--k-ink)]/70 transition hover:bg-[var(--k-brand-soft)]">
          Cancel
        </Link>
      </div>
    </form>
  );
}