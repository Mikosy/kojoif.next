import { Suspense } from "react";
import { ExternalLink, FileText } from "lucide-react";
import { glass, glassTitle } from "@/app/components/portal/glass";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/dates";
import { KIND_LABEL, formatSize } from "@/lib/documents";
import { requireUser } from "@/lib/session";
import { buildMetadata } from "@/lib/seo";

export const metadata = buildMetadata({
  title: "Documents",
  description: "Your tenancy documents.",
  path: "/portal/documents",
  noIndex: true,
});

async function DocumentsView() {
  const user = await requireUser();

  // Only documents the landlord has shared, on this person's own leases.
  const documents = await db.document.findMany({
    where: { sharedWithTenant: true, lease: { tenant: { userId: user.id } } },
    orderBy: { createdAt: "desc" },
    include: { lease: { include: { unit: { include: { property: { select: { name: true } } } } } } },
  });

  return (
    <>
      <header>
        <p className="text-sm font-medium text-[var(--k-primary)]">Your agreements and notices</p>
        <h1 className="mt-1 text-4xl font-bold tracking-tight sm:text-5xl">Documents</h1>
      </header>

      <section className={`${glass} mt-6 p-5 sm:p-6`}>
        <h2 className={glassTitle}>Shared with you ({documents.length})</h2>
        {documents.length === 0 ? (
          <div className="grid place-items-center p-8 text-center">
            <span className="grid h-12 w-12 place-items-center rounded-full bg-[var(--k-brand-soft)] text-[var(--k-primary)]">
              <FileText size={22} />
            </span>
            <p className="mt-3 text-sm text-[var(--k-ink)]/60">Your landlord hasn&rsquo;t shared any documents yet.</p>
          </div>
        ) : (
          <ul className="mt-3 divide-y divide-white/70">
            {documents.map((d) => (
              <li key={d.id} className="flex items-center gap-3 py-3.5">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-white/70 text-[var(--k-primary)]">
                  <FileText size={18} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium">{d.name}</span>
                  <span className="block truncate text-xs text-[var(--k-ink)]/55">
                    {KIND_LABEL[d.kind]}
                    {d.lease ? ` · ${d.lease.unit.label}, ${d.lease.unit.property.name}` : ""} · {formatDate(d.createdAt)} · {formatSize(d.sizeBytes)}
                  </span>
                </span>
                <a
                  href={`/api/documents/${d.id}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-full bg-[var(--k-primary)] px-4 py-2 text-sm font-semibold text-[var(--k-on-primary)] transition hover:bg-[var(--k-primary-hover)]"
                >
                  <ExternalLink size={14} />
                  Open
                </a>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}

export default function PortalDocumentsPage() {
  return (
    <Suspense fallback={<p className="text-sm text-[var(--k-ink)]/60">Loading…</p>}>
      <DocumentsView />
    </Suspense>
  );
}