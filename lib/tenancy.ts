import "server-only";
import { db } from "@/lib/db";

/**
 * Connects a signed-in user to tenant records that carry their email.
 * Only runs for VERIFIED emails, so nobody can claim a tenancy by typing
 * someone else's address at sign-up.
 */
export async function linkTenancies(user: { id: string; email: string; emailVerified: boolean }) {
  if (!user.emailVerified) return;
  await db.tenant.updateMany({
    where: { userId: null, email: user.email.trim().toLowerCase() },
    data: { userId: user.id },
  });
}