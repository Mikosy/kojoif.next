import Link from "next/link";
import { BellRing } from "lucide-react";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/session";

type Props = { audience: "landlord" | "tenant"; basePath: string; cardClass: string };

export async function NotificationList({ audience, basePath, cardClass }: Props) {
  const user = await requireUser();
  const items = await db.notification.findMany({
    where: { userId: user.id, audience },
    orderBy: { createdAt: "desc" },
    take: 50,
  });

  if (items.length === 0) {
    return (
      <div className={`${cardClass} grid place-items-center p-10 text-center`}>
        <span className="grid h-12 w-12 place-items-center rounded-full bg-[var(--k-brand-soft)] text-[var(--k-primary)]">
          <BellRing size={22} />
        </span>
        <h2 className="mt-4 text-lg font-semibold">You&rsquo;re all caught up</h2>
        <p className="mt-1 max-w-sm text-sm text-[var(--k-ink)]/60">
          Updates about rent, payments, repairs and documents will appear here.
        </p>
      </div>
    );
  }

  return (
    <ul className={`${cardClass} divide-y divide-[var(--k-ink)]/10 overflow-hidden`}>
      {items.map((n) => {
        const unread = !n.readAt;
        return (
          <li key={n.id}>
            <Link
              href={`${basePath}/${n.id}`}
              className="flex items-start gap-3 px-5 py-4 transition hover:bg-[var(--k-brand-soft)]"
            >
              <span
                className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${unread ? "bg-[var(--k-warm)]" : "bg-transparent"}`}
                aria-hidden="true"
              />
              <span className="min-w-0 flex-1">
                <span className={`block text-sm ${unread ? "font-semibold" : "font-medium"}`}>{n.title}</span>
                <span className="mt-0.5 line-clamp-2 block text-sm text-[var(--k-ink)]/70">{n.body}</span>
                <span className="mt-1 block text-xs text-[var(--k-ink)]/50">
                  {n.createdAt.toLocaleString("en-NG", { dateStyle: "medium", timeStyle: "short" })}
                </span>
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}