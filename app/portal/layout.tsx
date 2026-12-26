import { Suspense } from "react";
import { NotificationBell } from "@/app/components/notifications/notification-bell";
import { PortalShell } from "@/app/components/portal/portal-shell";
import { requireUser } from "@/lib/session";

async function Frame({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  return (
    <PortalShell userName={user.name}>
      {children}
      <NotificationBell href="/portal/notifications" />
    </PortalShell>
  );
}

export default function PortalLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense
      fallback={
        <div className="grid min-h-screen place-items-center bg-[#dcebe8] text-sm text-[var(--k-ink)]/60">Loading…</div>
      }
    >
      <Frame>{children}</Frame>
    </Suspense>
  );
}