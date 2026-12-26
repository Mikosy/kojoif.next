"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ImagePlus, Loader2 } from "lucide-react";
import {
  confirmUploads,
  requestUploads,
  type PhotoScope,
} from "@/app/dashboard/properties/[id]/photos/actions";

function toBlob(canvas: HTMLCanvasElement, type: string, quality: number) {
  return new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality));
}

// Longest side 1600px, WebP. Falls back to JPEG if the browser can't make WebP
// (such browsers silently return PNG, which would be far too large for a photo).
async function shrink(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);

  const webp = await toBlob(canvas, "image/webp", 0.8);
  if (webp && webp.type === "image/webp") return webp;
  return (await toBlob(canvas, "image/jpeg", 0.82)) ?? file;
}

export function PhotoUploader({ scope, slotsLeft }: { scope: PhotoScope; slotsLeft: number }) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function onPick(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    e.target.value = "";
    if (files.length === 0) return;

    setMessage(null);
    setBusy(true);
    try {
      if (files.length > slotsLeft) {
        setMessage(`You can add ${slotsLeft} more photo${slotsLeft === 1 ? "" : "s"} here.`);
        return;
      }
      const blobs: Blob[] = [];
      for (const file of files) blobs.push(await shrink(file));

      const asked = await requestUploads(
        scope,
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

      const saved = await confirmUploads(
        scope,
        asked.tickets.map((t) => ({ key: t.key, type: t.type })),
      );
      if (saved.error) setMessage(saved.error);
      router.refresh();
    } catch {
      setMessage("An upload failed. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col items-start gap-2">
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        multiple
        onChange={onPick}
        className="hidden"
      />
      <button
        type="button"
        disabled={busy || slotsLeft === 0}
        onClick={() => inputRef.current?.click()}
        className="inline-flex items-center gap-1.5 rounded-full bg-[var(--k-primary)] px-4 py-2 text-sm font-semibold text-[var(--k-on-primary)] transition hover:bg-[var(--k-primary-hover)] disabled:opacity-60"
      >
        {busy ? <Loader2 size={15} className="animate-spin" /> : <ImagePlus size={15} />}
        {busy ? "Uploading…" : slotsLeft === 0 ? "Photo limit reached" : "Add photos"}
      </button>
      {message && (
        <p role="alert" className="text-xs text-[var(--k-ink)]/70">
          {message}
        </p>
      )}
    </div>
  );
}