import { Suspense } from "react";
import { notFound } from "next/navigation";
import { PageHeader } from "@/app/components/ui/page-header";
import { UnitForm } from "@/app/components/units/unit-form";
import { updateUnit } from "@/app/dashboard/properties/[id]/units/actions";
import { db } from "@/lib/db";
import { koboToNairaInput } from "@/lib/money";
import { requireWorkspace } from "@/lib/session";
import { buildMetadata } from "@/lib/seo";

export const metadata = buildMetadata({
  title: "Edit unit",
  description: "Edit a unit in kojoif.",
  path: "/dashboard/properties",
  noIndex: true,
});

type Params = Promise<{ id: string; unitId: string }>;

async function EditUnit({ params }: { params: Params }) {
  const { id, unitId } = await params;
  const { landlord } = await requireWorkspace();

  const unit = await db.unit.findFirst({
    where: { id: unitId, propertyId: id, landlordId: landlord.id },
  });
  if (!unit) notFound();

  const back = `/dashboard/properties/${unit.propertyId}/units/${unit.id}`;

  return (
    <>
      <PageHeader title="Edit unit" description={unit.label} backHref={back} backLabel="Back to unit" />
      <UnitForm
        action={updateUnit.bind(null, unit.propertyId, unit.id)}
        initial={{
          label: unit.label,
          // Passed as text: BigInt can't be sent to a client component.
          rent: koboToNairaInput(unit.rentKobo),
          frequency: unit.frequency,
          status: unit.status === "OCCUPIED" ? "VACANT" : unit.status,
        }}
        statusLocked={unit.status === "OCCUPIED"}
        submitLabel="Save changes"
        cancelHref={back}
      />
    </>
  );
}

export default function EditUnitPage({ params }: { params: Params }) {
  return (
    <Suspense fallback={<p className="text-sm text-[var(--k-ink)]/60">Loading…</p>}>
      <EditUnit params={params} />
    </Suspense>
  );
}