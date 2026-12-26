import { Suspense } from "react";
import { CheckCheck } from "lucide-react";
import { EnablePush } from "@/app/components/notifications/notification-client";
import { NotificationList } from "@/app/components/notifications/notification-list";
import { PageHeader } from "@/app/components/ui/page-header";
import { markAllRead } from "@/app/notifications/actions";
import { buildMetadata } from "@/lib/seo";

export const metadata = buildMetadata({
  title: "Notifications",
  description: "Your kojoif notifications.",
  path: "/dashboard/notifications",
  noIndex: true,
});

const card = "rounded-3xl border border-[var(--k-ink)]/10 bg-[var(--k-card)] shadow-sm";

const markAll = (
  <form action={markAllRead.bind(null, "landlord")}>
    <button
      type="submit"
      className="inline-flex items-center gap-2 rounded-full border border-[var(--k-ink)]/20 px-4 py-2.5 text-sm font-semibold transition hover:bg-[var(--k-brand-soft)]"
    >
      <CheckCheck size={15} />
      Mark all as read
    </button>
  </form>
);

export default function NotificationsPage() {
  return (
    <>
      <PageHeader title="Notifications" description="What has happened on your account." actions={markAll} />
      <EnablePush
        publicKey={process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? ""}
        audience="landlord"
        cardClass={card}
      />
      <Suspense fallback={<p className="text-sm text-[var(--k-ink)]/60">Loading…</p>}>
        <NotificationList audience="landlord" basePath="/dashboard/notifications" cardClass={card} />
      </Suspense>
    </>
  );
}