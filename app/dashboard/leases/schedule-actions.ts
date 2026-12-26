"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { buildSchedule } from "@/lib/rent";
import { requireWorkspace } from "@/lib/session";

/** Repair for active leases that were activated before rent charges existed. */
export async function createMissingCharges(
  leaseId: string,
  _prev: { error?: string },
  _formData: FormData,
): Promise<{ error?: string }> {
  const { landlord } = await requireWorkspace();

  const lease = await db.lease.findFirst({ where: { id: leaseId, landlordId: landlord.id } });
  if (!lease) return { error: "Lease not found." };
  if (lease.status !== "ACTIVE") return { error: "Only an active lease can have rent charges created." };

  const schedule = buildSchedule(lease.startDate, lease.endDate, lease.frequency, lease.rentKobo);

  const error = await db.$transaction(async (tx) => {
    const existing = await tx.charge.count({ where: { leaseId } });
    if (existing > 0) return "This lease already has rent charges.";
    await tx.charge.createMany({
      data: schedule.map((row) => ({ landlordId: landlord.id, leaseId, ...row })),
    });
    return null;
  });
  if (error) return { error };

  revalidatePath(`/dashboard/leases/${leaseId}`);
  revalidatePath("/dashboard/rent");
  revalidatePath("/dashboard");
  revalidatePath("/portal");
  return {};
}