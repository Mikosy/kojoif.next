import { PageHeader } from "@/app/components/ui/page-header";
import { TenantForm } from "@/app/components/tenants/tenant-form";
import { createTenant } from "@/app/dashboard/tenants/actions";
import { buildMetadata } from "@/lib/seo";

export const metadata = buildMetadata({
  title: "Add tenant",
  description: "Add a tenant to kojoif.",
  path: "/dashboard/tenants/new",
  noIndex: true,
});

export default function NewTenantPage() {
  return (
    <>
      <PageHeader
        title="Add tenant"
        description="Use the email they will sign in with."
        backHref="/dashboard/tenants"
        backLabel="All tenants"
      />
      <TenantForm action={createTenant} submitLabel="Save tenant" cancelHref="/dashboard/tenants" />
    </>
  );
}