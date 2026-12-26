import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { Pencil } from "lucide-react";
import { PhotoGallery } from "@/app/components/photos/photo-gallery";
import { PhotoUploader } from "@/app/components/photos/photo-uploader";
import { ConfirmDeleteButton } from "@/app/components/ui/confirm-delete-button";
import { PageHeader } from "@/app/components/ui/page-header";
import { StatusBadge } from "@/app/components/ui/status-badge";
import { deleteUnit } from "@/app/dashboard/properties/[id]/units/actions";
import { db } from "@/lib/db";
import { FREQUENCY_LABEL, formatNaira } from "@/lib/money";
import { MAX_IMAGES_PER_UNIT } from "@/lib/photo-limits";
import { requireWorkspace } from "@/lib/session";
import { buildMetadata } from "@/lib/seo";
import { signView, storageReady } from "@/lib/storage";

export const metadata = buildMetadata({
  title: "Unit",
  description: "Unit details in kojoif.",
  path: "/dashboard/properties",
  noIndex: true,
});

type Params = Promise<{ id: string; unitId: string }>;

async function UnitDetail({ params }: { params: Params }) {
  const { id, unitId } = await params;
  const { landlord } = await requireWorkspace();

  const unit = await db.unit.findFirst({
    where: { id: unitId, propertyId: id, landlordId: landlord.id },
    include: {
      property: true,
      images: { orderBy: [{ isCover: "desc" }, { createdAt: "asc" }] },
    },
  });
  if (!unit) notFound();

  const base = `/dashboard/properties/${unit.propertyId}`;
  const scope = { propertyId: unit.propertyId, unitId: unit.id };
  const ready = storageReady();
  const photos = ready
    ? await Promise.all(
        unit.images.map(async (i) => ({ id: i.id, isCover: i.isCover, url: await signView(i.storageKey) })),
      )
    : [];

  return (
    <>
      <PageHeader
        title={unit.label}
        description={unit.property.name}
        backHref={base}
        backLabel="Back to property"
        actions={
          <>
            <Link
              href={`${base}/units/${unit.id}/edit`}
              className="inline-flex items-center gap-2 rounded-full bg-[var(--k-primary)] px-5 py-2.5 text-sm font-semibold text-[var(--k-on-primary)] transition hover:bg-[var(--k-primary-hover)]"
            >
              <Pencil size={15} />
              Edit
            </Link>
            <ConfirmDeleteButton
              action={deleteUnit.bind(null, unit.propertyId, unit.id)}
              message="Delete this unit? This cannot be undone."
            />
          </>
        }
      />

      <div className="space-y-5">
        <section className="rounded-3xl border border-[var(--k-ink)]/10 bg-[var(--k-card)] p-6 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-[var(--k-ink)]/45">
              Photos ({unit.images.length}/{MAX_IMAGES_PER_UNIT})
            </h2>
            {ready && <PhotoUploader scope={scope} slotsLeft={MAX_IMAGES_PER_UNIT - unit.images.length} />}
          </div>
          {ready ? (
            <PhotoGallery scope={scope} photos={photos} />
          ) : (
            <p className="mt-4 text-sm text-[var(--k-ink)]/60">
              Photo storage isn&rsquo;t set up yet. Add the Cloudinary keys to turn photos on.
            </p>
          )}
        </section>

        <section className="rounded-3xl border border-[var(--k-ink)]/10 bg-[var(--k-card)] p-6 shadow-sm">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-[var(--k-ink)]/45">Details</h2>
          <dl className="mt-4 grid gap-5 sm:grid-cols-2">
            <div>
              <dt className="text-xs text-[var(--k-ink)]/55">Rent</dt>
              <dd className="mt-1 text-2xl font-bold">
                {formatNaira(unit.rentKobo)}
                <span className="text-sm font-medium text-[var(--k-ink)]/55"> / {FREQUENCY_LABEL[unit.frequency]}</span>
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[var(--k-ink)]/55">Status</dt>
              <dd className="mt-2"><StatusBadge status={unit.status} /></dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-xs text-[var(--k-ink)]/55">Property</dt>
              <dd className="mt-1 text-sm font-medium">
                <Link href={base} className="underline underline-offset-4">{unit.property.name}</Link>
                <span className="text-[var(--k-ink)]/60"> · {unit.property.address}, {unit.property.city}</span>
              </dd>
            </div>
          </dl>
        </section>
      </div>
    </>
  );
}

export default function UnitPage({ params }: { params: Params }) {
  return (
    <Suspense fallback={<p className="text-sm text-[var(--k-ink)]/60">Loading unit…</p>}>
      <UnitDetail params={params} />
    </Suspense>
  );
}