import Link from "next/link";
import { Suspense } from "react";
import { Plus, ScrollText } from "lucide-react";
import { PageHeader } from "@/app/components/ui/page-header";
import { StatusBadge } from "@/app/components/ui/status-badge";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/dates";
import { FREQUENCY_LABEL, formatNaira } from "@/lib/money";
import { requireWorkspace } from "@/lib/session";
import { buildMetadata } from "@/lib/seo";

export const metadata = buildMetadata({
  title: "Leases",
  description: "Your tenancy agreements in kojoif.",
  path: "/dashboard/leases",
  noIndex: true,
});

const addButton = (
  <Link
    href="/dashboard/leases/new"
    className="inline-flex items-center gap-2 rounded-full bg-[var(--k-primary)] px-5 py-2.5 text-sm font-semibold text-[var(--k-on-primary)] transition hover:bg-[var(--k-primary-hover)]"
  >
    <Plus size={16} />
    New lease
  </Link>
);

async function LeaseList() {
  const { landlord } = await requireWorkspace();
  const leases = await db.lease.findMany({
    where: { landlordId: landlord.id },
    orderBy: { startDate: "desc" },
    include: { tenant: true, unit: { include: { property: true } } },
  });

  if (leases.length === 0) {
    return (
      <div className="rounded-3xl border border-dashed border-[var(--k-ink)]/20 bg-[var(--k-card)] p-10 text-center">
        <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-[var(--k-brand-soft)] text-[var(--k-primary)]">
          <ScrollText size={22} />
        </span>
        <h2 className="mt-4 text-lg font-semibold">No leases yet</h2>
        <p className="mx-auto mt-1 max-w-sm text-sm text-[var(--k-ink)]/60">
          You need a tenant and a vacant unit. Then a lease connects them and starts the rent.
        </p>
      </div>
    );
  }

  return (
    <ul className="divide-y divide-[var(--k-ink)]/10 rounded-3xl border border-[var(--k-ink)]/10 bg-[var(--k-card)] shadow-sm">
      {leases.map((l) => (
        <li key={l.id}>
          <Link
            href={`/dashboard/leases/${l.id}`}
            className="flex items-center gap-3 px-5 py-4 transition first:rounded-t-3xl last:rounded-b-3xl hover:bg-[var(--k-brand-soft)]"
          >
            <span className="min-w-0 flex-1">
              <span className="block truncate font-medium">{l.tenant.fullName}</span>
              <span className="block truncate text-xs text-[var(--k-ink)]/55">
                {l.unit.label} · {l.unit.property.name}
              </span>
              <span className="mt-0.5 block text-xs text-[var(--k-ink)]/55">
                {formatDate(l.startDate)} to {formatDate(l.endDate)} · {formatNaira(l.rentKobo)} / {FREQUENCY_LABEL[l.frequency]}
              </span>
            </span>
            <StatusBadge status={l.status} />
          </Link>
        </li>
      ))}
    </ul>
  );
}

export default function LeasesPage() {
  return (
    <>
      <PageHeader title="Leases" description="Who rents what, and for how long." actions={addButton} />
      <Suspense fallback={<p className="text-sm text-[var(--k-ink)]/60">Loading leases…</p>}>
        <LeaseList />
      </Suspense>
    </>
  );
}