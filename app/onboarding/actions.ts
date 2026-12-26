"use server";

import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { findWorkspace, requireUser } from "@/lib/session";

export type WorkspaceState = { error?: string };

function makeSlug(name: string) {
  const base =
    name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40) ||
    "landlord";
  return `${base}-${crypto.randomUUID().slice(0, 5)}`;
}

export async function createWorkspace(
  _prev: WorkspaceState,
  formData: FormData,
): Promise<WorkspaceState> {
  const user = await requireUser();

  // Already has one: never create a second by accident.
  if (await findWorkspace(user.id)) redirect("/dashboard");

  const name = String(formData.get("name") ?? "").trim();
  if (name.length < 2) return { error: "Enter a name of at least 2 characters." };
  if (name.length > 80) return { error: "That name is too long." };

  await db.landlord.create({
    data: {
      name,
      slug: makeSlug(name),
      members: { create: { userId: user.id, role: "OWNER" } },
    },
  });

  redirect("/dashboard");
}