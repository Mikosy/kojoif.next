import { db } from "@/lib/db";
import { proofResponse } from "@/lib/private-storage";
import { getSession } from "@/lib/session";

export async function GET(_request: Request, { params }: { params: Promise<{ paymentId: string }> }) {
  const { paymentId } = await params;
  const session = await getSession();
  if (!session) return new Response("Not found", { status: 404 });

  const payment = await db.payment.findUnique({
    where: { id: paymentId },
    include: { tenant: { select: { userId: true } } },
  });
  if (!payment?.proofUrl) return new Response("Not found", { status: 404 });

  const isTenant = payment.tenant.userId === session.user.id;
  const isLandlordTeam =
    !isTenant &&
    Boolean(
      await db.membership.findFirst({
        where: { userId: session.user.id, landlordId: payment.landlordId },
        select: { userId: true },
      }),
    );
  if (!isTenant && !isLandlordTeam) return new Response("Not found", { status: 404 });

  return proofResponse(payment.proofUrl);
}