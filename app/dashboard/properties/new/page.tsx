import { PageHeader } from "@/app/components/ui/page-header";
import { PropertyForm } from "@/app/components/properties/property-form";
import { createProperty } from "@/app/dashboard/properties/actions";
import { buildMetadata } from "@/lib/seo";

export const metadata = buildMetadata({
  title: "Add property",
  description: "Add a new house or building to kojoif.",
  path: "/dashboard/properties/new",
  noIndex: true,
});

export default function NewPropertyPage() {
  return (
    <>
      <PageHeader
        title="Add property"
        description="Rooms and units are added after the property is saved."
        backHref="/dashboard/properties"
        backLabel="All properties"
      />
      <PropertyForm
        action={createProperty}
        submitLabel="Save property"
        cancelHref="/dashboard/properties"
      />
    </>
  );
}