"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { deletePrivate } from "@/lib/private-storage";
import { requireWorkspace } from "@/lib/session";

export type RepairUpdateState = { error?: string; success?: boolean };

const STATUSES = ["OPEN", "IN_PROGRESS", "RESOLVED", "CLOSED"] as const;

function refresh() {
  revalidatePath("/dashboard/repairs");
  revalidatePath("/dashboard/repairs/[id]", "page");
  revalidatePath("/dashboard");
  revalidatePath("/portal/repairs");
}

export async function updateRepair(
  id: string,
  _prev: RepairUpdateState,
  formData: FormData,
): Promise<RepairUpdateState> {
  const { landlord } = await requireWorkspace();

  const status = STATUSES.find((s) => s === formData.get("status"));
  const note = String(formData.get("note") ?? "").trim().slice(0, 1000);
  if (!status) return { error: "Choose a status." };

  // landlordId in the filter means another landlord's request can never match.
  const result = await db.repairRequest.updateMany({
    where: { id, landlordId: landlord.id },
    data: { status, landlordNote: note || null },
  });
  if (result.count === 0) return { error: "Request not found." };

  refresh();
  return { success: true };
}

/** Only a closed request can be deleted. Its photo records and files are deleted with it. */
export async function deleteRepair(
  id: string,
  _prev: { error?: string },
  _formData: FormData,
): Promise<{ error?: string }> {
  const { landlord } = await requireWorkspace();

  const repair = await db.repairRequest.findFirst({
    where: { id, landlordId: landlord.id },
    include: { photos: { select: { storageKey: true } } },
  });
  if (!repair) return { error: "Request not found." };
  if (repair.status !== "CLOSED") return { error: "Close the request first, then it can be deleted." };

  await db.repairRequest.delete({ where: { id } }); // photo records go with it
  await Promise.all(repair.photos.map((p) => deletePrivate(p.storageKey)));

  refresh();
  redirect("/dashboard/repairs");
}