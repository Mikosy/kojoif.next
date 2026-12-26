import Link from "next/link";
import { Suspense } from "react";
import { FileText, Plus } from "lucide-react";
import { PageHeader } from "@/app/components/ui/page-header";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/dates";
import { KIND_LABEL, formatSize } from "@/lib/documents";
import { requireWorkspace } from "@/lib/session";
import { buildMetadata } from "@/lib/seo";

export const metadata = buildMetadata({
  title: "Documents",
  description: "Lease documents in kojoif.",
  path: "/dashboard/documents",
  noIndex: true,
});

const addButton = (
  <Link
    href="/dashboard/documents/new"
    className="inline-flex items-center gap-2 rounded-full bg-[var(--k-primary)] px-5 py-2.5 text-sm font-semibold text-[var(--k-on-primary)] transition hover:bg-[var(--k-primary-hover)]"
  >
    <Plus size={16} />
    Upload document
  </Link>
);

async function DocumentList() {
  const { landlord } = await requireWorkspace();
  const documents = await db.document.findMany({
    where: { landlordId: landlord.id },
    orderBy: { createdAt: "desc" },
    take: 200,
    include: { lease: { include: { tenant: { select: { fullName: true } }, unit: { select: { label: true } } } } },
  });

  if (documents.length === 0) {
    return (
      <div className="rounded-3xl border border-dashed border-[var(--k-ink)]/20 bg-[var(--k-card)] p-10 text-center">
        <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-[var(--k-brand-soft)] text-[var(--k-primary)]">
          <FileText size={22} />
        </span>
        <h2 className="mt-4 text-lg font-semibold">No documents yet</h2>
        <p className="mx-auto mt-1 max-w-sm text-sm text-[var(--k-ink)]/60">
          Upload a tenancy agreement or notice and attach it to a lease. You choose whether the tenant can see it.
        </p>
      </div>
    );
  }

  return (
    <ul className="divide-y divide-[var(--k-ink)]/10 rounded-3xl border border-[var(--k-ink)]/10 bg-[var(--k-card)] shadow-sm">
      {documents.map((d) => (
        <li key={d.id}>
          <Link
            href={`/dashboard/documents/${d.id}`}
            className="flex items-center gap-3 px-5 py-4 transition first:rounded-t-3xl last:rounded-b-3xl hover:bg-[var(--k-brand-soft)]"
          >
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[var(--k-brand-soft)] text-[var(--k-primary)]">
              <FileText size={18} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate font-medium">{d.name}</span>
              <span className="block truncate text-xs text-[var(--k-ink)]/55">
                {d.lease ? `${d.lease.tenant.fullName} · ${d.lease.unit.label}` : "No lease"} · {KIND_LABEL[d.kind]}
              </span>
              <span className="block text-xs text-[var(--k-ink)]/55">
                {formatDate(d.createdAt)} · {formatSize(d.sizeBytes)}
              </span>
            </span>
            <span className="rounded-full border border-[var(--k-ink)]/20 px-2.5 py-0.5 text-xs font-medium text-[var(--k-ink)]/65">
              {d.sharedWithTenant ? "Shared" : "Private"}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export default function DocumentsPage() {
  return (
    <>
      <PageHeader title="Documents" description="Agreements and notices attached to leases." actions={addButton} />
      <Suspense fallback={<p className="text-sm text-[var(--k-ink)]/60">Loading documents…</p>}>
        <DocumentList />
      </Suspense>
    </>
  );
}