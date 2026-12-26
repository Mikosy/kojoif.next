"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { MAX_IMAGES_PER_PROPERTY, MAX_IMAGES_PER_UNIT } from "@/lib/photo-limits";
import { requireWorkspace } from "@/lib/session";
import {
  IMAGE_TYPES,
  MAX_IMAGE_BYTES,
  deleteObject,
  headObject,
  signUpload,
  storageReady,
} from "@/lib/storage";

/** Photos belong to a property, or to one of its units when unitId is given. */
export type PhotoScope = { propertyId: string; unitId?: string };
export type UploadTicket = { key: string; type: string; url: string; fields: Record<string, string> };
type Result = { error?: string };

// Confirms the property (and unit) belong to the signed-in landlord. Null means "not yours".
async function resolve(scope: PhotoScope) {
  const { landlord } = await requireWorkspace();
  const property = await db.property.findFirst({
    where: { id: scope.propertyId, landlordId: landlord.id },
    select: { id: true },
  });
  if (!property) return null;

  const unitId = scope.unitId ?? null;
  if (unitId) {
    const unit = await db.unit.findFirst({
      where: { id: unitId, propertyId: scope.propertyId, landlordId: landlord.id },
      select: { id: true },
    });
    if (!unit) return null;
  }
  return {
    landlordId: landlord.id,
    propertyId: scope.propertyId,
    unitId,
    max: unitId ? MAX_IMAGES_PER_UNIT : MAX_IMAGES_PER_PROPERTY,
  };
}

function refresh(scope: PhotoScope) {
  revalidatePath(`/dashboard/properties/${scope.propertyId}`);
  revalidatePath("/dashboard/properties");
  if (scope.unitId) revalidatePath(`/dashboard/properties/${scope.propertyId}/units/${scope.unitId}`);
}

/** Step 1: check the request and hand out one short-lived upload ticket per file. */
export async function requestUploads(
  scope: PhotoScope,
  files: { type: string; size: number }[],
): Promise<Result & { tickets?: UploadTicket[] }> {
  if (!storageReady()) return { error: "Photo storage is not set up yet." };
  const s = await resolve(scope);
  if (!s) return { error: "Not found." };

  const existing = await db.image.count({
    where: { landlordId: s.landlordId, propertyId: s.propertyId, unitId: s.unitId },
  });
  if (files.length === 0 || existing + files.length > s.max) {
    return { error: `You can have up to ${s.max} photos here (${existing} added so far).` };
  }
  for (const f of files) {
    if (!IMAGE_TYPES[f.type]) return { error: "Only JPEG, PNG and WebP photos are allowed." };
    if (f.size > MAX_IMAGE_BYTES) return { error: "A photo is still over 5 MB after shrinking." };
  }

  const tickets = await Promise.all(
    files.map(async (f) => {
      const key = `landlords/${s.landlordId}/properties/${s.propertyId}/${crypto.randomUUID()}.${IMAGE_TYPES[f.type]}`;
      return { key, type: f.type, ...(await signUpload(key, f.type)) };
    }),
  );
  return { tickets };
}

/** Step 2: after the browser uploads, verify each file exists and only then save it. */
export async function confirmUploads(
  scope: PhotoScope,
  uploads: { key: string; type: string }[],
): Promise<Result> {
  const s = await resolve(scope);
  if (!s) return { error: "Not found." };

  const where = { landlordId: s.landlordId, propertyId: s.propertyId, unitId: s.unitId };
  const prefix = `landlords/${s.landlordId}/properties/${s.propertyId}/`;
  let total = await db.image.count({ where });
  let hasCover = (await db.image.count({ where: { ...where, isCover: true } })) > 0;
  let saved = 0;

  for (const u of uploads) {
    if (!u.key.startsWith(prefix) || u.key.includes("..") || !IMAGE_TYPES[u.type]) continue;
    const head = await headObject(u.key);
    if (!head) continue;
    if (head.size > MAX_IMAGE_BYTES || total >= s.max) {
      await deleteObject(u.key);
      continue;
    }
    try {
      await db.image.create({
        data: {
          ...where,
          storageKey: u.key,
          contentType: u.type,
          sizeBytes: head.size,
          isCover: !hasCover, // the first photo becomes the cover
        },
      });
      hasCover = true;
      total++;
      saved++;
    } catch {
      /* already saved */
    }
  }

  refresh(scope);
  return saved === uploads.length ? {} : { error: "Some photos could not be saved. Please add them again." };
}

export async function setCover(scope: PhotoScope, imageId: string): Promise<Result> {
  const s = await resolve(scope);
  if (!s) return { error: "Not found." };

  const where = { landlordId: s.landlordId, propertyId: s.propertyId, unitId: s.unitId };
  const image = await db.image.findFirst({ where: { ...where, id: imageId } });
  if (!image) return { error: "Photo not found." };

  await db.$transaction([
    db.image.updateMany({ where, data: { isCover: false } }),
    db.image.update({ where: { id: image.id }, data: { isCover: true } }),
  ]);
  refresh(scope);
  return {};
}

export async function deleteImage(scope: PhotoScope, imageId: string): Promise<Result> {
  const s = await resolve(scope);
  if (!s) return { error: "Not found." };

  const where = { landlordId: s.landlordId, propertyId: s.propertyId, unitId: s.unitId };
  const image = await db.image.findFirst({ where: { ...where, id: imageId } });
  if (!image) return { error: "Photo not found." };

  await db.image.delete({ where: { id: image.id } });
  await deleteObject(image.storageKey);

  if (image.isCover) {
    const next = await db.image.findFirst({ where, orderBy: { createdAt: "asc" } });
    if (next) await db.image.update({ where: { id: next.id }, data: { isCover: true } });
  }
  refresh(scope);
  return {};
}