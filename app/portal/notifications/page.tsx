import { Suspense } from "react";
import { CheckCheck } from "lucide-react";
import { glass } from "@/app/components/portal/glass";
import { EnablePush } from "@/app/components/notifications/notification-client";
import { NotificationList } from "@/app/components/notifications/notification-list";
import { markAllRead } from "@/app/notifications/actions";
import { buildMetadata } from "@/lib/seo";

export const metadata = buildMetadata({
  title: "Notifications",
  description: "Your kojoif notifications.",
  path: "/portal/notifications",
  noIndex: true,
});

export default function PortalNotificationsPage() {
  return (
    <>
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-[var(--k-primary)]">What has happened</p>
          <h1 className="mt-1 text-4xl font-bold tracking-tight sm:text-5xl">Notifications</h1>
        </div>
        <form action={markAllRead.bind(null, "tenant")}>
          <button
            type="submit"
            className="inline-flex items-center gap-2 rounded-full bg-white/60 px-4 py-2.5 text-sm font-semibold transition hover:bg-white/90"
          >
            <CheckCheck size={15} />
            Mark all as read
          </button>
        </form>
      </header>
      <div className="mt-6">
        <EnablePush publicKey={process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? ""} audience="tenant" cardClass={glass} />
        <Suspense fallback={<p className="text-sm text-[var(--k-ink)]/60">Loading…</p>}>
          <NotificationList audience="tenant" basePath="/portal/notifications" cardClass={glass} />
        </Suspense>
      </div>
    </>
  );
}