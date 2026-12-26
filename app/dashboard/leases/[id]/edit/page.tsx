import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { LeaseForm } from "@/app/components/leases/lease-form";
import { PageHeader } from "@/app/components/ui/page-header";
import { updateLease } from "@/app/dashboard/leases/actions";
import { db } from "@/lib/db";
import { toDateInput } from "@/lib/dates";
import { koboToNairaInput } from "@/lib/money";
import { requireWorkspace } from "@/lib/session";
import { buildMetadata } from "@/lib/seo";

export const metadata = buildMetadata({
  title: "Edit lease",
  description: "Edit a draft lease in kojoif.",
  path: "/dashboard/leases",
  noIndex: true,
});

async function EditLease({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { landlord } = await requireWorkspace();

  const lease = await db.lease.findFirst({ where: { id, landlordId: landlord.id } });
  if (!lease) notFound();
  if (lease.status !== "DRAFT") redirect(`/dashboard/leases/${lease.id}`);

  const [units, tenants] = await Promise.all([
    db.unit.findMany({
      where: { landlordId: landlord.id, OR: [{ status: "VACANT" }, { id: lease.unitId }] },
      include: { property: { select: { name: true } } },
      orderBy: { label: "asc" },
    }),
    db.tenant.findMany({ where: { landlordId: landlord.id }, orderBy: { fullName: "asc" } }),
  ]);

  return (
    <>
      <PageHeader
        title="Edit lease"
        description="Only draft leases can be edited."
        backHref={`/dashboard/leases/${lease.id}`}
        backLabel="Back to lease"
      />
      <LeaseForm
        action={updateLease.bind(null, lease.id)}
        units={units.map((u) => ({
          id: u.id,
          label: `${u.property.name} · ${u.label}`,
          rent: koboToNairaInput(u.rentKobo),
          frequency: u.frequency,
        }))}
        tenants={tenants.map((t) => ({ id: t.id, fullName: t.fullName }))}
        initial={{
          unitId: lease.unitId,
          tenantId: lease.tenantId,
          startDate: toDateInput(lease.startDate),
          endDate: toDateInput(lease.endDate),
          rent: koboToNairaInput(lease.rentKobo),
          frequency: lease.frequency,
        }}
        submitLabel="Save changes"
        cancelHref={`/dashboard/leases/${lease.id}`}
      />
    </>
  );
}

export default function EditLeasePage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<p className="text-sm text-[var(--k-ink)]/60">Loading…</p>}>
      <EditLease params={params} />
    </Suspense>
  );
}