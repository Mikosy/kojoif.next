"use client";

import { useState, useTransition } from "react";
import { Check, Loader2, X } from "lucide-react";
import { confirmPayment, rejectPayment } from "@/app/dashboard/rent/payment-actions";

export function PaymentReview({ paymentId }: { paymentId: string }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function run(action: (id: string) => Promise<{ error?: string }>) {
    setError(null);
    start(async () => {
      const result = await action(paymentId);
      if (result.error) setError(result.error);
    });
  }

  return (
    <div className="mt-3">
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          disabled={pending}
          onClick={() => run(confirmPayment)}
          className="inline-flex items-center gap-1.5 rounded-full bg-[var(--k-primary)] px-4 py-2 text-sm font-semibold text-[var(--k-on-primary)] transition hover:bg-[var(--k-primary-hover)] disabled:opacity-60"
        >
          {pending ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />}
          Confirm
        </button>
        <button
          type="button"
          disabled={pending}
          onClick={() => {
            if (confirm("Reject this payment? The tenant will see it as rejected.")) run(rejectPayment);
          }}
          className="inline-flex items-center gap-1.5 rounded-full border border-[var(--k-warm)]/60 px-4 py-2 text-sm font-medium transition hover:bg-[var(--k-warm)]/15 disabled:opacity-60"
        >
          <X size={14} />
          Reject
        </button>
      </div>
      {error && (
        <p role="alert" className="mt-2 max-w-md text-xs text-[var(--k-ink)]/70">
          {error}
        </p>
      )}
    </div>
  );
}