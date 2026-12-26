import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { PaymentReview } from "@/app/components/rent/payment-review";
import { RecordPaymentForm } from "@/app/components/rent/record-payment-form";
import { ConfirmDeleteButton } from "@/app/components/ui/confirm-delete-button";
import { PageHeader } from "@/app/components/ui/page-header";
import { StatusBadge } from "@/app/components/ui/status-badge"; 
import { recordPayment, voidCharge } from "@/app/dashboard/rent/actions";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/dates";
import { formatNaira, koboToNairaInput } from "@/lib/money";
import { isOverdue } from "@/lib/rent";
import { requireWorkspace } from "@/lib/session";
import { buildMetadata } from "@/lib/seo";

export const metadata = buildMetadata({
  title: "Charge",
  description: "Rent charge details in kojoif.",
  path: "/dashboard/rent",
  noIndex: true,
});

const METHOD_LABEL = { ONLINE: "Online", TRANSFER_PROOF: "Bank transfer", CASH: "Cash" } as const;

async function ChargeDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { landlord } = await requireWorkspace();

  const charge = await db.charge.findFirst({
    where: { id, landlordId: landlord.id },
    include: {
      lease: { include: { tenant: true, unit: { include: { property: true } } } },
      payments: { orderBy: { createdAt: "desc" } },
    },
  });
  if (!charge) notFound();

  const paid = charge.payments
    .filter((p) => p.status === "CONFIRMED")
    .reduce((sum, p) => sum + p.amountKobo, BigInt(0));
  const balance = charge.amountKobo - paid;
  const overdue = isOverdue(charge.status, charge.dueDate);
  const canPay = charge.status !== "VOID" && balance > BigInt(0);
  const waiting = charge.payments.filter((p) => p.status === "PENDING").length;

  return (
    <>
      <PageHeader
        title={charge.lease.tenant.fullName}
        description={`${charge.description} · ${charge.lease.unit.label}, ${charge.lease.unit.property.name}`}
        backHref="/dashboard/rent"
        backLabel="All rent"
        actions={
          charge.payments.length === 0 && charge.status !== "VOID" ? (
            <ConfirmDeleteButton
              action={voidCharge.bind(null, charge.id)}
              message="Void this charge? Use this only for a mistake."
              label="Void charge"
            />
          ) : undefined
        }
      />

      <div className="space-y-5">
        {waiting > 0 && (
          <p className="rounded-2xl border border-[var(--k-warm)]/50 bg-[var(--k-warm)]/15 px-4 py-3 text-sm font-medium">
            {waiting} {waiting === 1 ? "payment is" : "payments are"} waiting for your review below.
          </p>
        )}

        <section className="rounded-3xl border border-[var(--k-ink)]/10 bg-[var(--k-card)] p-6 shadow-sm">
          <dl className="grid gap-5 sm:grid-cols-4">
            <div>
              <dt className="text-xs text-[var(--k-ink)]/55">Amount</dt>
              <dd className="mt-1 text-xl font-bold">{formatNaira(charge.amountKobo)}</dd>
            </div>
            <div>
              <dt className="text-xs text-[var(--k-ink)]/55">Paid</dt>
              <dd className="mt-1 text-xl font-bold">{formatNaira(paid)}</dd>
            </div>
            <div>
              <dt className="text-xs text-[var(--k-ink)]/55">Balance</dt>
              <dd className="mt-1 text-xl font-bold">{formatNaira(balance)}</dd>
            </div>
            <div>
              <dt className="text-xs text-[var(--k-ink)]/55">Due {formatDate(charge.dueDate)}</dt>
              <dd className="mt-2"><StatusBadge status={overdue ? "OVERDUE" : charge.status} /></dd>
            </div>
          </dl>
          <p className="mt-4 text-xs text-[var(--k-ink)]/55">
            <Link href={`/dashboard/leases/${charge.leaseId}`} className="underline underline-offset-4">View lease</Link>
          </p>
        </section>

        <section className="rounded-3xl border border-[var(--k-ink)]/10 bg-[var(--k-card)] p-6 shadow-sm">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-[var(--k-ink)]/45">
            Payments ({charge.payments.length})
          </h2>
          {charge.payments.length === 0 ? (
            <p className="mt-4 text-sm text-[var(--k-ink)]/60">No payments yet.</p>
          ) : (
            <ul className="mt-3 divide-y divide-[var(--k-ink)]/10">
              {charge.payments.map((p) => (
                <li key={p.id} className="py-3.5 text-sm">
                  <div className="flex items-center justify-between gap-3">
                    <span className="min-w-0">
                      <span className="block text-base font-semibold">{formatNaira(p.amountKobo)}</span>
                      <span className="block text-xs text-[var(--k-ink)]/55">
                        {METHOD_LABEL[p.method]} · {p.createdAt.toLocaleDateString("en-NG", { dateStyle: "medium" })}
                        {p.reference ? ` · ${p.reference}` : ""}
                        {p.proofUrl && (
                          <>
                            {" · "}
                            <a href={`/api/proofs/${p.id}`} target="_blank" rel="noreferrer" className="underline underline-offset-4">
                              View receipt
                            </a>
                          </>
                        )}
                      </span>
                    </span>
                    <StatusBadge status={p.status} />
                  </div>
                  {p.status === "PENDING" && <PaymentReview paymentId={p.id} />}
                </li>
              ))}
            </ul>
          )}
        </section>

        {canPay && (
          <section className="rounded-3xl border border-[var(--k-ink)]/10 bg-[var(--k-card)] p-6 shadow-sm">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-[var(--k-ink)]/45">Record a payment</h2>
            <p className="mt-1 text-xs text-[var(--k-ink)]/55">For cash, or a transfer you already checked in your bank.</p>
            <RecordPaymentForm action={recordPayment.bind(null, charge.id)} balance={koboToNairaInput(balance)} />
          </section>
        )}
      </div>
    </>
  );
}

export default function ChargePage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<p className="text-sm text-[var(--k-ink)]/60">Loading charge…</p>}>
      <ChargeDetail params={params} />
    </Suspense>
  );
}