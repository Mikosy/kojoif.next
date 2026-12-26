import "server-only";
// import webpush from "web-push";
import * as webpush from "web-push";
import { db } from "@/lib/db";

export type Audience = "landlord" | "tenant";

export type NotificationInput = {
  kind: string;
  title: string;
  body: string;
  /** The page it is about. Shown as the "Open" button on the notification's page. */
  href?: string;
  /** For scheduled reminders: the same reminder is never created twice for the same person. */
  dedupeKey?: string;
};

let pushReady: boolean | null = null;
function pushConfigured() {
  if (pushReady !== null) return pushReady;
  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  const subject = process.env.VAPID_SUBJECT;
  if (publicKey && privateKey && subject) {
    webpush.setVapidDetails(subject, publicKey, privateKey);
    pushReady = true;
  } else {
    pushReady = false;
  }
  return pushReady;
}

/** Sends to every device the person has turned on. Dead devices are removed. Never throws. */
async function sendPush(userId: string, id: string, audience: Audience, n: NotificationInput) {
  try {
    if (!pushConfigured()) return;
    const devices = await db.pushSubscription.findMany({ where: { userId } });
    if (devices.length === 0) return;

    const url = audience === "landlord" ? `/dashboard/notifications/${id}` : `/portal/notifications/${id}`;
    const payload = JSON.stringify({ title: n.title, body: n.body, url, tag: id });

    await Promise.all(
      devices.map(async (device) => {
        try {
          await webpush.sendNotification(
            { endpoint: device.endpoint, keys: { p256dh: device.p256dh, auth: device.auth } },
            payload,
            { TTL: 60 * 60 * 24 },
          );
        } catch (error) {
          const status = (error as { statusCode?: number }).statusCode;
          if (status === 404 || status === 410) {
            await db.pushSubscription.delete({ where: { id: device.id } }).catch(() => {});
          } else {
            console.error("Push failed:", status ?? error);
          }
        }
      }),
    );
  } catch (error) {
    console.error("Push failed:", error);
  }
}

async function deliver(userIds: string[], audience: Audience, n: NotificationInput) {
  for (const userId of new Set(userIds)) {
    try {
      const created = await db.notification.create({
        data: {
          userId,
          audience,
          kind: n.kind,
          title: n.title.slice(0, 150),
          body: n.body.slice(0, 1000),
          href: n.href ?? null,
          dedupeKey: n.dedupeKey ? `${n.dedupeKey}:${userId}` : null,
        },
      });
      await sendPush(userId, created.id, audience, n);
    } catch (error) {
      // A repeated scheduled reminder hits the unique key: that is expected and silent.
      if ((error as { code?: string }).code !== "P2002") console.error("Could not create notification:", error);
    }
  }
}

// A notification must never break the action that caused it, so every entry point swallows errors.

export async function notifyUsers(userIds: string[], audience: Audience, n: NotificationInput) {
  try {
    await deliver(userIds, audience, n);
  } catch (error) {
    console.error("Could not create notification:", error);
  }
}

/** Everyone in a landlord's workspace. */
export async function notifyLandlordTeam(landlordId: string, n: NotificationInput) {
  try {
    const members = await db.membership.findMany({ where: { landlordId }, select: { userId: true } });
    await deliver(members.map((m) => m.userId), "landlord", n);
  } catch (error) {
    console.error("Could not notify the landlord team:", error);
  }
}

/** A tenant, once their login is linked to the tenant record. */
export async function notifyTenant(tenantId: string, n: NotificationInput) {
  try {
    const tenant = await db.tenant.findUnique({ where: { id: tenantId }, select: { userId: true } });
    if (tenant?.userId) await deliver([tenant.userId], "tenant", n);
  } catch (error) {
    console.error("Could not notify the tenant:", error);
  }
}