import { Suspense } from "react";
import { Building2, DoorOpen, ReceiptText, Wrench } from "lucide-react";
import { StatCard } from "@/app/components/ui/stat-card";
import { db } from "@/lib/db";
import { requireWorkspace } from "@/lib/session";
import { buildMetadata } from "@/lib/seo";

export const metadata = buildMetadata({
  title: "Overview",
  description: "Your kojoif landlord dashboard: properties, units, repairs and rent at a glance.",
  path: "/dashboard",
  noIndex: true,
});

async function Overview() {
  const { user, landlord } = await requireWorkspace();
  const landlordId = landlord.id;

  const [properties, units, vacant, openRepairs, awaitingPayment] = await Promise.all([
    db.property.count({ where: { landlordId } }),
    db.unit.count({ where: { landlordId } }),
    db.unit.count({ where: { landlordId, status: "VACANT" } }),
    db.repairRequest.count({ where: { landlordId, status: { in: ["OPEN", "IN_PROGRESS"] } } }),
    db.charge.count({ where: { landlordId, status: { in: ["DUE", "PARTIAL"] } } }),
  ]);

  return (
    <div className="space-y-5">
      <section className="relative overflow-hidden rounded-[2rem] bg-[var(--k-frame)] p-7 text-white sm:p-10">
        <div className="pointer-events-none absolute -right-16 -top-16 h-72 w-72 rounded-full bg-[var(--k-brand)]/25 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 right-24 h-64 w-64 rounded-full border-[28px] border-[var(--k-brand)]/15" />
        <p className="relative text-sm text-white/65">Portfolio overview · {landlord.name}</p>
        <h1 className="relative mt-3 text-4xl font-bold tracking-tight sm:text-5xl">
          Hello, {user.name.split(" ")[0]}
        </h1>
        <p className="relative mt-3 max-w-md text-sm text-white/70">
          {properties === 0
            ? "Add your first property to start tracking rooms, tenants and rent."
            : "Here is where your properties stand today."}
        </p>
      </section>

      <section className="grid grid-cols-2 gap-3 sm:gap-5 xl:grid-cols-4">
        <StatCard label="Properties" value={properties} icon={Building2} />
        <StatCard label="Units" value={units} hint={`${vacant} vacant`} icon={DoorOpen} />
        <StatCard label="Open repairs" value={openRepairs} icon={Wrench} />
        <StatCard label="Awaiting payment" value={awaitingPayment} hint="charges" icon={ReceiptText} />
      </section>
    </div>
  );
}

export default function DashboardPage() {
  return (
    <Suspense fallback={<p className="text-sm text-[var(--k-ink)]/60">Loading overview…</p>}>
      <Overview />
    </Suspense>
  );
}