import { Suspense } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { glass } from "@/app/components/portal/glass";
import { NotificationDetail } from "@/app/components/notifications/notification-detail";
import { buildMetadata } from "@/lib/seo";

export const metadata = buildMetadata({
  title: "Notification",
  description: "A kojoif notification.",
  path: "/portal/notifications",
  noIndex: true,
});

async function Detail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <NotificationDetail id={id} audience="tenant" cardClass={glass} />;
}

export default function PortalNotificationPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <div className="space-y-4">
      <Link
        href="/portal/notifications"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--k-ink)]/65 transition hover:text-[var(--k-ink)]"
      >
        <ArrowLeft size={15} />
        All notifications
      </Link>
      <Suspense fallback={<p className="text-sm text-[var(--k-ink)]/60">Loading…</p>}>
        <Detail params={params} />
      </Suspense>
    </div>
  );
}