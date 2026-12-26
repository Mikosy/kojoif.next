"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Loader2 } from "lucide-react";
import type { PropertyState, PropertyValues } from "@/app/dashboard/properties/actions";

const STATES = [
  "Abia", "Adamawa", "Akwa Ibom", "Anambra", "Bauchi", "Bayelsa", "Benue", "Borno",
  "Cross River", "Delta", "Ebonyi", "Edo", "Ekiti", "Enugu", "FCT Abuja", "Gombe", "Imo",
  "Jigawa", "Kaduna", "Kano", "Katsina", "Kebbi", "Kogi", "Kwara", "Lagos", "Nasarawa",
  "Niger", "Ogun", "Ondo", "Osun", "Oyo", "Plateau", "Rivers", "Sokoto", "Taraba", "Yobe",
  "Zamfara",
];

const input =
  "w-full rounded-xl border border-[var(--k-ink)]/15 bg-[var(--k-card)] px-4 py-3 text-sm text-[var(--k-ink)] outline-none transition placeholder:text-[var(--k-ink)]/40 focus:border-[var(--k-primary)] focus:ring-4 focus:ring-[var(--k-brand)]/30";

type PropertyFormProps = {
  action: (state: PropertyState, formData: FormData) => Promise<PropertyState>;
  initial?: PropertyValues;
  submitLabel: string;
  cancelHref: string;
};

export function PropertyForm({ action, initial, submitLabel, cancelHref }: PropertyFormProps) {
  const [state, formAction, pending] = useActionState<PropertyState, FormData>(action, {});
  const v = state.values ?? initial ?? { name: "", address: "", city: "", state: "" };

  return (
    <form
      action={formAction}
      className="max-w-2xl space-y-5 rounded-3xl border border-[var(--k-ink)]/10 bg-[var(--k-card)] p-6 shadow-sm sm:p-8"
    >
      <div>
        <label htmlFor="name" className="mb-1.5 block text-sm font-medium">Property name</label>
        <input id="name" name="name" required maxLength={120} defaultValue={v.name} placeholder="e.g. Surulere Court" className={input} />
      </div>

      <div>
        <label htmlFor="address" className="mb-1.5 block text-sm font-medium">Street address</label>
        <input id="address" name="address" required defaultValue={v.address} placeholder="e.g. 12 Bode Thomas Street" className={input} />
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="city" className="mb-1.5 block text-sm font-medium">City or town</label>
          <input id="city" name="city" required maxLength={80} defaultValue={v.city} placeholder="e.g. Surulere" className={input} />
        </div>
        <div>
          <label htmlFor="state" className="mb-1.5 block text-sm font-medium">State</label>
          <input id="state" name="state" required maxLength={60} list="ng-states" defaultValue={v.state} placeholder="e.g. Lagos" className={input} />
          <datalist id="ng-states">
            {STATES.map((s) => <option key={s} value={s} />)}
          </datalist>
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