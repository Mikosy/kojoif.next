"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { formatNaira } from "@/lib/money";
import { notifyTenant } from "@/lib/notify";
import { recomputeCharge } from "@/lib/rent";
import { requireWorkspace } from "@/lib/session";

type Result = { error?: string };

function refresh() {
  revalidatePath("/dashboard");
  revalidatePath("/dashboard/rent");
  revalidatePath("/dashboard/rent/[id]", "page");
  revalidatePath("/portal");
  revalidatePath("/portal/charges/[id]", "page");
}

export async function confirmPayment(paymentId: string): Promise<Result> {
  const { landlord } = await requireWorkspace();

  // Remember the lease state first, so we can tell if this confirmation starts the lease.
  const before = await db.payment.findFirst({
    where: { id: paymentId, landlordId: landlord.id },
    include: { charge: { include: { lease: { select: { id: true, status: true } } } } },
  });

  const error = await db.$transaction(async (tx) => {
    const payment = await tx.payment.findFirst({
      where: { id: paymentId, landlordId: landlord.id },
      include: { charge: true },
    });
    if (!payment) return "Payment not found.";
    if (payment.status !== "PENDING") return "This payment was already reviewed.";
    if (payment.charge.status === "VOID") return "This charge was voided.";

    const { _sum } = await tx.payment.aggregate({
      where: { chargeId: payment.chargeId, status: "CONFIRMED" },
      _sum: { amountKobo: true },
    });
    const balance = payment.charge.amountKobo - (_sum.amountKobo ?? BigInt(0));
    if (payment.amountKobo > balance) {
      return "This is more than the balance still owed. Reject it, or ask the tenant to send the right amount.";
    }

    await tx.payment.update({ where: { id: paymentId }, data: { status: "CONFIRMED" } });
    await recomputeCharge(tx, payment.chargeId);
    return null;
  });

  if (error) return { error };
  refresh();

  if (before) {
    await notifyTenant(before.tenantId, {
      kind: "payment.confirmed",
      title: "Payment confirmed",
      body: `Your landlord confirmed your payment of ${formatNaira(before.amountKobo)}.`,
      href: `/portal/charges/${before.chargeId}`,
    });

    // Did this confirmation start the lease?
    if (before.charge.lease.status === "AWAITING_PAYMENT") {
      const after = await db.lease.findUnique({ where: { id: before.charge.lease.id }, select: { status: true } });
      if (after?.status === "ACTIVE") {
        await notifyTenant(before.tenantId, {
          kind: "lease.started",
          title: "Your tenancy has started",
          body: "Your first payment is confirmed and your lease is now active. Welcome home.",
          href: "/portal",
        });
      }
    }
  }
  return {};
}

export async function rejectPayment(paymentId: string): Promise<Result> {
  const { landlord } = await requireWorkspace();

  // Only a pending payment can be rejected, and only one of this landlord's.
  const payment = await db.payment.findFirst({
    where: { id: paymentId, landlordId: landlord.id, status: "PENDING" },
  });
  if (!payment) return { error: "This payment was already reviewed." };

  const result = await db.payment.updateMany({
    where: { id: paymentId, landlordId: landlord.id, status: "PENDING" },
    data: { status: "REJECTED" },
  });
  if (result.count === 0) return { error: "This payment was already reviewed." };

  refresh();
  await notifyTenant(payment.tenantId, {
    kind: "payment.rejected",
    title: "Payment not confirmed",
    body: `Your landlord could not confirm ${formatNaira(payment.amountKobo)}. Please check the amount and receipt, and send it again.`,
    href: `/portal/charges/${payment.chargeId}`,
  });
  return {};
}