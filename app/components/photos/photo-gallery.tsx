import { ImageActions } from "@/app/components/photos/image-actions";
import type { PhotoScope } from "@/app/dashboard/properties/[id]/photos/actions";

type Photo = { id: string; url: string; isCover: boolean };

export function PhotoGallery({ scope, photos }: { scope: PhotoScope; photos: Photo[] }) {
  if (photos.length === 0) {
    return <p className="mt-4 text-sm text-[var(--k-ink)]/60">No photos yet. Add a few so tenants know what to expect.</p>;
  }

  return (
    <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
      {photos.map((p) => (
        <li key={p.id} className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-[var(--k-brand-soft)]">
          <a href={p.url} target="_blank" rel="noreferrer" aria-label="Open photo full size">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={p.url} alt="" loading="lazy" className="h-full w-full object-cover" />
          </a>
          {p.isCover && (
            <span className="absolute left-2 top-2 rounded-full bg-[var(--k-card)]/90 px-2.5 py-0.5 text-[11px] font-semibold shadow">
              Cover
            </span>
          )}
          <div className="absolute bottom-2 right-2">
            <ImageActions scope={scope} imageId={p.id} isCover={p.isCover} />
          </div>
        </li>
      ))}
    </ul>
  );
}