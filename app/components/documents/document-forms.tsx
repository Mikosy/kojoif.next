"use client";

import { useActionState, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Loader2, Upload } from "lucide-react";
import { requestDocumentUpload, saveDocument, type DocEditState } from "@/app/dashboard/documents/actions";
import { DOC_KINDS, DOC_TYPES, MAX_DOC_BYTES } from "@/lib/documents";
import { shrinkImage } from "@/lib/shrink-image";

const input =
  "w-full rounded-xl border border-[var(--k-ink)]/15 bg-[var(--k-card)] px-4 py-3 text-sm text-[var(--k-ink)] outline-none transition placeholder:text-[var(--k-ink)]/40 focus:border-[var(--k-primary)] focus:ring-4 focus:ring-[var(--k-brand)]/30";
const shell = "max-w-2xl space-y-5 rounded-3xl border border-[var(--k-ink)]/10 bg-[var(--k-card)] p-6 shadow-sm sm:p-8";
const submit =
  "inline-flex items-center gap-2 rounded-full bg-[var(--k-primary)] px-6 py-3 text-sm font-semibold text-[var(--k-on-primary)] transition hover:bg-[var(--k-primary-hover)] disabled:opacity-60";

export function DocumentUploadForm({ leases }: { leases: { id: string; label: string }[] }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const file = data.get("file");
    const leaseId = String(data.get("leaseId") ?? "");

    setError(null);
    if (!(file instanceof File) || file.size === 0) return setError("Choose a file to upload.");
    if (!DOC_TYPES[file.type]) return setError("Upload a PDF or an image (JPEG, PNG or WebP).");

    setBusy(true);
    try {
      // Images are shrunk to WebP (2,000px keeps scans readable). PDFs are sent as they are.
      const blob: Blob = file.type === "application/pdf" ? file : await shrinkImage(file, { maxSide: 2000, quality: 0.8 });
      if (blob.size > MAX_DOC_BYTES) return setError("The file is over 3 MB. Please upload a smaller one.");

      const asked = await requestDocumentUpload(leaseId, { type: blob.type, size: blob.size });
      if (asked.error || !asked.ticket) return setError(asked.error ?? "Could not start the upload.");

      const upload = new FormData();
      Object.entries(asked.ticket.fields).forEach(([name, value]) => upload.append(name, value));
      upload.append("file", blob, `document.${DOC_TYPES[blob.type] ?? "bin"}`);
      const res = await fetch(asked.ticket.url, { method: "POST", body: upload });
      if (!res.ok) throw new Error("upload failed");

      const saved = await saveDocument({
        leaseId,
        key: asked.ticket.key,
        type: blob.type,
        name: String(data.get("name") ?? ""),
        kind: String(data.get("kind") ?? ""),
        shared: data.get("shared") === "on",
      });
      if (saved.error || !saved.id) return setError(saved.error ?? "Could not save the document.");
      router.push(`/dashboard/documents/${saved.id}`);
    } catch {
      setError("The upload failed. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className={shell}>
      <div>
        <label htmlFor="leaseId" className="mb-1.5 block text-sm font-medium">Lease</label>
        <select id="leaseId" name="leaseId" required defaultValue="" className={input}>
          <option value="" disabled>Choose a lease</option>
          {leases.map((l) => (
            <option key={l.id} value={l.id}>{l.label}</option>
          ))}
        </select>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="name" className="mb-1.5 block text-sm font-medium">Name</label>
          <input id="name" name="name" required maxLength={120} placeholder="e.g. Tenancy agreement 2027" className={input} />
        </div>
        <div>
          <label htmlFor="kind" className="mb-1.5 block text-sm font-medium">Type</label>
          <select id="kind" name="kind" defaultValue="AGREEMENT" className={input}>
            {DOC_KINDS.map((k) => (
              <option key={k.value} value={k.value}>{k.label}</option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <label htmlFor="file" className="mb-1.5 block text-sm font-medium">File (PDF or image, up to 3 MB)</label>
        <input
          id="file"
          name="file"
          type="file"
          accept="application/pdf,image/jpeg,image/png,image/webp"
          className={`${input} file:mr-3 file:rounded-full file:border-0 file:bg-[var(--k-brand-soft)] file:px-3 file:py-1.5 file:text-sm`}
        />
      </div>

      <label className="flex items-center gap-2.5 text-sm">
        <input type="checkbox" name="shared" defaultChecked className="h-4 w-4 accent-[var(--k-primary)]" />
        Let the tenant see this document
      </label>

      {error && (
        <p role="alert" className="rounded-2xl border border-[var(--k-warm)]/40 bg-[var(--k-warm)]/15 px-4 py-2.5 text-sm">
          {error}
        </p>
      )}

      <div className="flex flex-wrap items-center gap-3 pt-1">
        <button type="submit" disabled={busy} className={submit}>
          {busy ? <Loader2 size={16} className="animate-spin" /> : <Upload size={16} />}
          {busy ? "Uploading…" : "Upload document"}
        </button>
        <Link href="/dashboard/documents" className="rounded-full px-4 py-3 text-sm font-medium text-[var(--k-ink)]/70 transition hover:bg-[var(--k-brand-soft)]">
          Cancel
        </Link>
      </div>
    </form>
  );
}

type EditProps = {
  action: (state: DocEditState, formData: FormData) => Promise<DocEditState>;
  initial: { name: string; kind: string; shared: boolean };
  cancelHref: string;
};

export function DocumentEditForm({ action, initial, cancelHref }: EditProps) {
  const [state, formAction, pending] = useActionState<DocEditState, FormData>(action, {});

  return (
    <form action={formAction} className={shell}>
      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="name" className="mb-1.5 block text-sm font-medium">Name</label>
          <input id="name" name="name" required maxLength={120} defaultValue={initial.name} className={input} />
        </div>
        <div>
          <label htmlFor="kind" className="mb-1.5 block text-sm font-medium">Type</label>
          <select id="kind" name="kind" defaultValue={initial.kind} className={input}>
            {DOC_KINDS.map((k) => (
              <option key={k.value} value={k.value}>{k.label}</option>
            ))}
          </select>
        </div>
      </div>

      <label className="flex items-center gap-2.5 text-sm">
        <input type="checkbox" name="shared" defaultChecked={initial.shared} className="h-4 w-4 accent-[var(--k-primary)]" />
        Let the tenant see this document
      </label>

      {state.error && (
        <p role="alert" className="rounded-2xl border border-[var(--k-warm)]/40 bg-[var(--k-warm)]/15 px-4 py-2.5 text-sm">
          {state.error}
        </p>
      )}
      {state.success && (
        <p role="status" className="rounded-2xl bg-[var(--k-brand-soft)] px-4 py-2.5 text-sm">Saved.</p>
      )}

      <div className="flex flex-wrap items-center gap-3 pt-1">
        <button type="submit" disabled={pending} className={submit}>
          {pending && <Loader2 size={16} className="animate-spin" />}
          Save changes
        </button>
        <Link href={cancelHref} className="rounded-full px-4 py-3 text-sm font-medium text-[var(--k-ink)]/70 transition hover:bg-[var(--k-brand-soft)]">
          Back
        </Link>
      </div>
    </form>
  );
}