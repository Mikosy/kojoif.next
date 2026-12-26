"use server";

import { db } from "@/lib/db";
import { notifyUsers, type Audience } from "@/lib/notify";
import { requireUser } from "@/lib/session";

type Result = { error?: string };

export async function savePushSubscription(
  sub: { endpoint: string; keys: { p256dh: string; auth: string } },
  userAgent: string,
): Promise<Result> {
  const user = await requireUser();
  if (!sub.endpoint.startsWith("https://") || !sub.keys.p256dh || !sub.keys.auth) {
    return { error: "Invalid subscription." };
  }

  // The same device may have been used by someone else before: it now belongs to this person.
  await db.pushSubscription.upsert({
    where: { endpoint: sub.endpoint },
    update: { userId: user.id, p256dh: sub.keys.p256dh, auth: sub.keys.auth, userAgent: userAgent.slice(0, 300) },
    create: {
      userId: user.id,
      endpoint: sub.endpoint,
      p256dh: sub.keys.p256dh,
      auth: sub.keys.auth,
      userAgent: userAgent.slice(0, 300),
    },
  });
  return {};
}

export async function removePushSubscription(endpoint: string): Promise<Result> {
  const user = await requireUser();
  await db.pushSubscription.deleteMany({ where: { endpoint, userId: user.id } });
  return {};
}

export async function sendTestNotification(audience: Audience): Promise<Result> {
  const user = await requireUser();
  await notifyUsers([user.id], audience, {
    kind: "test",
    title: "Test notification",
    body: "Push notifications are working on this device.",
    href: audience === "landlord" ? "/dashboard/notifications" : "/portal/notifications",
  });
  return {};
}