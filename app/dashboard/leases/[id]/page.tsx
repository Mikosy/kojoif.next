import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { Hourglass, Pencil } from "lucide-react";
import { CreateScheduleButton } from "@/app/components/leases/create-schedule-button";
import { LeaseActions } from "@/app/components/leases/lease-actions";
import { ConfirmDeleteButton } from "@/app/components/ui/confirm-delete-button";
import { PageHeader } from "@/app/components/ui/page-header";
import { StatusBadge } from "@/app/components/ui/status-badge";
import {
  activateAnyway,
  cancelRequest,
  deleteLease,
  endLease,
  requestPayment,
} from "@/app/dashboard/leases/actions";
import { createMissingCharges } from "@/app/dashboard/leases/schedule-actions";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/dates";
import { FREQUENCY_LABEL, formatNaira } from "@/lib/money";
import { requireWorkspace } from "@/lib/session";
import { buildMetadata } from "@/lib/seo";

export const metadata = buildMetadata({
  title: "Lease",
  description: "Lease details in kojoif.",
  path: "/dashboard/leases",
  noIndex: true,
});

async function LeaseDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { landlord } = await requireWorkspace();

  const lease = await db.lease.findFirst({
    where: { id, landlordId: landlord.id },
    include: {
      tenant: true,
      unit: { include: { property: true } },
      _count: { select: { charges: true } },
      charges: { where: { status: { not: "VOID" } }, orderBy: { dueDate: "asc" }, take: 1 },
    },
  });
  if (!lease) notFound();

  const isDraft = lease.status === "DRAFT";
  const isAwaiting = lease.status === "AWAITING_PAYMENT";
  const isActive = lease.status === "ACTIVE";
  const chargeCount = lease._count.charges;
  const firstCharge = lease.charges[0];
  const unitHref = `/dashboard/properties/${lease.unit.propertyId}/units/${lease.unitId}`;

  return (
    <>
      <PageHeader
        title={lease.tenant.fullName}
        description={`${lease.unit.label} · ${lease.unit.property.name}`}
        backHref="/dashboard/leases"
        backLabel="All leases"
        actions={
          <>
            {isDraft && (
              <>
                <LeaseActions
                  items={[
                    {
                      action: requestPayment.bind(null, lease.id),
                      label: "Request payment",
                      tone: "primary",
                      message:
                        "Request the first payment? The unit will be reserved for this tenant and the rent charges will be created. The lease starts when you confirm the first payment.",
                    },
                  ]}
                />
                <Link
                  href={`/dashboard/leases/${lease.id}/edit`}
                  className="inline-flex items-center gap-2 rounded-full border border-[var(--k-ink)]/20 px-5 py-2.5 text-sm font-semibold transition hover:bg-[var(--k-brand-soft)]"
                >
                  <Pencil size={15} />
                  Edit
                </Link>
                <ConfirmDeleteButton
                  action={deleteLease.bind(null, lease.id)}
                  message="Delete this draft lease? This cannot be undone."
                  label="Delete draft"
                />
              </>
            )}
            {isAwaiting && (
              <LeaseActions
                items={[
                  {
                    action: activateAnyway.bind(null, lease.id),
                    label: "Activate anyway",
                    tone: "primary",
                    message:
                      "Start this lease without waiting for the first payment? The unit becomes occupied. Use this for cash deals or an agreed payment plan.",
                  },
                  {
                    action: cancelRequest.bind(null, lease.id),
                    label: "Cancel request",
                    tone: "warning",
                    message: "Cancel this request? The charges are voided and the unit becomes vacant again.",
                  },
                ]}
              />
            )}
            {isActive && chargeCount === 0 && (
              <CreateScheduleButton action={createMissingCharges.bind(null, lease.id)} />
            )}
            {isActive && (
              <LeaseActions
                items={[
                  {
                    action: endLease.bind(null, lease.id),
                    label: "End lease",
                    tone: "warning",
                    message: "End this lease? The unit will become vacant again. This cannot be undone.",
                  },
                ]}
              />
            )}
          </>
        }
      />

      <div className="space-y-5">
        {isAwaiting && (
          <section className="flex items-start gap-3 rounded-3xl border border-[var(--k-warm)]/50 bg-[var(--k-warm)]/15 p-5 text-sm">
            <Hourglass size={18} className="mt-0.5 shrink-0" />
            <p>
              <span className="font-semibold">Waiting for the first payment</span>
              {firstCharge && <> of {formatNaira(firstCharge.amountKobo)}</>}. The unit is reserved for this tenant.
              When you confirm the payment, the lease starts by itself.
              {firstCharge && (
                <>
                  {" "}
                  <Link href={`/dashboard/rent/${firstCharge.id}`} className="font-semibold underline underline-offset-4">
                    Open the charge
                  </Link>
                </>
              )}
            </p>
          </section>
        )}

        <section className="rounded-3xl border border-[var(--k-ink)]/10 bg-[var(--k-card)] p-6 shadow-sm">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-[var(--k-ink)]/45">Details</h2>
          <dl className="mt-4 grid gap-5 sm:grid-cols-2">
            <div>
              <dt className="text-xs text-[var(--k-ink)]/55">Status</dt>
              <dd className="mt-2"><StatusBadge status={lease.status} /></dd>
            </div>
            <div>
              <dt className="text-xs text-[var(--k-ink)]/55">Rent</dt>
              <dd className="mt-1 text-2xl font-bold">
                {formatNaira(lease.rentKobo)}
                <span className="text-sm font-medium text-[var(--k-ink)]/55"> / {FREQUENCY_LABEL[lease.frequency]}</span>
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[var(--k-ink)]/55">Starts</dt>
              <dd className="mt-1 text-sm font-medium">{formatDate(lease.startDate)}</dd>
            </div>
            <div>
              <dt className="text-xs text-[var(--k-ink)]/55">Ends</dt>
              <dd className="mt-1 text-sm font-medium">{formatDate(lease.endDate)}</dd>
            </div>
            <div>
              <dt className="text-xs text-[var(--k-ink)]/55">Tenant</dt>
              <dd className="mt-1 text-sm font-medium">
                <Link href={`/dashboard/tenants/${lease.tenantId}`} className="underline underline-offset-4">
                  {lease.tenant.fullName}
                </Link>
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[var(--k-ink)]/55">Unit</dt>
              <dd className="mt-1 text-sm font-medium">
                <Link href={unitHref} className="underline underline-offset-4">
                  {lease.unit.label}
                </Link>
                <span className="text-[var(--k-ink)]/60"> · {lease.unit.property.name}</span>
              </dd>
            </div>
            {!isDraft && (
              <div className="sm:col-span-2">
                <dt className="text-xs text-[var(--k-ink)]/55">Rent charges</dt>
                <dd className="mt-1 text-sm font-medium">
                  {chargeCount === 0 ? (
                    "None yet"
                  ) : (
                    <Link href="/dashboard/rent" className="underline underline-offset-4">
                      {chargeCount} {chargeCount === 1 ? "charge" : "charges"} (see Rent)
                    </Link>
                  )}
                </dd>
              </div>
            )}
          </dl>
        </section>
      </div>
    </>
  );
}

export default function LeasePage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<p className="text-sm text-[var(--k-ink)]/60">Loading lease…</p>}>
      <LeaseDetail params={params} />
    </Suspense>
  );
}