"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireWorkspace } from "@/lib/session";

export type DetailsState = { error?: string; success?: boolean };

export async function savePaymentDetails(_prev: DetailsState, formData: FormData): Promise<DetailsState> {
  const { landlord, role } = await requireWorkspace();
  if (role !== "OWNER") return { error: "Only the workspace owner can change payment details." };

  const get = (key: string) => String(formData.get(key) ?? "").trim();
  const bankName = get("bankName");
  const accountName = get("accountName");
  const accountNumber = get("accountNumber").replace(/\s/g, "");

  // Leaving everything empty clears the details.
  const clearing = !bankName && !accountName && !accountNumber;
  if (!clearing) {
    if (bankName.length < 2 || bankName.length > 60) return { error: "Enter the bank name." };
    if (accountName.length < 2 || accountName.length > 100) return { error: "Enter the account name." };
    if (!/^\d{10}$/.test(accountNumber)) return { error: "The account number must be 10 digits." };
  }

  await db.landlord.update({
    where: { id: landlord.id },
    data: clearing
      ? { bankName: null, accountName: null, accountNumber: null }
      : { bankName, accountName, accountNumber },
  });

  revalidatePath("/dashboard/settings");
  revalidatePath("/portal");
  return { success: true };
}