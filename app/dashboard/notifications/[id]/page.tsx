import { Suspense } from "react";
import { NotificationDetail } from "@/app/components/notifications/notification-detail";
import { PageHeader } from "@/app/components/ui/page-header";
import { buildMetadata } from "@/lib/seo";

export const metadata = buildMetadata({
  title: "Notification",
  description: "A kojoif notification.",
  path: "/dashboard/notifications",
  noIndex: true,
});

export default function NotificationPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <>
      <PageHeader title="Notification" backHref="/dashboard/notifications" backLabel="All notifications" />
      <Suspense fallback={<p className="text-sm text-[var(--k-ink)]/60">Loading…</p>}>
        <Detail params={params} />
      </Suspense>
    </>
  );
}

async function Detail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <NotificationDetail
      id={id}
      audience="landlord"
      cardClass="rounded-3xl border border-[var(--k-ink)]/10 bg-[var(--k-card)] shadow-sm"
    />
  );
}