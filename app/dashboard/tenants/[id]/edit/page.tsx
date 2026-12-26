import { Suspense } from "react";
import { notFound } from "next/navigation";
import { PageHeader } from "@/app/components/ui/page-header";
import { TenantForm } from "@/app/components/tenants/tenant-form";
import { updateTenant } from "@/app/dashboard/tenants/actions";
import { db } from "@/lib/db";
import { requireWorkspace } from "@/lib/session";
import { buildMetadata } from "@/lib/seo";

export const metadata = buildMetadata({
  title: "Edit tenant",
  description: "Edit a tenant in kojoif.",
  path: "/dashboard/tenants",
  noIndex: true,
});

async function EditTenant({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { landlord } = await requireWorkspace();

  const tenant = await db.tenant.findFirst({ where: { id, landlordId: landlord.id } });
  if (!tenant) notFound();

  return (
    <>
      <PageHeader
        title="Edit tenant"
        description={tenant.fullName}
        backHref={`/dashboard/tenants/${tenant.id}`}
        backLabel="Back to tenant"
      />
      <TenantForm
        action={updateTenant.bind(null, tenant.id)}
        initial={{ fullName: tenant.fullName, email: tenant.email, phone: tenant.phone }}
        submitLabel="Save changes"
        cancelHref={`/dashboard/tenants/${tenant.id}`}
      />
    </>
  );
}

export default function EditTenantPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<p className="text-sm text-[var(--k-ink)]/60">Loading…</p>}>
      <EditTenant params={params} />
    </Suspense>
  );
}