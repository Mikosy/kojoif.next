"use client";

import { useTransition } from "react";
import { Loader2, Star, Trash2 } from "lucide-react";
import {
  deleteImage,
  setCover,
  type PhotoScope,
} from "@/app/dashboard/properties/[id]/photos/actions";

type Props = { scope: PhotoScope; imageId: string; isCover: boolean };

const btn =
  "grid h-8 w-8 place-items-center rounded-full bg-[var(--k-card)]/90 text-[var(--k-ink)] shadow backdrop-blur transition hover:bg-[var(--k-card)] disabled:opacity-60";

export function ImageActions({ scope, imageId, isCover }: Props) {
  const [pending, start] = useTransition();

  return (
    <div className="flex gap-1.5">
      {!isCover && (
        <button
          type="button"
          disabled={pending}
          title="Make cover photo"
          aria-label="Make cover photo"
          onClick={() => start(async () => void (await setCover(scope, imageId)))}
          className={btn}
        >
          {pending ? <Loader2 size={14} className="animate-spin" /> : <Star size={14} />}
        </button>
      )}
      <button
        type="button"
        disabled={pending}
        title="Delete photo"
        aria-label="Delete photo"
        onClick={() => {
          if (!confirm("Delete this photo?")) return;
          start(async () => void (await deleteImage(scope, imageId)));
        }}
        className={btn}
      >
        <Trash2 size={14} />
      </button>
    </div>
  );
}