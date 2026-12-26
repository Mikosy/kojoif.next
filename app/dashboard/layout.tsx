import { Suspense } from "react";
import { cookies } from "next/headers";
import { AppShell, type Theme } from "@/app/components/shell/app-shell";
import { NotificationBell } from "@/app/components/notifications/notification-bell";
import { requireWorkspace } from "@/lib/session";

async function Shell({ children }: { children: React.ReactNode }) {
  const { user, landlord } = await requireWorkspace();
  const saved = (await cookies()).get("kojoif-theme")?.value;
  const theme: Theme = saved === "dark" ? "dark" : "light";

  return (
    <AppShell
      menu="landlord"
      userName={user.name}
      workspaceName={landlord.name}
      initialTheme={theme}
    >
      {children}
      <NotificationBell href="/dashboard/notifications" />
    </AppShell>
  );
}

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense
      fallback={<p className="p-8 text-sm text-[var(--k-ink)]/60">Loading your workspace…</p>}
    >
      <Shell>{children}</Shell>
    </Suspense>
  );
}