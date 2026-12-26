"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { nairaToKobo } from "@/lib/money";
import { recomputeCharge } from "@/lib/rent";
import { requireWorkspace } from "@/lib/session";

export type PaymentState = { error?: string; success?: boolean };
type Result = { error?: string };

const METHODS = ["CASH", "TRANSFER_PROOF"] as const;

function refresh(chargeId: string) {
  revalidatePath("/dashboard/rent");
  revalidatePath(`/dashboard/rent/${chargeId}`);
  revalidatePath("/dashboard");
}

export async function recordPayment(
  chargeId: string,
  _prev: PaymentState,
  formData: FormData,
): Promise<PaymentState> {
  const { landlord } = await requireWorkspace();

  const amountKobo = nairaToKobo(String(formData.get("amount") ?? ""));
  const method = METHODS.find((m) => m === formData.get("method"));
  const reference = String(formData.get("reference") ?? "").trim().slice(0, 100) || null;
  if (amountKobo === null || amountKobo <= BigInt(0)) return { error: "Enter the amount as a number, e.g. 350000." };
  if (!method) return { error: "Choose how it was paid." };

  const error = await db.$transaction(async (tx) => {
    const charge = await tx.charge.findFirst({
      where: { id: chargeId, landlordId: landlord.id },
      include: { lease: { select: { tenantId: true } } },
    });
    if (!charge) return "Charge not found.";
    if (charge.status === "VOID") return "This charge was voided.";

    const { _sum } = await tx.payment.aggregate({
      where: { chargeId, status: "CONFIRMED" },
      _sum: { amountKobo: true },
    });
    const balance = charge.amountKobo - (_sum.amountKobo ?? BigInt(0));
    if (balance <= BigInt(0)) return "This charge is already fully paid.";
    if (amountKobo > balance) return "That is more than the balance still owed.";

    await tx.payment.create({
      data: {
        landlordId: landlord.id,
        tenantId: charge.lease.tenantId,
        chargeId,
        amountKobo,
        method,
        status: "CONFIRMED",
        reference,
      },
    });
    await recomputeCharge(tx, chargeId);
    return null;
  });

  if (error) return { error };
  refresh(chargeId);
  return { success: true };
}

/** Only a charge with no payments can be voided. */
export async function voidCharge(chargeId: string, _prev: Result, _formData: FormData): Promise<Result> {
  const { landlord } = await requireWorkspace();

  const charge = await db.charge.findFirst({
    where: { id: chargeId, landlordId: landlord.id },
    include: { _count: { select: { payments: true } } },
  });
  if (!charge) return { error: "Charge not found." };
  if (charge._count.payments > 0) return { error: "This charge has payments, so it can't be voided." };

  await db.charge.update({ where: { id: chargeId }, data: { status: "VOID" } });
  refresh(chargeId);
  return {};
}