import Link from "next/link";
import { Suspense } from "react";
import { Wrench } from "lucide-react";
import { PageHeader } from "@/app/components/ui/page-header";
import { StatusBadge } from "@/app/components/ui/status-badge";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/dates";
import { CAUSE_LABEL } from "@/lib/repairs";
import { requireWorkspace } from "@/lib/session";
import { buildMetadata } from "@/lib/seo";

export const metadata = buildMetadata({
  title: "Repairs",
  description: "Repair requests from your tenants in kojoif.",
  path: "/dashboard/repairs",
  noIndex: true,
});

const FILTERS = [
  { key: "open", label: "Open" },
  { key: "progress", label: "In progress" },
  { key: "resolved", label: "Resolved" },
  { key: "all", label: "All" },
] as const;

async function RepairList({ searchParams }: { searchParams: Promise<{ filter?: string }> }) {
  const { filter: raw } = await searchParams;
  const filter = FILTERS.find((f) => f.key === raw)?.key ?? "open";
  const { landlord } = await requireWorkspace();

  const status =
    filter === "open"
      ? { status: "OPEN" as const }
      : filter === "progress"
        ? { status: "IN_PROGRESS" as const }
        : filter === "resolved"
          ? { status: { in: ["RESOLVED", "CLOSED"] as ("RESOLVED" | "CLOSED")[] } }
          : {};

  const repairs = await db.repairRequest.findMany({
    where: { landlordId: landlord.id, ...status },
    orderBy: { createdAt: "desc" },
    take: 200,
    include: {
      tenant: { select: { fullName: true } },
      unit: { include: { property: { select: { name: true } } } },
    },
  });

  return (
    <>
      <nav aria-label="Filter" className="mb-4 flex flex-wrap gap-1.5">
        {FILTERS.map((f) => (
          <Link
            key={f.key}
            href={`/dashboard/repairs?filter=${f.key}`}
            aria-current={filter === f.key ? "page" : undefined}
            className={`rounded-full px-4 py-2 text-sm font-medium transition ${
              filter === f.key
                ? "bg-[var(--k-primary)] text-[var(--k-on-primary)]"
                : "text-[var(--k-ink)]/70 hover:bg-[var(--k-brand-soft)]"
            }`}
          >
            {f.label}
          </Link>
        ))}
      </nav>

      {repairs.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-[var(--k-ink)]/20 bg-[var(--k-card)] p-10 text-center">
          <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-[var(--k-brand-soft)] text-[var(--k-primary)]">
            <Wrench size={22} />
          </span>
          <h2 className="mt-4 text-lg font-semibold">Nothing here</h2>
          <p className="mx-auto mt-1 max-w-sm text-sm text-[var(--k-ink)]/60">
            Repair requests appear when a tenant with an active lease reports a fault.
          </p>
        </div>
      ) : (
        <ul className="divide-y divide-[var(--k-ink)]/10 rounded-3xl border border-[var(--k-ink)]/10 bg-[var(--k-card)] shadow-sm">
          {repairs.map((r) => (
            <li key={r.id}>
              <Link
                href={`/dashboard/repairs/${r.id}`}
                className="flex items-center gap-3 px-5 py-4 transition first:rounded-t-3xl last:rounded-b-3xl hover:bg-[var(--k-brand-soft)]"
              >
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium">{r.title}</span>
                  <span className="block truncate text-xs text-[var(--k-ink)]/55">
                    {r.tenant.fullName} · {r.unit.label}, {r.unit.property.name}
                  </span>
                  <span className="mt-0.5 block text-xs text-[var(--k-ink)]/55">
                    {formatDate(r.createdAt)} · Tenant says: {CAUSE_LABEL[r.cause]}
                  </span>
                </span>
                <StatusBadge status={r.status} />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

export default function RepairsPage({ searchParams }: { searchParams: Promise<{ filter?: string }> }) {
  return (
    <>
      <PageHeader title="Repairs" description="Faults reported by your tenants." />
      <Suspense fallback={<p className="text-sm text-[var(--k-ink)]/60">Loading repairs…</p>}>
        <RepairList searchParams={searchParams} />
      </Suspense>
    </>
  );
}