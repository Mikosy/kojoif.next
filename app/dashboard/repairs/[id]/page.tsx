import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { Mail, Phone } from "lucide-react";
import { RepairUpdateForm } from "@/app/components/repairs/repair-update-form";
import { ConfirmDeleteButton } from "@/app/components/ui/confirm-delete-button";
import { PageHeader } from "@/app/components/ui/page-header";
import { StatusBadge } from "@/app/components/ui/status-badge";
import { deleteRepair, updateRepair } from "@/app/dashboard/repairs/actions";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/dates";
import { CAUSE_LABEL } from "@/lib/repairs";
import { requireWorkspace } from "@/lib/session";
import { buildMetadata } from "@/lib/seo";

export const metadata = buildMetadata({
  title: "Repair request",
  description: "A repair request in kojoif.",
  path: "/dashboard/repairs",
  noIndex: true,
});

const card = "rounded-3xl border border-[var(--k-ink)]/10 bg-[var(--k-card)] p-6 shadow-sm";
const heading = "text-sm font-semibold uppercase tracking-wider text-[var(--k-ink)]/45";

async function RepairDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { landlord } = await requireWorkspace();

  const repair = await db.repairRequest.findFirst({
    where: { id, landlordId: landlord.id },
    include: {
      tenant: true,
      unit: { include: { property: true } },
      photos: { orderBy: { createdAt: "asc" }, select: { id: true } },
    },
  });
  if (!repair) notFound();

  const unitHref = `/dashboard/properties/${repair.unit.propertyId}/units/${repair.unitId}`;

  return (
    <>
      <PageHeader
        title={repair.title}
        description={`${repair.unit.label} · ${repair.unit.property.name}`}
        backHref="/dashboard/repairs"
        backLabel="All repairs"
        actions={
          repair.status === "CLOSED" ? (
            <ConfirmDeleteButton
              action={deleteRepair.bind(null, repair.id)}
              message="Delete this request and its photos? This cannot be undone."
            />
          ) : undefined
        }
      />

      <div className="space-y-5">
        <section className={card}>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <h2 className={heading}>Request</h2>
            <StatusBadge status={repair.status} />
          </div>
          <p className="mt-4 whitespace-pre-wrap text-sm">{repair.details}</p>
          <dl className="mt-5 grid gap-4 sm:grid-cols-3">
            <div>
              <dt className="text-xs text-[var(--k-ink)]/55">Reported</dt>
              <dd className="mt-1 text-sm font-medium">{formatDate(repair.createdAt)}</dd>
            </div>
            <div>
              <dt className="text-xs text-[var(--k-ink)]/55">Last updated</dt>
              <dd className="mt-1 text-sm font-medium">{formatDate(repair.updatedAt)}</dd>
            </div>
            <div>
              <dt className="text-xs text-[var(--k-ink)]/55">Tenant says</dt>
              <dd className="mt-1 text-sm font-medium">{CAUSE_LABEL[repair.cause]}</dd>
            </div>
          </dl>
        </section>

        <section className={card}>
          <h2 className={heading}>Photos ({repair.photos.length})</h2>
          {repair.photos.length === 0 ? (
            <p className="mt-4 text-sm text-[var(--k-ink)]/60">The tenant didn&rsquo;t add any photos.</p>
          ) : (
            <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
              {repair.photos.map((p) => (
                <li key={p.id} className="aspect-[4/3] overflow-hidden rounded-2xl bg-[var(--k-brand-soft)]">
                  <a href={`/api/repair-photos/${p.id}`} target="_blank" rel="noreferrer" aria-label="Open photo full size">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={`/api/repair-photos/${p.id}`} alt="" loading="lazy" className="h-full w-full object-cover" />
                  </a>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className={card}>
          <h2 className={heading}>Tenant and home</h2>
          <dl className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <dt className="text-xs text-[var(--k-ink)]/55">Tenant</dt>
              <dd className="mt-1 text-sm font-medium">
                <Link href={`/dashboard/tenants/${repair.tenantId}`} className="underline underline-offset-4">
                  {repair.tenant.fullName}
                </Link>
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[var(--k-ink)]/55">Home</dt>
              <dd className="mt-1 text-sm font-medium">
                <Link href={unitHref} className="underline underline-offset-4">{repair.unit.label}</Link>
                <span className="text-[var(--k-ink)]/60"> · {repair.unit.property.address}, {repair.unit.property.city}</span>
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[var(--k-ink)]/55">Phone</dt>
              <dd className="mt-1 flex items-center gap-2 text-sm font-medium">
                <Phone size={14} />
                <a href={`tel:${repair.tenant.phone}`} className="underline underline-offset-4">{repair.tenant.phone}</a>
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[var(--k-ink)]/55">Email</dt>
              <dd className="mt-1 flex items-center gap-2 text-sm font-medium">
                <Mail size={14} />
                <a href={`mailto:${repair.tenant.email}`} className="underline underline-offset-4">{repair.tenant.email}</a>
              </dd>
            </div>
          </dl>
        </section>

        <section className={card}>
          <h2 className={heading}>Update</h2>
          <RepairUpdateForm
            action={updateRepair.bind(null, repair.id)}
            status={repair.status}
            note={repair.landlordNote ?? ""}
          />
        </section>
      </div>
    </>
  );
}

export default function RepairPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<p className="text-sm text-[var(--k-ink)]/60">Loading request…</p>}>
      <RepairDetail params={params} />
    </Suspense>
  );
}