import Link from "next/link";
import { Suspense } from "react";
import { LeaseForm } from "@/app/components/leases/lease-form";
import { PageHeader } from "@/app/components/ui/page-header";
import { createLease } from "@/app/dashboard/leases/actions";
import { db } from "@/lib/db";
import { koboToNairaInput } from "@/lib/money";
import { requireWorkspace } from "@/lib/session";
import { buildMetadata } from "@/lib/seo";

export const metadata = buildMetadata({
  title: "New lease",
  description: "Create a lease in kojoif.",
  path: "/dashboard/leases/new",
  noIndex: true,
});

async function NewLease() {
  const { landlord } = await requireWorkspace();
  const [units, tenants] = await Promise.all([
    db.unit.findMany({
      where: { landlordId: landlord.id, status: "VACANT" },
      include: { property: { select: { name: true } } },
      orderBy: { label: "asc" },
    }),
    db.tenant.findMany({ where: { landlordId: landlord.id }, orderBy: { fullName: "asc" } }),
  ]);

  if (units.length === 0 || tenants.length === 0) {
    return (
      <div className="max-w-2xl rounded-3xl border border-[var(--k-ink)]/10 bg-[var(--k-card)] p-6 text-sm shadow-sm">
        {tenants.length === 0 && (
          <p>
            Add a tenant first. <Link href="/dashboard/tenants/new" className="font-semibold underline underline-offset-4">Add tenant</Link>
          </p>
        )}
        {units.length === 0 && (
          <p className={tenants.length === 0 ? "mt-3" : ""}>
            You have no vacant units. <Link href="/dashboard/properties" className="font-semibold underline underline-offset-4">Go to properties</Link>
          </p>
        )}
      </div>
    );
  }

  return (
    <LeaseForm
      action={createLease}
      // Rent is passed as text: BigInt can't be sent to a client component.
      units={units.map((u) => ({
        id: u.id,
        label: `${u.property.name} · ${u.label}`,
        rent: koboToNairaInput(u.rentKobo),
        frequency: u.frequency,
      }))}
      tenants={tenants.map((t) => ({ id: t.id, fullName: t.fullName }))}
      submitLabel="Save as draft"
      cancelHref="/dashboard/leases"
    />
  );
}

export default function NewLeasePage() {
  return (
    <>
      <PageHeader
        title="New lease"
        description="Saved as a draft first. It starts when you activate it."
        backHref="/dashboard/leases"
        backLabel="All leases"
      />
      <Suspense fallback={<p className="text-sm text-[var(--k-ink)]/60">Loading…</p>}>
        <NewLease />
      </Suspense>
    </>
  );
}