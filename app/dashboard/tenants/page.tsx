import Link from "next/link";
import { Suspense } from "react";
import { Mail, Phone, Plus, Users } from "lucide-react";
import { PageHeader } from "@/app/components/ui/page-header";
import { db } from "@/lib/db";
import { requireWorkspace } from "@/lib/session";
import { buildMetadata } from "@/lib/seo";

export const metadata = buildMetadata({
  title: "Tenants",
  description: "The people who rent from you in kojoif.",
  path: "/dashboard/tenants",
  noIndex: true,
});

const addButton = (
  <Link
    href="/dashboard/tenants/new"
    className="inline-flex items-center gap-2 rounded-full bg-[var(--k-primary)] px-5 py-2.5 text-sm font-semibold text-[var(--k-on-primary)] transition hover:bg-[var(--k-primary-hover)]"
  >
    <Plus size={16} />
    Add tenant
  </Link>
);

async function TenantList() {
  const { landlord } = await requireWorkspace();
  const tenants = await db.tenant.findMany({
    where: { landlordId: landlord.id },
    orderBy: { fullName: "asc" },
  });

  if (tenants.length === 0) {
    return (
      <div className="rounded-3xl border border-dashed border-[var(--k-ink)]/20 bg-[var(--k-card)] p-10 text-center">
        <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-[var(--k-brand-soft)] text-[var(--k-primary)]">
          <Users size={22} />
        </span>
        <h2 className="mt-4 text-lg font-semibold">No tenants yet</h2>
        <p className="mx-auto mt-1 max-w-sm text-sm text-[var(--k-ink)]/60">
          Add the people who rent from you. Leases and rent attach to them next.
        </p>
      </div>
    );
  }

  return (
    <ul className="divide-y divide-[var(--k-ink)]/10 rounded-3xl border border-[var(--k-ink)]/10 bg-[var(--k-card)] shadow-sm">
      {tenants.map((t) => (
        <li key={t.id}>
          <Link
            href={`/dashboard/tenants/${t.id}`}
            className="flex items-center gap-3 px-5 py-4 transition first:rounded-t-3xl last:rounded-b-3xl hover:bg-[var(--k-brand-soft)]"
          >
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[#9fcace] text-sm font-bold text-[#0e2f33]">
              {t.fullName.split(" ").map((p) => p[0]).slice(0, 2).join("").toUpperCase()}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate font-medium">{t.fullName}</span>
              <span className="mt-0.5 flex flex-wrap gap-x-4 gap-y-0.5 text-xs text-[var(--k-ink)]/55">
                <span className="flex items-center gap-1.5 truncate"><Mail size={12} />{t.email}</span>
                <span className="flex items-center gap-1.5"><Phone size={12} />{t.phone}</span>
              </span>
            </span>
            <span
              className={`hidden shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium sm:inline-block ${
                t.userId ? "bg-[var(--k-brand-soft)]" : "border border-[var(--k-ink)]/20 text-[var(--k-ink)]/60"
              }`}
            >
              {t.userId ? "Account linked" : "Not signed up"}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export default function TenantsPage() {
  return (
    <>
      <PageHeader title="Tenants" description="The people who rent from you." actions={addButton} />
      <Suspense fallback={<p className="text-sm text-[var(--k-ink)]/60">Loading tenants…</p>}>
        <TenantList />
      </Suspense>
    </>
  );
}