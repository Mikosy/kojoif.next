import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { DoorOpen, MapPin, Pencil, Plus } from "lucide-react";
import { DeletePropertyButton } from "@/app/components/properties/delete-property-button";
import { PhotoGallery } from "@/app/components/photos/photo-gallery";
import { PhotoUploader } from "@/app/components/photos/photo-uploader"; 
import { PageHeader } from "@/app/components/ui/page-header";
import { StatusBadge } from "@/app/components/ui/status-badge";
import { deleteProperty } from "@/app/dashboard/properties/actions";
import { db } from "@/lib/db";
import { FREQUENCY_LABEL, formatNaira } from "@/lib/money";
import { MAX_IMAGES_PER_PROPERTY } from "@/lib/photo-limits";
import { requireWorkspace } from "@/lib/session";
import { buildMetadata } from "@/lib/seo";
import { signView, storageReady } from "@/lib/storage";

export const metadata = buildMetadata({
  title: "Property",
  description: "Property details in kojoif.",
  path: "/dashboard/properties",
  noIndex: true,
});

async function PropertyDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { landlord } = await requireWorkspace();

  const property = await db.property.findFirst({
    where: { id, landlordId: landlord.id },
    include: {
      units: {
        orderBy: { label: "asc" },
        include: { images: { where: { isCover: true }, take: 1 } },
      },
      images: { where: { unitId: null }, orderBy: [{ isCover: "desc" }, { createdAt: "asc" }] },
    },
  });
  if (!property) notFound();

  const base = `/dashboard/properties/${property.id}`;
  const scope = { propertyId: property.id };
  const ready = storageReady();

  const photos = ready
    ? await Promise.all(
        property.images.map(async (i) => ({ id: i.id, isCover: i.isCover, url: await signView(i.storageKey) })),
      )
    : [];

  // Thumbnail for each unit: its own cover, otherwise the property's cover.
  const propertyCover = photos.find((p) => p.isCover)?.url ?? photos[0]?.url;
  const thumbs = new Map<string, string>();
  if (ready) {
    await Promise.all(
      property.units.map(async (u) => {
        const cover = u.images[0];
        if (cover) thumbs.set(u.id, await signView(cover.storageKey, 160));
      }),
    );
  }

  return (
    <>
      <PageHeader
        title={property.name}
        description={`${property.city}, ${property.state}`}
        backHref="/dashboard/properties"
        backLabel="All properties"
        actions={
          <>
            <Link
              href={`${base}/edit`}
              className="inline-flex items-center gap-2 rounded-full bg-[var(--k-primary)] px-5 py-2.5 text-sm font-semibold text-[var(--k-on-primary)] transition hover:bg-[var(--k-primary-hover)]"
            >
              <Pencil size={15} />
              Edit
            </Link>
            <DeletePropertyButton action={deleteProperty.bind(null, property.id)} />
          </>
        }
      />

      <div className="space-y-5">
        <section className="rounded-3xl border border-[var(--k-ink)]/10 bg-[var(--k-card)] p-6 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-[var(--k-ink)]/45">
              Photos ({property.images.length}/{MAX_IMAGES_PER_PROPERTY})
            </h2>
            {ready && (
              <PhotoUploader scope={scope} slotsLeft={MAX_IMAGES_PER_PROPERTY - property.images.length} />
            )}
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
            <div className="sm:col-span-2">
              <dt className="text-xs text-[var(--k-ink)]/55">Address</dt>
              <dd className="mt-1 flex items-start gap-2 text-sm font-medium">
                <MapPin size={15} className="mt-0.5 shrink-0" />
                {property.address}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[var(--k-ink)]/55">City or town</dt>
              <dd className="mt-1 text-sm font-medium">{property.city}</dd>
            </div>
            <div>
              <dt className="text-xs text-[var(--k-ink)]/55">State</dt>
              <dd className="mt-1 text-sm font-medium">{property.state}</dd>
            </div>
            <div>
              <dt className="text-xs text-[var(--k-ink)]/55">Added</dt>
              <dd className="mt-1 text-sm font-medium">
                {property.createdAt.toLocaleDateString("en-NG", { dateStyle: "medium" })}
              </dd>
            </div>
          </dl>
        </section>

        <section className="rounded-3xl border border-[var(--k-ink)]/10 bg-[var(--k-card)] p-6 shadow-sm">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-[var(--k-ink)]/45">
              Units ({property.units.length})
            </h2>
            <Link
              href={`${base}/units/new`}
              className="inline-flex items-center gap-1.5 rounded-full bg-[var(--k-primary)] px-4 py-2 text-sm font-semibold text-[var(--k-on-primary)] transition hover:bg-[var(--k-primary-hover)]"
            >
              <Plus size={15} />
              Add unit
            </Link>
          </div>

          {property.units.length === 0 ? (
            <div className="mt-4 flex items-center gap-3 text-sm text-[var(--k-ink)]/60">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[var(--k-brand-soft)] text-[var(--k-primary)]">
                <DoorOpen size={18} />
              </span>
              No units yet. Add the rooms or flats you rent out.
            </div>
          ) : (
            <ul className="mt-3 divide-y divide-[var(--k-ink)]/10">
              {property.units.map((u) => {
                const thumb = thumbs.get(u.id) ?? propertyCover;
                return (
                  <li key={u.id}>
                    <Link
                      href={`${base}/units/${u.id}`}
                      className="-mx-2 flex items-center gap-3 rounded-xl px-2 py-3 text-sm transition hover:bg-[var(--k-brand-soft)]"
                    >
                      <span className="grid h-12 w-12 shrink-0 place-items-center overflow-hidden rounded-xl bg-[var(--k-brand-soft)] text-[var(--k-primary)]">
                        {thumb ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={thumb} alt="" loading="lazy" className="h-full w-full object-cover" />
                        ) : (
                          <DoorOpen size={18} />
                        )}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-medium">{u.label}</span>
                        <span className="text-xs text-[var(--k-ink)]/55">
                          {formatNaira(u.rentKobo)} / {FREQUENCY_LABEL[u.frequency]}
                        </span>
                      </span>
                      <StatusBadge status={u.status} />
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}

export default function PropertyPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<p className="text-sm text-[var(--k-ink)]/60">Loading property…</p>}>
      <PropertyDetail params={params} />
    </Suspense>
  );
}