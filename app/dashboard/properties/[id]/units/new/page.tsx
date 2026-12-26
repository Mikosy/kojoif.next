import { Suspense } from "react";
import { notFound } from "next/navigation";
import { PageHeader } from "@/app/components/ui/page-header";
import { UnitForm } from "@/app/components/units/unit-form";
import { createUnit } from "@/app/dashboard/properties/[id]/units/actions";
import { db } from "@/lib/db";
import { requireWorkspace } from "@/lib/session";
import { buildMetadata } from "@/lib/seo";

export const metadata = buildMetadata({
  title: "Add unit",
  description: "Add a unit to a property in kojoif.",
  path: "/dashboard/properties",
  noIndex: true,
});

async function NewUnit({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { landlord } = await requireWorkspace();
  const property = await db.property.findFirst({ where: { id, landlordId: landlord.id } });
  if (!property) notFound();

  return (
    <>
      <PageHeader
        title="Add unit"
        description={property.name}
        backHref={`/dashboard/properties/${property.id}`}
        backLabel="Back to property"
      />
      <UnitForm
        action={createUnit.bind(null, property.id)}
        submitLabel="Save unit"
        cancelHref={`/dashboard/properties/${property.id}`}
      />
    </>
  );
}

export default function NewUnitPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<p className="text-sm text-[var(--k-ink)]/60">Loading…</p>}>
      <NewUnit params={params} />
    </Suspense>
  );
}