import { Suspense } from "react";
import { Wrench } from "lucide-react";
import { glass, glassTitle } from "@/app/components/portal/glass";
import { RepairForm } from "@/app/components/portal/repair-form";
import { RepairPhotos } from "@/app/components/portal/repair-photos";
import { StatusBadge } from "@/app/components/ui/status-badge";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/dates";
import { CAUSE_LABEL } from "@/lib/repairs";
import { requireUser } from "@/lib/session";
import { buildMetadata } from "@/lib/seo";
import { storageReady } from "@/lib/storage";

export const metadata = buildMetadata({
  title: "Repairs",
  description: "Report a fault and follow its progress.",
  path: "/portal/repairs",
  noIndex: true,
});

async function RepairsView() {
  const user = await requireUser();

  const [leases, repairs] = await Promise.all([
    db.lease.findMany({
      where: { status: "ACTIVE", tenant: { userId: user.id } },
      include: { unit: { include: { property: { select: { name: true } } } } },
    }),
    db.repairRequest.findMany({
      where: { tenant: { userId: user.id } },
      orderBy: { createdAt: "desc" },
      include: {
        unit: { include: { property: { select: { name: true } } } },
        photos: { orderBy: { createdAt: "asc" }, select: { id: true } },
      },
    }),
  ]);
  const units = leases.map((l) => ({ id: l.unitId, label: `${l.unit.label} · ${l.unit.property.name}` }));
  const photosOn = storageReady();

  return (
    <>
      <header>
        <p className="text-sm font-medium text-[var(--k-primary)]">Something broken?</p>
        <h1 className="mt-1 text-4xl font-bold tracking-tight sm:text-5xl">Repairs</h1>
      </header>

      <div className="mt-6 grid gap-4 lg:grid-cols-5 lg:gap-5">
        <section className={`${glass} p-5 sm:p-6 lg:col-span-2`}>
          <h2 className={glassTitle}>Report a fault</h2>
          {units.length === 0 ? (
            <p className="mt-4 text-sm text-[var(--k-ink)]/65">You can report a fault once your lease is active.</p>
          ) : (
            <>
              <RepairForm units={units} />
              <p className="mt-3 text-xs text-[var(--k-ink)]/55">
                After you send it, you can add up to 3 photos to the request.
              </p>
            </>
          )}
        </section>

        <section className="space-y-4 lg:col-span-3">
          <h2 className={glassTitle}>Your requests ({repairs.length})</h2>
          {repairs.length === 0 ? (
            <div className={`${glass} grid place-items-center p-8 text-center`}>
              <span className="grid h-12 w-12 place-items-center rounded-full bg-[var(--k-brand-soft)] text-[var(--k-primary)]">
                <Wrench size={22} />
              </span>
              <p className="mt-3 text-sm text-[var(--k-ink)]/60">Nothing reported yet.</p>
            </div>
          ) : (
            repairs.map((r) => (
              <article key={r.id} className={`${glass} p-5 sm:p-6`}>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="font-semibold">{r.title}</h3>
                    <p className="text-xs text-[var(--k-ink)]/55">
                      {r.unit.label} · {r.unit.property.name} · {formatDate(r.createdAt)}
                    </p>
                  </div>
                  <StatusBadge status={r.status} />
                </div>
                <p className="mt-3 whitespace-pre-wrap text-sm text-[var(--k-ink)]/75">{r.details}</p>
                <p className="mt-2 text-xs text-[var(--k-ink)]/55">You said: {CAUSE_LABEL[r.cause]}</p>
                {photosOn && <RepairPhotos repairId={r.id} photos={r.photos} canAdd={r.status !== "CLOSED"} />}
                {r.landlordNote && (
                  <div className="mt-4 rounded-2xl bg-white/60 p-4 text-sm">
                    <p className="text-xs font-semibold uppercase tracking-wider text-[var(--k-ink)]/50">
                      Note from your landlord
                    </p>
                    <p className="mt-1 whitespace-pre-wrap">{r.landlordNote}</p>
                  </div>
                )}
              </article>
            ))
          )}
        </section>
      </div>
    </>
  );
}

export default function PortalRepairsPage() {
  return (
    <Suspense fallback={<p className="text-sm text-[var(--k-ink)]/60">Loading…</p>}>
      <RepairsView />
    </Suspense>
  );
}