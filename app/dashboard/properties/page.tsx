import Link from "next/link";
import { Suspense } from "react";
import { Building2, MapPin, Plus } from "lucide-react";
import { PageHeader } from "@/app/components/ui/page-header";
import { db } from "@/lib/db";
import { requireWorkspace } from "@/lib/session";
import { buildMetadata } from "@/lib/seo";
import { signView, storageReady } from "@/lib/storage";

export const metadata = buildMetadata({
  title: "Properties",
  description: "Your houses and buildings in kojoif.",
  path: "/dashboard/properties",
  noIndex: true,
});

const addButton = (
  <Link
    href="/dashboard/properties/new"
    className="inline-flex items-center gap-2 rounded-full bg-[var(--k-primary)] px-5 py-2.5 text-sm font-semibold text-[var(--k-on-primary)] transition hover:bg-[var(--k-primary-hover)]"
  >
    <Plus size={16} />
    Add property
  </Link>
);

async function PropertyList() {
  const { landlord } = await requireWorkspace();
  const properties = await db.property.findMany({
    where: { landlordId: landlord.id },
    orderBy: { createdAt: "desc" },
    include: {
      _count: { select: { units: true } },
      images: { where: { isCover: true, unitId: null }, take: 1 },
    },
  });

  const ready = storageReady();
  const covers = new Map<string, string>();
  if (ready) {
    await Promise.all(
      properties.map(async (p) => {
        const cover = p.images[0];
        if (cover) covers.set(p.id, await signView(cover.storageKey));
      }),
    );
  }

  if (properties.length === 0) {
    return (
      <div className="rounded-3xl border border-dashed border-[var(--k-ink)]/20 bg-[var(--k-card)] p-10 text-center">
        <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-[var(--k-brand-soft)] text-[var(--k-primary)]">
          <Building2 size={22} />
        </span>
        <h2 className="mt-4 text-lg font-semibold">No properties yet</h2>
        <p className="mx-auto mt-1 max-w-sm text-sm text-[var(--k-ink)]/60">
          Add your first house or building. You can add its photos and units after that.
        </p>
      </div>
    );
  }

  return (
    <ul className="grid gap-3 sm:grid-cols-2 sm:gap-5 xl:grid-cols-3">
      {properties.map((p) => {
        const cover = covers.get(p.id);
        return (
          <li key={p.id}>
            <Link
              href={`/dashboard/properties/${p.id}`}
              className="block h-full overflow-hidden rounded-3xl border border-[var(--k-ink)]/10 bg-[var(--k-card)] shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
            >
              <div className="grid h-40 place-items-center bg-[var(--k-brand-soft)] text-[var(--k-primary)]">
                {cover ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={cover} alt="" loading="lazy" className="h-full w-full object-cover" />
                ) : (
                  <Building2 size={30} />
                )}
              </div>
              <div className="p-5">
                <h2 className="truncate text-lg font-semibold">{p.name}</h2>
                <p className="mt-1 flex items-center gap-1.5 text-sm text-[var(--k-ink)]/60">
                  <MapPin size={14} className="shrink-0" />
                  <span className="truncate">
                    {p.city}, {p.state}
                  </span>
                </p>
                <p className="mt-3 text-xs font-medium text-[var(--k-ink)]/55">
                  {p._count.units} {p._count.units === 1 ? "unit" : "units"}
                </p>
              </div>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

export default function PropertiesPage() {
  return (
    <>
      <PageHeader title="Properties" description="Your houses and buildings." actions={addButton} />
      <Suspense fallback={<p className="text-sm text-[var(--k-ink)]/60">Loading properties…</p>}>
        <PropertyList />
      </Suspense>
    </>
  );
}