import Link from "next/link";
import { Suspense } from "react";
import { Wallet } from "lucide-react";
import { PageHeader } from "@/app/components/ui/page-header";
import { StatusBadge } from "@/app/components/ui/status-badge";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/dates";
import { formatNaira } from "@/lib/money";
import { isOverdue, todayUtc } from "@/lib/rent";
import { requireWorkspace } from "@/lib/session";
import { buildMetadata } from "@/lib/seo";

export const metadata = buildMetadata({
  title: "Rent",
  description: "Rent charges and payments in kojoif.",
  path: "/dashboard/rent",
  noIndex: true,
});

const FILTERS = [
  { key: "review", label: "Needs review" },
  { key: "due", label: "Due" },
  { key: "overdue", label: "Overdue" },
  { key: "paid", label: "Paid" },
] as const;

const OPEN = ["DUE", "PARTIAL"] as ("DUE" | "PARTIAL")[];

async function RentList({ searchParams }: { searchParams: Promise<{ filter?: string }> }) {
  const { filter: raw } = await searchParams;
  const filter = FILTERS.find((f) => f.key === raw)?.key ?? "due";
  const { landlord } = await requireWorkspace();

  const where =
    filter === "paid"
      ? { status: "PAID" as const }
      : filter === "overdue"
        ? { status: { in: OPEN }, dueDate: { lt: todayUtc() } }
        : filter === "review"
          ? { payments: { some: { status: "PENDING" as const } } }
          : { status: { in: OPEN } };

  const [charges, reviewCount] = await Promise.all([
    db.charge.findMany({
      where: { landlordId: landlord.id, ...where },
      orderBy: { dueDate: filter === "paid" ? "desc" : "asc" },
      take: 200,
      include: {
        lease: { include: { tenant: { select: { fullName: true } }, unit: { include: { property: { select: { name: true } } } } } },
        payments: { where: { status: { in: ["CONFIRMED", "PENDING"] } }, select: { amountKobo: true, status: true } },
      },
    }),
    db.charge.count({ where: { landlordId: landlord.id, payments: { some: { status: "PENDING" } } } }),
  ]);

  return (
    <>
      <nav aria-label="Filter" className="mb-4 flex flex-wrap gap-1.5">
        {FILTERS.map((f) => (
          <Link
            key={f.key}
            href={`/dashboard/rent?filter=${f.key}`}
            aria-current={filter === f.key ? "page" : undefined}
            className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium transition ${
              filter === f.key
                ? "bg-[var(--k-primary)] text-[var(--k-on-primary)]"
                : "text-[var(--k-ink)]/70 hover:bg-[var(--k-brand-soft)]"
            }`}
          >
            {f.label}
            {f.key === "review" && reviewCount > 0 && (
              <span className="rounded-full bg-[var(--k-warm)] px-1.5 text-[11px] font-bold text-[#0e2f33]">{reviewCount}</span>
            )}
          </Link>
        ))}
      </nav>

      {charges.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-[var(--k-ink)]/20 bg-[var(--k-card)] p-10 text-center">
          <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-[var(--k-brand-soft)] text-[var(--k-primary)]">
            <Wallet size={22} />
          </span>
          <h2 className="mt-4 text-lg font-semibold">Nothing here</h2>
          <p className="mx-auto mt-1 max-w-sm text-sm text-[var(--k-ink)]/60">
            {filter === "review" ? "No payment proofs are waiting for you." : "Rent charges appear when you activate a lease."}
          </p>
        </div>
      ) : (
        <ul className="divide-y divide-[var(--k-ink)]/10 rounded-3xl border border-[var(--k-ink)]/10 bg-[var(--k-card)] shadow-sm">
          {charges.map((c) => {
            const paid = c.payments
              .filter((p) => p.status === "CONFIRMED")
              .reduce((sum, p) => sum + p.amountKobo, BigInt(0));
            const waiting = c.payments.some((p) => p.status === "PENDING");
            const overdue = isOverdue(c.status, c.dueDate);
            return (
              <li key={c.id}>
                <Link
                  href={`/dashboard/rent/${c.id}`}
                  className="flex items-center gap-3 px-5 py-4 transition first:rounded-t-3xl last:rounded-b-3xl hover:bg-[var(--k-brand-soft)]"
                >
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium">{c.lease.tenant.fullName}</span>
                    <span className="block truncate text-xs text-[var(--k-ink)]/55">
                      {c.lease.unit.label} · {c.lease.unit.property.name}
                    </span>
                    <span className="mt-0.5 block text-xs text-[var(--k-ink)]/55">
                      Due {formatDate(c.dueDate)}
                      {waiting && <span className="ml-2 font-semibold text-[var(--k-ink)]">· Proof waiting</span>}
                    </span>
                  </span>
                  <span className="text-right">
                    <span className="block font-semibold">{formatNaira(c.amountKobo - paid)}</span>
                    <span className="mb-1 block text-xs text-[var(--k-ink)]/55">of {formatNaira(c.amountKobo)}</span>
                    <StatusBadge status={overdue ? "OVERDUE" : c.status} />
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}

export default function RentPage({ searchParams }: { searchParams: Promise<{ filter?: string }> }) {
  return (
    <>
      <PageHeader title="Rent" description="What is owed, and what has been paid." />
      <Suspense fallback={<p className="text-sm text-[var(--k-ink)]/60">Loading rent…</p>}>
        <RentList searchParams={searchParams} />
      </Suspense>
    </>
  );
}