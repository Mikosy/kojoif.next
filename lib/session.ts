import "server-only";
import { cache } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";

export const getSession = cache(async () =>
  auth.api.getSession({ headers: await headers() }),
);

export async function requireUser() {
  const session = await getSession();
  if (!session) redirect("/sign-in");
  return session.user;
}

const getMembership = cache(async (userId: string) =>
  db.membership.findFirst({ where: { userId }, include: { landlord: true } }),
);

// For landlord pages: signed in AND has a workspace.
// Without one, /start decides: tenants go to the portal, new landlords to workspace setup.
export async function requireWorkspace() {
  const user = await requireUser();
  const membership = await getMembership(user.id);
  if (!membership) redirect("/start");
  return { user, landlord: membership.landlord, role: membership.role };
}

export async function findWorkspace(userId: string) {
  return getMembership(userId);
}