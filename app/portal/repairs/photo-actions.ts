"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { MAX_REPAIR_PHOTOS, MAX_REPAIR_PHOTO_BYTES } from "@/lib/repairs";
import { deletePrivate, headProof, signProofUpload } from "@/lib/private-storage";
import { requireUser } from "@/lib/session";
import { IMAGE_TYPES, storageReady } from "@/lib/storage";

export type PhotoTicket = { key: string; type: string; url: string; fields: Record<string, string> };
type Result = { error?: string };

// Loads the request only if it belongs to the signed-in tenant.
async function ownRepair(repairId: string) {
  const user = await requireUser();
  return db.repairRequest.findFirst({
    where: { id: repairId, tenant: { userId: user.id } },
    select: { id: true, landlordId: true, status: true },
  });
}

function refresh() {
  revalidatePath("/portal/repairs");
  revalidatePath("/dashboard/repairs/[id]", "page");
}

/** Step 1: check the limits, then hand out one short-lived upload ticket per photo. */
export async function requestRepairPhotoUpload(
  repairId: string,
  files: { type: string; size: number }[],
): Promise<Result & { tickets?: PhotoTicket[] }> {
  if (!storageReady()) return { error: "File storage is not set up yet." };
  const repair = await ownRepair(repairId);
  if (!repair) return { error: "Request not found." };
  if (repair.status === "CLOSED") return { error: "This request is closed." };

  const existing = await db.repairPhoto.count({ where: { repairId } });
  if (files.length === 0 || existing + files.length > MAX_REPAIR_PHOTOS) {
    return { error: `You can add up to ${MAX_REPAIR_PHOTOS} photos to a request (${existing} added so far).` };
  }
  for (const f of files) {
    if (!IMAGE_TYPES[f.type]) return { error: "Only JPEG, PNG and WebP photos are allowed." };
    if (f.size > MAX_REPAIR_PHOTO_BYTES) return { error: "A photo is still too large after shrinking. Try a different one." };
  }

  const tickets = await Promise.all(
    files.map(async (f) => {
      const key = `landlords/${repair.landlordId}/repairs/${repairId}/${crypto.randomUUID()}.${IMAGE_TYPES[f.type]}`;
      return { key, type: f.type, ...(await signProofUpload(key)) };
    }),
  );
  return { tickets };
}

/** Step 2: after the upload, check each file really arrived and only then save it. */
export async function confirmRepairPhotos(
  repairId: string,
  uploads: { key: string; type: string }[],
): Promise<Result> {
  const repair = await ownRepair(repairId);
  if (!repair) return { error: "Request not found." };

  const prefix = `landlords/${repair.landlordId}/repairs/${repairId}/`;
  let total = await db.repairPhoto.count({ where: { repairId } });
  let saved = 0;

  for (const u of uploads) {
    if (!u.key.startsWith(prefix) || u.key.includes("..") || !IMAGE_TYPES[u.type]) continue;
    const head = await headProof(u.key);
    if (!head) continue;
    if (head.size > MAX_REPAIR_PHOTO_BYTES || total >= MAX_REPAIR_PHOTOS) {
      await deletePrivate(u.key);
      continue;
    }
    try {
      await db.repairPhoto.create({
        data: { landlordId: repair.landlordId, repairId, storageKey: u.key, sizeBytes: head.size },
      });
      total++;
      saved++;
    } catch {
      /* already saved */
    }
  }

  refresh();
  return saved === uploads.length ? {} : { error: "Some photos could not be saved. Please add them again." };
}

/** Removes the database record AND the file, from whichever storage is on. */
export async function deleteRepairPhoto(photoId: string): Promise<Result> {
  const user = await requireUser();
  const photo = await db.repairPhoto.findFirst({
    where: { id: photoId, repair: { tenant: { userId: user.id } } },
  });
  if (!photo) return { error: "Photo not found." };

  await db.repairPhoto.delete({ where: { id: photo.id } });
  await deletePrivate(photo.storageKey);

  refresh();
  return {};
}