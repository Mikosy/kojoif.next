"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { formatNaira, nairaToKobo } from "@/lib/money";
import { notifyLandlordTeam } from "@/lib/notify";
import { headProof, signProofUpload } from "@/lib/private-storage";
import { requireUser } from "@/lib/session";
import { IMAGE_TYPES, MAX_IMAGE_BYTES, storageReady } from "@/lib/storage";

const MAX_PENDING = 3;
const ZERO = BigInt(0);

export type ProofTicket = { key: string; type: string; url: string; fields: Record<string, string> };

// Loads the charge only if it belongs to this signed-in tenant, with its remaining balance.
async function load(chargeId: string) {
  const user = await requireUser();
  const charge = await db.charge.findFirst({
    where: { id: chargeId, lease: { tenant: { userId: user.id } } },
    include: { lease: { select: { tenantId: true, tenant: { select: { fullName: true } } } } },
  });
  if (!charge) return { error: "Charge not found." } as const;
  if (charge.status !== "DUE" && charge.status !== "PARTIAL") {
    return { error: "This charge is not open for payment." } as const;
  }
  const { _sum } = await db.payment.aggregate({
    where: { chargeId, status: "CONFIRMED" },
    _sum: { amountKobo: true },
  });
  return { charge, balance: charge.amountKobo - (_sum.amountKobo ?? ZERO) } as const;
}

function checkAmount(text: string, balance: bigint) {
  const amountKobo = nairaToKobo(text);
  if (amountKobo === null || amountKobo <= ZERO) return { error: "Enter the amount you sent, e.g. 350000." } as const;
  if (amountKobo > balance) return { error: "That is more than the balance still owed." } as const;
  return { amountKobo } as const;
}

/** Step 1: validate everything we can before any upload, then hand out a short-lived upload ticket. */
export async function requestProofUpload(
  chargeId: string,
  input: { type: string; size: number; amount: string },
): Promise<{ error?: string; ticket?: ProofTicket }> {
  if (!storageReady()) return { error: "File storage is not set up yet." };
  const loaded = await load(chargeId);
  if ("error" in loaded) return { error: loaded.error };

  const amount = checkAmount(input.amount, loaded.balance);
  if ("error" in amount) return { error: amount.error };
  if (!IMAGE_TYPES[input.type]) return { error: "Please upload a JPEG, PNG or WebP image of your receipt." };
  if (input.size > MAX_IMAGE_BYTES) return { error: "The image is too large." };

  const waiting = await db.payment.count({ where: { chargeId, status: "PENDING" } });
  if (waiting >= MAX_PENDING) return { error: `You already have ${MAX_PENDING} payments waiting for review.` };

  const key = `landlords/${loaded.charge.landlordId}/proofs/${chargeId}/${crypto.randomUUID()}.${IMAGE_TYPES[input.type]}`;
  return { ticket: { key, type: input.type, ...(await signProofUpload(key)) } };
}

/** Step 2: after the upload, confirm the file arrived, record a PENDING payment and tell the landlord. */
export async function submitProof(
  chargeId: string,
  input: { key: string; amount: string; reference: string },
): Promise<{ error?: string }> {
  const loaded = await load(chargeId);
  if ("error" in loaded) return { error: loaded.error };

  const prefix = `landlords/${loaded.charge.landlordId}/proofs/${chargeId}/`;
  if (!input.key.startsWith(prefix) || input.key.includes("..")) return { error: "Invalid upload." };

  const amount = checkAmount(input.amount, loaded.balance);
  if ("error" in amount) return { error: amount.error };
  if (!(await headProof(input.key))) return { error: "The receipt did not upload. Please try again." };

  await db.payment.create({
    data: {
      landlordId: loaded.charge.landlordId,
      tenantId: loaded.charge.lease.tenantId,
      chargeId,
      amountKobo: amount.amountKobo,
      method: "TRANSFER_PROOF",
      status: "PENDING",
      reference: input.reference.trim().slice(0, 100) || null,
      proofUrl: input.key,
    },
  });

  revalidatePath("/portal");
  revalidatePath(`/portal/charges/${chargeId}`);
  revalidatePath("/dashboard/rent");
  revalidatePath(`/dashboard/rent/${chargeId}`);
  revalidatePath("/dashboard", "layout");

  await notifyLandlordTeam(loaded.charge.landlordId, {
    kind: "payment.proof",
    title: "New payment proof to review",
    body: `${loaded.charge.lease.tenant.fullName} sent a receipt for ${formatNaira(amount.amountKobo)}.`,
    href: `/dashboard/rent/${chargeId}`,
  });
  return {};
}