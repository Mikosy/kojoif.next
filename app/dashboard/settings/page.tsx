import { Suspense } from "react";
import { PaymentDetailsForm } from "@/app/components/settings/payment-details-form";
import { PageHeader } from "@/app/components/ui/page-header";
import { savePaymentDetails } from "@/app/dashboard/settings/actions";
import { requireWorkspace } from "@/lib/session";
import { buildMetadata } from "@/lib/seo";

export const metadata = buildMetadata({
  title: "Settings",
  description: "Your kojoif workspace settings.",
  path: "/dashboard/settings",
  noIndex: true,
});

async function SettingsContent() {
  const { landlord, role } = await requireWorkspace();

  return (
    <div className="space-y-5">
      <section className="rounded-3xl border border-[var(--k-ink)]/10 bg-[var(--k-card)] p-6 shadow-sm">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-[var(--k-ink)]/45">Workspace</h2>
        <p className="mt-3 text-lg font-semibold">{landlord.name}</p>
      </section>

      <section className="rounded-3xl border border-[var(--k-ink)]/10 bg-[var(--k-card)] p-6 shadow-sm">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-[var(--k-ink)]/45">Where tenants pay rent</h2>
        <p className="mt-2 max-w-xl text-sm text-[var(--k-ink)]/60">
          Tenants see this bank account on each unpaid rent charge, so they know where to send their transfer.
        </p>
        <PaymentDetailsForm
          action={savePaymentDetails}
          canEdit={role === "OWNER"}
          initial={{
            bankName: landlord.bankName ?? "",
            accountName: landlord.accountName ?? "",
            accountNumber: landlord.accountNumber ?? "",
          }}
        />
      </section>
    </div>
  );
}

export default function SettingsPage() {
  return (
    <>
      <PageHeader title="Settings" description="Your workspace and how you get paid." />
      <Suspense fallback={<p className="text-sm text-[var(--k-ink)]/60">Loading settings…</p>}>
        <SettingsContent />
      </Suspense>
    </>
  );
}