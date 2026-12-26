import { Suspense } from "react";
import { notFound } from "next/navigation";
import { DocumentEditForm } from "@/app/components/documents/document-forms";
import { PageHeader } from "@/app/components/ui/page-header";
import { updateDocument } from "@/app/dashboard/documents/actions";
import { db } from "@/lib/db";
import { requireWorkspace } from "@/lib/session";
import { buildMetadata } from "@/lib/seo";

export const metadata = buildMetadata({
  title: "Edit document",
  description: "Edit a document in kojoif.",
  path: "/dashboard/documents",
  noIndex: true,
});

async function EditDocument({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { landlord } = await requireWorkspace();

  const doc = await db.document.findFirst({ where: { id, landlordId: landlord.id } });
  if (!doc) notFound();

  return (
    <>
      <PageHeader
        title="Edit document"
        description="You can rename it or change who sees it. To replace the file, upload a new one and delete this one."
        backHref={`/dashboard/documents/${doc.id}`}
        backLabel="Back to document"
      />
      <DocumentEditForm
        action={updateDocument.bind(null, doc.id)}
        initial={{ name: doc.name, kind: doc.kind, shared: doc.sharedWithTenant }}
        cancelHref={`/dashboard/documents/${doc.id}`}
      />
    </>
  );
}

export default function EditDocumentPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<p className="text-sm text-[var(--k-ink)]/60">Loading…</p>}>
      <EditDocument params={params} />
    </Suspense>
  );
}