import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { Mail, Pencil, Phone } from "lucide-react";
import { ConfirmDeleteButton } from "@/app/components/ui/confirm-delete-button";
import { PageHeader } from "@/app/components/ui/page-header";
import { deleteTenant } from "@/app/dashboard/tenants/actions";
import { db } from "@/lib/db";
import { requireWorkspace } from "@/lib/session";
import { buildMetadata } from "@/lib/seo";

export const metadata = buildMetadata({
  title: "Tenant",
  description: "Tenant details in kojoif.",
  path: "/dashboard/tenants",
  noIndex: true,
});

async function TenantDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { landlord } = await requireWorkspace();

  const tenant = await db.tenant.findFirst({ where: { id, landlordId: landlord.id } });
  if (!tenant) notFound();

  return (
    <>
      <PageHeader
        title={tenant.fullName}
        backHref="/dashboard/tenants"
        backLabel="All tenants"
        actions={
          <>
            <Link
              href={`/dashboard/tenants/${tenant.id}/edit`}
              className="inline-flex items-center gap-2 rounded-full bg-[var(--k-primary)] px-5 py-2.5 text-sm font-semibold text-[var(--k-on-primary)] transition hover:bg-[var(--k-primary-hover)]"
            >
              <Pencil size={15} />
              Edit
            </Link>
            <ConfirmDeleteButton
              action={deleteTenant.bind(null, tenant.id)}
              message="Delete this tenant? This cannot be undone."
            />
          </>
        }
      />

      <div className="space-y-5">
        <section className="rounded-3xl border border-[var(--k-ink)]/10 bg-[var(--k-card)] p-6 shadow-sm">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-[var(--k-ink)]/45">Contact</h2>
          <dl className="mt-4 grid gap-5 sm:grid-cols-2">
            <div>
              <dt className="text-xs text-[var(--k-ink)]/55">Email</dt>
              <dd className="mt-1 flex items-center gap-2 text-sm font-medium">
                <Mail size={15} />
                <a href={`mailto:${tenant.email}`} className="underline underline-offset-4">{tenant.email}</a>
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[var(--k-ink)]/55">Phone</dt>
              <dd className="mt-1 flex items-center gap-2 text-sm font-medium">
                <Phone size={15} />
                <a href={`tel:${tenant.phone}`} className="underline underline-offset-4">{tenant.phone}</a>
              </dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-xs text-[var(--k-ink)]/55">kojoif account</dt>
              <dd className="mt-1 text-sm font-medium">
                {tenant.userId
                  ? "Linked. This tenant can see their own rent, repairs and agreements."
                  : "Not signed up yet. They are linked automatically when they sign in with the email above and it is verified."}
              </dd>
            </div>
          </dl>
        </section>

        <section className="rounded-3xl border border-[var(--k-ink)]/10 bg-[var(--k-card)] p-6 shadow-sm">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-[var(--k-ink)]/45">Leases and rent</h2>
          <p className="mt-4 text-sm text-[var(--k-ink)]/60">
            This tenant&rsquo;s leases, payments and repair requests will appear here.
          </p>
        </section>
      </div>
    </>
  );
}

export default function TenantPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<p className="text-sm text-[var(--k-ink)]/60">Loading tenant…</p>}>
      <TenantDetail params={params} />
    </Suspense>
  );
}