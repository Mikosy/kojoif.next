"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { Loader2 } from "lucide-react";
import type { LeaseState, LeaseValues } from "@/app/dashboard/leases/actions";

const input =
  "w-full rounded-xl border border-[var(--k-ink)]/15 bg-[var(--k-card)] px-4 py-3 text-sm text-[var(--k-ink)] outline-none transition placeholder:text-[var(--k-ink)]/40 focus:border-[var(--k-primary)] focus:ring-4 focus:ring-[var(--k-brand)]/30";

export type UnitOption = { id: string; label: string; rent: string; frequency: string };
export type TenantOption = { id: string; fullName: string };

type LeaseFormProps = {
  action: (state: LeaseState, formData: FormData) => Promise<LeaseState>;
  units: UnitOption[];
  tenants: TenantOption[];
  initial?: LeaseValues;
  submitLabel: string;
  cancelHref: string;
};

export function LeaseForm({ action, units, tenants, initial, submitLabel, cancelHref }: LeaseFormProps) {
  const [state, formAction, pending] = useActionState<LeaseState, FormData>(action, {});
  const v = state.values ?? initial ?? { unitId: "", tenantId: "", startDate: "", endDate: "", rent: "", frequency: "YEARLY" };

  const [unitId, setUnitId] = useState(v.unitId);
  const [rent, setRent] = useState(v.rent);
  const [frequency, setFrequency] = useState(v.frequency);
  const [rentTouched, setRentTouched] = useState(Boolean(initial));

  function pickUnit(id: string) {
    setUnitId(id);
    const unit = units.find((u) => u.id === id);
    if (unit && !rentTouched) {
      setRent(unit.rent);
      setFrequency(unit.frequency);
    }
  }

  return (
    <form
      action={formAction}
      className="max-w-2xl space-y-5 rounded-3xl border border-[var(--k-ink)]/10 bg-[var(--k-card)] p-6 shadow-sm sm:p-8"
    >
      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="unitId" className="mb-1.5 block text-sm font-medium">Unit</label>
          <select id="unitId" name="unitId" required value={unitId} onChange={(e) => pickUnit(e.target.value)} className={input}>
            <option value="" disabled>Choose a vacant unit</option>
            {units.map((u) => (
              <option key={u.id} value={u.id}>{u.label}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="tenantId" className="mb-1.5 block text-sm font-medium">Tenant</label>
          <select id="tenantId" name="tenantId" required defaultValue={v.tenantId} className={input}>
            <option value="" disabled>Choose a tenant</option>
            {tenants.map((t) => (
              <option key={t.id} value={t.id}>{t.fullName}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="startDate" className="mb-1.5 block text-sm font-medium">Start date</label>
          <input id="startDate" name="startDate" type="date" required defaultValue={v.startDate} className={input} />
        </div>
        <div>
          <label htmlFor="endDate" className="mb-1.5 block text-sm font-medium">End date</label>
          <input id="endDate" name="endDate" type="date" required defaultValue={v.endDate} className={input} />
        </div>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="rent" className="mb-1.5 block text-sm font-medium">Rent (₦)</label>
          <input
            id="rent"
            name="rent"
            required
            inputMode="decimal"
            value={rent}
            onChange={(e) => {
              setRent(e.target.value);
              setRentTouched(true);
            }}
            placeholder="e.g. 350000"
            className={input}
          />
        </div>
        <div>
          <label htmlFor="frequency" className="mb-1.5 block text-sm font-medium">Paid</label>
          <select
            id="frequency"
            name="frequency"
            value={frequency}
            onChange={(e) => {
              setFrequency(e.target.value);
              setRentTouched(true);
            }}
            className={input}
          >
            <option value="MONTHLY">Monthly</option>
            <option value="QUARTERLY">Quarterly</option>
            <option value="YEARLY">Yearly</option>
          </select>
        </div>
      </div>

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