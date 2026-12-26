import { db } from "@/lib/db";
import { proofResponse } from "@/lib/private-storage";
import { getSession } from "@/lib/session";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await getSession();
  if (!session) return new Response("Not found", { status: 404 });

  const photo = await db.repairPhoto.findUnique({
    where: { id },
    include: { repair: { include: { tenant: { select: { userId: true } } } } },
  });
  if (!photo) return new Response("Not found", { status: 404 });

  const isTenant = photo.repair.tenant.userId === session.user.id;
  const isLandlordTeam =
    !isTenant &&
    Boolean(
      await db.membership.findFirst({
        where: { userId: session.user.id, landlordId: photo.landlordId },
        select: { userId: true },
      }),
    );
  if (!isTenant && !isLandlordTeam) return new Response("Not found", { status: 404 });

  return proofResponse(photo.storageKey);
}