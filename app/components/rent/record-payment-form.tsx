"use client";

import { useActionState } from "react";
import { Loader2 } from "lucide-react";
import type { PaymentState } from "@/app/dashboard/rent/actions";

const input =
  "w-full rounded-xl border border-[var(--k-ink)]/15 bg-[var(--k-card)] px-4 py-3 text-sm text-[var(--k-ink)] outline-none transition placeholder:text-[var(--k-ink)]/40 focus:border-[var(--k-primary)] focus:ring-4 focus:ring-[var(--k-brand)]/30";

type Props = {
  action: (state: PaymentState, formData: FormData) => Promise<PaymentState>;
  balance: string; // naira as text, e.g. "350000"
};

export function RecordPaymentForm({ action, balance }: Props) {
  const [state, formAction, pending] = useActionState<PaymentState, FormData>(action, {});

  return (
    <form action={formAction} className="mt-4 grid gap-4 sm:grid-cols-3">
      <div>
        <label htmlFor="amount" className="mb-1.5 block text-sm font-medium">Amount (₦)</label>
        <input id="amount" name="amount" required inputMode="decimal" defaultValue={balance} className={input} />
      </div>
      <div>
        <label htmlFor="method" className="mb-1.5 block text-sm font-medium">Paid by</label>
        <select id="method" name="method" defaultValue="TRANSFER_PROOF" className={input}>
          <option value="TRANSFER_PROOF">Bank transfer</option>
          <option value="CASH">Cash</option>
        </select>
      </div>
      <div>
        <label htmlFor="reference" className="mb-1.5 block text-sm font-medium">Reference (optional)</label>
        <input id="reference" name="reference" maxLength={100} placeholder="e.g. transfer ID" className={input} />
      </div>

      <div className="sm:col-span-3">
        {state.error && (
          <p role="alert" className="mb-3 rounded-2xl border border-[var(--k-warm)]/40 bg-[var(--k-warm)]/15 px-4 py-2.5 text-sm">
            {state.error}
          </p>
        )}
        {state.success && (
          <p role="status" className="mb-3 rounded-2xl bg-[var(--k-brand-soft)] px-4 py-2.5 text-sm">
            Payment recorded.
          </p>
        )}
        <button
          type="submit"
          disabled={pending}
          className="inline-flex items-center gap-2 rounded-full bg-[var(--k-primary)] px-6 py-3 text-sm font-semibold text-[var(--k-on-primary)] transition hover:bg-[var(--k-primary-hover)] disabled:opacity-60"
        >
          {pending && <Loader2 size={16} className="animate-spin" />}
          Record payment
        </button>
      </div>
    </form>
  );
}