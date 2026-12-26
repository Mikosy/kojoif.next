import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { ExternalLink, Pencil } from "lucide-react";
import { ConfirmDeleteButton } from "@/app/components/ui/confirm-delete-button";
import { PageHeader } from "@/app/components/ui/page-header";
import { deleteDocument } from "@/app/dashboard/documents/actions";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/dates";
import { KIND_LABEL, formatSize } from "@/lib/documents";
import { requireWorkspace } from "@/lib/session";
import { buildMetadata } from "@/lib/seo";

export const metadata = buildMetadata({
  title: "Document",
  description: "A document in kojoif.",
  path: "/dashboard/documents",
  noIndex: true,
});

async function DocumentDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { landlord } = await requireWorkspace();

  const doc = await db.document.findFirst({
    where: { id, landlordId: landlord.id },
    include: { lease: { include: { tenant: true, unit: { include: { property: true } } } } },
  });
  if (!doc) notFound();

  return (
    <>
      <PageHeader
        title={doc.name}
        description={KIND_LABEL[doc.kind]}
        backHref="/dashboard/documents"
        backLabel="All documents"
        actions={
          <>
            <a
              href={`/api/documents/${doc.id}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-full bg-[var(--k-primary)] px-5 py-2.5 text-sm font-semibold text-[var(--k-on-primary)] transition hover:bg-[var(--k-primary-hover)]"
            >
              <ExternalLink size={15} />
              Open file
            </a>
            <Link
              href={`/dashboard/documents/${doc.id}/edit`}
              className="inline-flex items-center gap-2 rounded-full border border-[var(--k-ink)]/20 px-5 py-2.5 text-sm font-semibold transition hover:bg-[var(--k-brand-soft)]"
            >
              <Pencil size={15} />
              Edit
            </Link>
            <ConfirmDeleteButton
              action={deleteDocument.bind(null, doc.id)}
              message="Delete this document and its file? This cannot be undone."
            />
          </>
        }
      />

      <section className="rounded-3xl border border-[var(--k-ink)]/10 bg-[var(--k-card)] p-6 shadow-sm">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-[var(--k-ink)]/45">Details</h2>
        <dl className="mt-4 grid gap-5 sm:grid-cols-2">
          <div>
            <dt className="text-xs text-[var(--k-ink)]/55">Uploaded</dt>
            <dd className="mt-1 text-sm font-medium">{formatDate(doc.createdAt)}</dd>
          </div>
          <div>
            <dt className="text-xs text-[var(--k-ink)]/55">Size</dt>
            <dd className="mt-1 text-sm font-medium">{formatSize(doc.sizeBytes)}</dd>
          </div>
          <div>
            <dt className="text-xs text-[var(--k-ink)]/55">Tenant can see it</dt>
            <dd className="mt-1 text-sm font-medium">{doc.sharedWithTenant ? "Yes" : "No, private to you"}</dd>
          </div>
          {doc.lease && (
            <div>
              <dt className="text-xs text-[var(--k-ink)]/55">Lease</dt>
              <dd className="mt-1 text-sm font-medium">
                <Link href={`/dashboard/leases/${doc.lease.id}`} className="underline underline-offset-4">
                  {doc.lease.tenant.fullName} · {doc.lease.unit.label}
                </Link>
                <span className="text-[var(--k-ink)]/60"> · {doc.lease.unit.property.name}</span>
              </dd>
            </div>
          )}
        </dl>
      </section>
    </>
  );
}

export default function DocumentPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<p className="text-sm text-[var(--k-ink)]/60">Loading document…</p>}>
      <DocumentDetail params={params} />
    </Suspense>
  );
}