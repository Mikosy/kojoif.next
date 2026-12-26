import { db } from "@/lib/db";
import { proofResponse } from "@/lib/private-storage";
import { getSession } from "@/lib/session";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await getSession();
  if (!session) return new Response("Not found", { status: 404 });

  const doc = await db.document.findUnique({
    where: { id },
    include: { lease: { include: { tenant: { select: { userId: true } } } } },
  });
  if (!doc) return new Response("Not found", { status: 404 });

  const userId = session.user.id;
  const isTenant = doc.sharedWithTenant && doc.lease?.tenant.userId === userId;
  const isTeam =
    !isTenant &&
    Boolean(
      await db.membership.findFirst({ where: { userId, landlordId: doc.landlordId }, select: { userId: true } }),
    );
  if (!isTenant && !isTeam) return new Response("Not found", { status: 404 });

  return proofResponse(doc.url);
}