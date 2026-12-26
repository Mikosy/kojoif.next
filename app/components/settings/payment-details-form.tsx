"use client";

import { useActionState } from "react";
import { Loader2 } from "lucide-react";
import type { DetailsState } from "@/app/dashboard/settings/actions";

const input =
  "w-full rounded-xl border border-[var(--k-ink)]/15 bg-[var(--k-card)] px-4 py-3 text-sm text-[var(--k-ink)] outline-none transition placeholder:text-[var(--k-ink)]/40 focus:border-[var(--k-primary)] focus:ring-4 focus:ring-[var(--k-brand)]/30";

const BANKS = [
  "Access Bank", "Ecobank", "Fidelity Bank", "First Bank of Nigeria", "FCMB", "Globus Bank",
  "Guaranty Trust Bank", "Keystone Bank", "Kuda", "Moniepoint", "OPay", "PalmPay", "Polaris Bank",
  "Providus Bank", "Stanbic IBTC", "Sterling Bank", "United Bank for Africa", "Union Bank",
  "Unity Bank", "Wema Bank", "Zenith Bank",
];

type Props = {
  action: (state: DetailsState, formData: FormData) => Promise<DetailsState>;
  initial: { bankName: string; accountName: string; accountNumber: string };
  canEdit: boolean;
};

export function PaymentDetailsForm({ action, initial, canEdit }: Props) {
  const [state, formAction, pending] = useActionState<DetailsState, FormData>(action, {});

  return (
    <form action={formAction} className="mt-4 grid gap-5 sm:grid-cols-2">
      <fieldset disabled={!canEdit || pending} className="contents">
        <div>
          <label htmlFor="bankName" className="mb-1.5 block text-sm font-medium">Bank</label>
          <input id="bankName" name="bankName" list="ng-banks" maxLength={60} defaultValue={initial.bankName} placeholder="e.g. Zenith Bank" className={input} />
          <datalist id="ng-banks">
            {BANKS.map((b) => <option key={b} value={b} />)}
          </datalist>
        </div>
        <div>
          <label htmlFor="accountNumber" className="mb-1.5 block text-sm font-medium">Account number</label>
          <input id="accountNumber" name="accountNumber" inputMode="numeric" maxLength={10} defaultValue={initial.accountNumber} placeholder="10 digits" className={input} />
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="accountName" className="mb-1.5 block text-sm font-medium">Account name</label>
          <input id="accountName" name="accountName" maxLength={100} defaultValue={initial.accountName} placeholder="Name on the account" className={input} />
        </div>
      </fieldset>

      <div className="sm:col-span-2">
        {state.error && (
          <p role="alert" className="mb-3 rounded-2xl border border-[var(--k-warm)]/40 bg-[var(--k-warm)]/15 px-4 py-2.5 text-sm">
            {state.error}
          </p>
        )}
        {state.success && (
          <p role="status" className="mb-3 rounded-2xl bg-[var(--k-brand-soft)] px-4 py-2.5 text-sm">
            Saved. Tenants now see these details on their rent charges.
          </p>
        )}
        {canEdit ? (
          <button
            type="submit"
            disabled={pending}
            className="inline-flex items-center gap-2 rounded-full bg-[var(--k-primary)] px-6 py-3 text-sm font-semibold text-[var(--k-on-primary)] transition hover:bg-[var(--k-primary-hover)] disabled:opacity-60"
          >
            {pending && <Loader2 size={16} className="animate-spin" />}
            Save details
          </button>
        ) : (
          <p className="text-xs text-[var(--k-ink)]/55">Only the workspace owner can change these.</p>
        )}
      </div>
    </form>
  );
}