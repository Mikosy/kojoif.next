import Link from "next/link";
import { Bell } from "lucide-react";
import { db } from "@/lib/db";
import { getSession } from "@/lib/session";

export async function NotificationBell({ href }: { href: string }) {
  const session = await getSession();
  if (!session) return null;

  const audience = href.startsWith("/dashboard") ? "landlord" : "tenant";
  const unread = await db.notification.count({ where: { userId: session.user.id, audience, readAt: null } });

  return (
    <Link
      href={href}
      aria-label={unread > 0 ? `${unread} unread notifications` : "Notifications"}
      className="fixed bottom-[max(1.25rem,env(safe-area-inset-bottom))] right-5 z-30 grid h-12 w-12 place-items-center rounded-full bg-[var(--k-primary)] text-[var(--k-on-primary)] shadow-lg transition hover:scale-105"
    >
      <Bell size={20} />
      {unread > 0 && (
        <span className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-[var(--k-warm)] px-1 text-[11px] font-bold text-[#0e2f33]">
          {unread > 99 ? "99+" : unread}
        </span>
      )}
    </Link>
  );
}