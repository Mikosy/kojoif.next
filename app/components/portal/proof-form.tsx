"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Upload } from "lucide-react";
import { requestProofUpload, submitProof } from "@/app/portal/charges/[id]/proof-actions";
import { shrinkImage } from "@/lib/shrink-image";

const input =
  "w-full rounded-xl border border-[var(--k-ink)]/15 bg-[var(--k-card)] px-4 py-3 text-sm text-[var(--k-ink)] outline-none transition placeholder:text-[var(--k-ink)]/40 focus:border-[var(--k-primary)] focus:ring-4 focus:ring-[var(--k-brand)]/30";

export function ProofForm({ chargeId, balance }: { chargeId: string; balance: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    const file = data.get("receipt");
    const amount = String(data.get("amount") ?? "");
    const reference = String(data.get("reference") ?? "");

    setError(null);
    setSent(false);
    if (!(file instanceof File) || file.size === 0) {
      setError("Choose a photo or screenshot of your receipt.");
      return;
    }

    setBusy(true);
    try {
      const blob = await shrinkImage(file);
      const asked = await requestProofUpload(chargeId, { type: blob.type, size: blob.size, amount });
      if (asked.error || !asked.ticket) {
        setError(asked.error ?? "Could not start the upload.");
        return;
      }

      const upload = new FormData();
      Object.entries(asked.ticket.fields).forEach(([name, value]) => upload.append(name, value));
      upload.append("file", blob, `receipt.${blob.type === "image/webp" ? "webp" : "jpg"}`);
      const res = await fetch(asked.ticket.url, { method: "POST", body: upload });
      if (!res.ok) throw new Error("upload failed");

      const saved = await submitProof(chargeId, { key: asked.ticket.key, amount, reference });
      if (saved.error) {
        setError(saved.error);
        return;
      }
      form.reset();
      setSent(true);
      router.refresh();
    } catch {
      setError("The upload failed. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="mt-5 grid gap-4 border-t border-[var(--k-ink)]/10 pt-5 sm:grid-cols-2">
      <p className="text-sm font-medium sm:col-span-2">Already paid? Send your receipt.</p>
      <div>
        <label htmlFor="amount" className="mb-1.5 block text-sm font-medium">Amount you sent (₦)</label>
        <input id="amount" name="amount" required inputMode="decimal" defaultValue={balance} className={input} />
      </div>
      <div>
        <label htmlFor="reference" className="mb-1.5 block text-sm font-medium">Reference (optional)</label>
        <input id="reference" name="reference" maxLength={100} placeholder="e.g. transfer ID" className={input} />
      </div>
      <div className="sm:col-span-2">
        <label htmlFor="receipt" className="mb-1.5 block text-sm font-medium">Receipt (photo or screenshot)</label>
        <input id="receipt" name="receipt" type="file" accept="image/jpeg,image/png,image/webp" className={`${input} file:mr-3 file:rounded-full file:border-0 file:bg-[var(--k-brand-soft)] file:px-3 file:py-1.5 file:text-sm`} />
      </div>

      <div className="sm:col-span-2">
        {error && (
          <p role="alert" className="mb-3 rounded-2xl border border-[var(--k-warm)]/40 bg-[var(--k-warm)]/15 px-4 py-2.5 text-sm">
            {error}
          </p>
        )}
        {sent && (
          <p role="status" className="mb-3 rounded-2xl bg-[var(--k-brand-soft)] px-4 py-2.5 text-sm">
            Sent. Your landlord will check it and confirm.
          </p>
        )}
        <button
          type="submit"
          disabled={busy}
          className="inline-flex items-center gap-2 rounded-full bg-[var(--k-primary)] px-6 py-3 text-sm font-semibold text-[var(--k-on-primary)] transition hover:bg-[var(--k-primary-hover)] disabled:opacity-60"
        >
          {busy ? <Loader2 size={16} className="animate-spin" /> : <Upload size={16} />}
          {busy ? "Sending…" : "Send receipt"}
        </button>
      </div>
    </form>
  );
}