import { Suspense } from "react";
import { notFound } from "next/navigation";
import { PageHeader } from "@/app/components/ui/page-header";
import { PropertyForm } from "@/app/components/properties/property-form";
import { updateProperty } from "@/app/dashboard/properties/actions";
import { db } from "@/lib/db";
import { requireWorkspace } from "@/lib/session";
import { buildMetadata } from "@/lib/seo";

export const metadata = buildMetadata({
  title: "Edit property",
  description: "Edit a property in kojoif.",
  path: "/dashboard/properties",
  noIndex: true,
});

async function EditProperty({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { landlord } = await requireWorkspace();

  const property = await db.property.findFirst({ where: { id, landlordId: landlord.id } });
  if (!property) notFound();

  return (
    <>
      <PageHeader
        title="Edit property"
        description={property.name}
        backHref={`/dashboard/properties/${property.id}`}
        backLabel="Back to property"
      />
      <PropertyForm
        action={updateProperty.bind(null, property.id)}
        initial={{
          name: property.name,
          address: property.address,
          city: property.city,
          state: property.state,
        }}
        submitLabel="Save changes"
        cancelHref={`/dashboard/properties/${property.id}`}
      />
    </>
  );
}

export default function EditPropertyPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<p className="text-sm text-[var(--k-ink)]/60">Loading…</p>}>
      <EditProperty params={params} />
    </Suspense>
  );
}