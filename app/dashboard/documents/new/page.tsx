import Link from "next/link";
import { Suspense } from "react";
import { DocumentUploadForm } from "@/app/components/documents/document-forms";
import { PageHeader } from "@/app/components/ui/page-header";
import { db } from "@/lib/db";
import { requireWorkspace } from "@/lib/session";
import { buildMetadata } from "@/lib/seo";

export const metadata = buildMetadata({
  title: "Upload document",
  description: "Upload a document to a lease in kojoif.",
  path: "/dashboard/documents/new",
  noIndex: true,
});

async function NewDocument() {
  const { landlord } = await requireWorkspace();
  const leases = await db.lease.findMany({
    where: { landlordId: landlord.id },
    orderBy: { startDate: "desc" },
    include: { tenant: { select: { fullName: true } }, unit: { select: { label: true } } },
  });

  if (leases.length === 0) {
    return (
      <div className="max-w-2xl rounded-3xl border border-[var(--k-ink)]/10 bg-[var(--k-card)] p-6 text-sm shadow-sm">
        Documents belong to a lease. Create one first.{" "}
        <Link href="/dashboard/leases/new" className="font-semibold underline underline-offset-4">New lease</Link>
      </div>
    );
  }

  return (
    <DocumentUploadForm
      leases={leases.map((l) => ({ id: l.id, label: `${l.tenant.fullName} · ${l.unit.label}` }))}
    />
  );
}

export default function NewDocumentPage() {
  return (
    <>
      <PageHeader
        title="Upload document"
        description="PDF or image, up to 3 MB."
        backHref="/dashboard/documents"
        backLabel="All documents"
      />
      <Suspense fallback={<p className="text-sm text-[var(--k-ink)]/60">Loading…</p>}>
        <NewDocument />
      </Suspense>
    </>
  );
}