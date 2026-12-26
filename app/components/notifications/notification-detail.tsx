import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { MarkRead } from "@/app/components/notifications/notification-client";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/session";

type Props = { id: string; audience: "landlord" | "tenant"; cardClass: string };

export async function NotificationDetail({ id, audience, cardClass }: Props) {
  const user = await requireUser();
  // Only the recipient, and only on the side it was meant for.
  const n = await db.notification.findFirst({ where: { id, userId: user.id, audience } });
  if (!n) notFound();

  return (
    <article className={`${cardClass} p-6 sm:p-8`}>
      {!n.readAt && <MarkRead id={n.id} />}
      <p className="text-xs text-[var(--k-ink)]/55">
        {n.createdAt.toLocaleString("en-NG", { dateStyle: "full", timeStyle: "short" })}
      </p>
      <h1 className="mt-2 text-2xl font-bold tracking-tight">{n.title}</h1>
      <p className="mt-4 whitespace-pre-wrap text-sm leading-relaxed text-[var(--k-ink)]/80">{n.body}</p>
      {n.href && n.href.startsWith("/") && (
        <Link
          href={n.href}
          className="mt-6 inline-flex items-center gap-2 rounded-full bg-[var(--k-primary)] px-5 py-2.5 text-sm font-semibold text-[var(--k-on-primary)] transition hover:bg-[var(--k-primary-hover)]"
        >
          Open
          <ArrowRight size={15} />
        </Link>
      )}
    </article>
  );
}