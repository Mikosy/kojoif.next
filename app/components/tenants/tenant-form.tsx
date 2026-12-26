"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Loader2 } from "lucide-react";
import type { TenantState, TenantValues } from "@/app/dashboard/tenants/actions";

const input =
  "w-full rounded-xl border border-[var(--k-ink)]/15 bg-[var(--k-card)] px-4 py-3 text-sm text-[var(--k-ink)] outline-none transition placeholder:text-[var(--k-ink)]/40 focus:border-[var(--k-primary)] focus:ring-4 focus:ring-[var(--k-brand)]/30";

type TenantFormProps = {
  action: (state: TenantState, formData: FormData) => Promise<TenantState>;
  initial?: TenantValues;
  submitLabel: string;
  cancelHref: string;
};

export function TenantForm({ action, initial, submitLabel, cancelHref }: TenantFormProps) {
  const [state, formAction, pending] = useActionState<TenantState, FormData>(action, {});
  const v = state.values ?? initial ?? { fullName: "", email: "", phone: "" };

  return (
    <form
      action={formAction}
      className="max-w-2xl space-y-5 rounded-3xl border border-[var(--k-ink)]/10 bg-[var(--k-card)] p-6 shadow-sm sm:p-8"
    >
      <div>
        <label htmlFor="fullName" className="mb-1.5 block text-sm font-medium">Full name</label>
        <input id="fullName" name="fullName" required maxLength={100} autoComplete="off" defaultValue={v.fullName} placeholder="e.g. Chioma Okafor" className={input} />
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="email" className="mb-1.5 block text-sm font-medium">Email</label>
          <input id="email" name="email" type="email" required maxLength={150} autoComplete="off" defaultValue={v.email} placeholder="name@example.com" className={input} />
        </div>
        <div>
          <label htmlFor="phone" className="mb-1.5 block text-sm font-medium">Phone</label>
          <input id="phone" name="phone" type="tel" required maxLength={20} autoComplete="off" defaultValue={v.phone} placeholder="08012345678" className={input} />
        </div>
      </div>

      <p className="text-xs text-[var(--k-ink)]/55">
        The tenant sees their own rent and repairs when they sign in to kojoif with this email.
      </p>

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