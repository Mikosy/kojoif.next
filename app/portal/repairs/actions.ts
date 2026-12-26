"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/session";

export type RepairValues = { unitId: string; title: string; details: string; cause: string };
export type RepairState = { error?: string; success?: boolean; values?: RepairValues };

const CAUSES = ["NOT_TENANT", "TENANT", "UNSURE"] as const;
const MAX_OPEN = 10;

export async function createRepair(_prev: RepairState, formData: FormData): Promise<RepairState> {
  const user = await requireUser();

  const get = (key: string) => String(formData.get(key) ?? "").trim();
  const values: RepairValues = { unitId: get("unitId"), title: get("title"), details: get("details"), cause: get("cause") };

  if (values.title.length < 3 || values.title.length > 100) return { error: "Give the problem a short title (3 to 100 characters).", values };
  if (values.details.length < 10 || values.details.length > 2000) return { error: "Describe the problem (at least 10 characters).", values };
  const cause = CAUSES.find((c) => c === values.cause);
  if (!cause) return { error: "Tell us whether you caused it.", values };

  // The home must be one the signed-in tenant actually has an active lease on.
  const lease = await db.lease.findFirst({
    where: { unitId: values.unitId, status: "ACTIVE", tenant: { userId: user.id } },
  });
  if (!lease) return { error: "Choose the home this is about.", values };

  const open = await db.repairRequest.count({
    where: { tenantId: lease.tenantId, status: { in: ["OPEN", "IN_PROGRESS"] } },
  });
  if (open >= MAX_OPEN) return { error: `You already have ${MAX_OPEN} open requests. Please wait for some to be resolved.`, values };

  await db.repairRequest.create({
    data: {
      landlordId: lease.landlordId,
      unitId: lease.unitId,
      tenantId: lease.tenantId,
      title: values.title,
      details: values.details,
      cause,
    },
  });

  revalidatePath("/portal/repairs");
  revalidatePath("/dashboard/repairs");
  revalidatePath("/dashboard");
  return { success: true };
}