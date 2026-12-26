"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/session";

function refresh() {
  // The bell lives in the layouts, so refresh the layouts too.
  revalidatePath("/dashboard", "layout");
  revalidatePath("/portal", "layout");
}

export async function markAllRead(audience: "landlord" | "tenant"): Promise<void> {
  const user = await requireUser();
  await db.notification.updateMany({
    where: { userId: user.id, audience, readAt: null },
    data: { readAt: new Date() },
  });
  refresh();
}

/** Marks one notification read, only if it is the signed-in person's own. */
export async function markRead(id: string): Promise<void> {
  const user = await requireUser();
  await db.notification.updateMany({ where: { id, userId: user.id, readAt: null }, data: { readAt: new Date() } });
  refresh();
}