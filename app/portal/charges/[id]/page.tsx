import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { ArrowLeft, Landmark } from "lucide-react";
import { glass, glassTitle } from "@/app/components/portal/glass";
import { ProofForm } from "@/app/components/portal/proof-form";
import { CopyButton } from "@/app/components/ui/copy-button";
import { StatusBadge } from "@/app/components/ui/status-badge"; 
import { db } from "@/lib/db";
import { formatDate } from "@/lib/dates";
import { formatNaira, koboToNairaInput } from "@/lib/money";
import { isOverdue } from "@/lib/rent";
import { requireUser } from "@/lib/session";
import { buildMetadata } from "@/lib/seo";
import { storageReady } from "@/lib/storage";

export const metadata = buildMetadata({
  title: "Rent charge",
  description: "Your rent charge and payments in kojoif.",
  path: "/portal",
  noIndex: true,
});

const METHOD_LABEL = { ONLINE: "Online", TRANSFER_PROOF: "Bank transfer", CASH: "Cash" } as const;

async function ChargeView({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser();

  // The tenant filter is the access check: only charges on this person's own tenancy match.
  const charge = await db.charge.findFirst({
    where: { id, lease: { tenant: { userId: user.id } } },
    include: {
      lease: {
        include: {
          unit: { include: { property: true } },
          tenant: { include: { landlord: { select: { name: true, bankName: true, accountName: true, accountNumber: true } } } },
        },
      },
      payments: { orderBy: { createdAt: "desc" } },
    },
  });
  if (!charge) notFound();

  const landlord = charge.lease.tenant.landlord;
  const confirmed = charge.payments.filter((p) => p.status === "CONFIRMED");
  const paid = confirmed.reduce((sum, p) => sum + p.amountKobo, BigInt(0));
  const balance = charge.amountKobo - paid;
  const overdue = isOverdue(charge.status, charge.dueDate);
  const unpaid = charge.status === "DUE" || charge.status === "PARTIAL";
  const isPaid = charge.status === "PAID";
  const paidOn = confirmed[0]?.createdAt; // payments are newest first
  const percent = Math.min(100, Math.round((Number(paid) / Number(charge.amountKobo)) * 100));

  const title = unpaid ? `Due ${formatDate(charge.dueDate)}` : isPaid ? "Paid in full" : "Charge cancelled";
  const subtitle = isPaid
    ? `${paidOn ? `Paid on ${formatDate(paidOn)} · ` : ""}It was due ${formatDate(charge.dueDate)}`
    : null;

  return (
    <div className="space-y-4 lg:space-y-5">
      <Link
        href="/portal"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--k-ink)]/65 transition hover:text-[var(--k-ink)]"
      >
        <ArrowLeft size={15} />
        Dashboard
      </Link>

      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#1c6f73] to-[#0f4a4e] p-6 text-white shadow-[0_10px_40px_-12px_rgba(23,87,92,0.45)] sm:p-8">
        <div className="pointer-events-none absolute -right-14 -top-14 h-64 w-64 rounded-full bg-white/10 blur-3xl" />
        <div className="relative flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-sm text-white/70">
              {charge.lease.unit.label}, {charge.lease.unit.property.name} · {landlord.name}
            </p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight">{title}</h1>
            {subtitle && <p className="mt-1 text-sm text-white/70">{subtitle}</p>}
          </div>
          <StatusBadge status={overdue ? "OVERDUE" : charge.status} />
        </div>
        <p className="relative mt-6 text-sm text-white/70">{unpaid ? "Balance to pay" : "Amount"}</p>
        <p className="relative mt-1 text-4xl font-bold tracking-tight sm:text-5xl">
          {formatNaira(unpaid ? balance : charge.amountKobo)}
        </p>
        <div className="relative mt-6">
          <div className="h-2 overflow-hidden rounded-full bg-white/20">
            <div className="h-2 rounded-full bg-[#9fcace]" style={{ width: `${percent}%` }} />
          </div>
          <p className="mt-2 text-xs text-white/70">
            {formatNaira(paid)} paid of {formatNaira(charge.amountKobo)}
          </p>
        </div>
      </section>

      {unpaid && (
        <section className={`${glass} p-5 sm:p-6`}>
          <h2 className={`flex items-center gap-2 ${glassTitle}`}>
            <Landmark size={15} />
            How to pay
          </h2>
          {landlord.accountNumber ? (
            <>
              <p className="mt-3 text-sm text-[var(--k-ink)]/65">Send {formatNaira(balance)} by bank transfer to:</p>
              <div className="mt-4 rounded-2xl bg-white/60 p-4">
                <p className="text-xs text-[var(--k-ink)]/55">{landlord.bankName}</p>
                <div className="mt-1 flex flex-wrap items-center justify-between gap-3">
                  <p className="select-all text-2xl font-bold tracking-wider">{landlord.accountNumber}</p>
                  <CopyButton value={landlord.accountNumber} />
                </div>
                <p className="mt-1 text-sm font-medium">{landlord.accountName}</p>
              </div>
            </>
          ) : (
            <p className="mt-3 text-sm text-[var(--k-ink)]/65">
              Your landlord hasn&rsquo;t added bank details yet. Please ask them how to pay.
            </p>
          )}
          {storageReady() && <ProofForm chargeId={charge.id} balance={koboToNairaInput(balance)} />}
        </section>
      )}

      <section className={`${glass} p-5 sm:p-6`}>
        <h2 className={glassTitle}>Payments ({charge.payments.length})</h2>
        {charge.payments.length === 0 ? (
          <p className="mt-4 text-sm text-[var(--k-ink)]/60">No payments yet.</p>
        ) : (
          <ul className="mt-3 divide-y divide-white/70">
            {charge.payments.map((p) => (
              <li key={p.id} className="flex items-center justify-between gap-3 py-3.5 text-sm">
                <span className="min-w-0">
                  <span className="block text-base font-semibold">{formatNaira(p.amountKobo)}</span>
                  <span className="block text-xs text-[var(--k-ink)]/55">
                    {METHOD_LABEL[p.method]} · {p.createdAt.toLocaleDateString("en-NG", { dateStyle: "medium" })}
                    {p.proofUrl && (
                      <>
                        {" · "}
                        <a href={`/api/proofs/${p.id}`} target="_blank" rel="noreferrer" className="underline underline-offset-4">
                          View receipt
                        </a>
                      </>
                    )}
                  </span>
                  {p.status === "PENDING" && (
                    <span className="block text-xs text-[var(--k-ink)]/55">Waiting for your landlord to confirm.</span>
                  )}
                </span>
                <StatusBadge status={p.status} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

export default function PortalChargePage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<p className="text-sm text-[var(--k-ink)]/60">Loading…</p>}>
      <ChargeView params={params} />
    </Suspense>
  );
}