"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ImagePlus, Loader2, X } from "lucide-react";
import {
  confirmRepairPhotos,
  deleteRepairPhoto,
  requestRepairPhotoUpload,
} from "@/app/portal/repairs/photo-actions";
import { MAX_REPAIR_PHOTOS } from "@/lib/repairs";
import { shrinkImage } from "@/lib/shrink-image";

type Props = { repairId: string; photos: { id: string }[]; canAdd: boolean };

export function RepairPhotos({ repairId, photos, canAdd }: Props) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [removing, startRemove] = useTransition();

  const slotsLeft = MAX_REPAIR_PHOTOS - photos.length;

  async function onPick(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    e.target.value = "";
    if (files.length === 0) return;

    setMessage(null);
    setBusy(true);
    try {
      if (files.length > slotsLeft) {
        setMessage(`You can add ${slotsLeft} more photo${slotsLeft === 1 ? "" : "s"}.`);
        return;
      }
      const blobs: Blob[] = [];
      for (const file of files) blobs.push(await shrinkImage(file, { maxSide: 1200, quality: 0.7 }));

      const asked = await requestRepairPhotoUpload(
        repairId,
        blobs.map((b) => ({ type: b.type, size: b.size })),
      );
      if (asked.error || !asked.tickets) {
        setMessage(asked.error ?? "Could not start the upload.");
        return;
      }

      await Promise.all(
        asked.tickets.map(async (t, i) => {
          const form = new FormData();
          Object.entries(t.fields).forEach(([name, value]) => form.append(name, value));
          form.append("file", blobs[i], `photo.${blobs[i].type === "image/webp" ? "webp" : "jpg"}`);
          const res = await fetch(t.url, { method: "POST", body: form });
          if (!res.ok) throw new Error("upload failed");
        }),
      );

      const saved = await confirmRepairPhotos(
        repairId,
        asked.tickets.map((t) => ({ key: t.key, type: t.type })),
      );
      if (saved.error) setMessage(saved.error);
      router.refresh();
    } catch {
      setMessage("The upload failed. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  function remove(photoId: string) {
    if (!confirm("Delete this photo?")) return;
    setMessage(null);
    startRemove(async () => {
      const result = await deleteRepairPhoto(photoId);
      if (result.error) setMessage(result.error);
      else router.refresh();
    });
  }

  return (
    <div className="mt-4">
      {photos.length > 0 && (
        <ul className="grid grid-cols-3 gap-2">
          {photos.map((p) => (
            <li key={p.id} className="relative aspect-[4/3] overflow-hidden rounded-xl bg-white/60">
              <a href={`/api/repair-photos/${p.id}`} target="_blank" rel="noreferrer" aria-label="Open photo">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/api/repair-photos/${p.id}`} alt="" loading="lazy" className="h-full w-full object-cover" />
              </a>
              <button
                type="button"
                onClick={() => remove(p.id)}
                disabled={removing}
                aria-label="Delete photo"
                className="absolute right-1.5 top-1.5 grid h-7 w-7 place-items-center rounded-full bg-white/90 shadow transition hover:bg-white disabled:opacity-60"
              >
                <X size={14} />
              </button>
            </li>
          ))}
        </ul>
      )}

      {canAdd && slotsLeft > 0 && (
        <>
          <input ref={inputRef} type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={onPick} className="hidden" />
          <button
            type="button"
            disabled={busy}
            onClick={() => inputRef.current?.click()}
            className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-[var(--k-ink)]/20 bg-white/60 px-4 py-2 text-sm font-medium transition hover:bg-white/90 disabled:opacity-60"
          >
            {busy ? <Loader2 size={15} className="animate-spin" /> : <ImagePlus size={15} />}
            {busy ? "Uploading…" : `Add photos (${slotsLeft} left)`}
          </button>
        </>
      )}
      {message && (
        <p role="alert" className="mt-2 text-xs text-[var(--k-ink)]/70">
          {message}
        </p>
      )}
    </div>
  );
}