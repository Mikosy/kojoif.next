import "server-only";
import { createHash } from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
export const IMAGE_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

/** Where the browser sends a file: a URL plus form fields to include with it. */
export type UploadTarget = { url: string; fields: Record<string, string> };

// Development: local folder. Production: Cloudinary. Force one with STORAGE_DRIVER=local|cloudinary.
const driver = () =>
  process.env.STORAGE_DRIVER ?? (process.env.NODE_ENV === "production" ? "cloudinary" : "local");

// ---------- Local (development) ----------
export const LOCAL_ROOT = path.join(process.cwd(), ".uploads");

export function localPath(key: string) {
  const full = path.join(LOCAL_ROOT, key);
  if (!full.startsWith(LOCAL_ROOT + path.sep)) throw new Error("Invalid key");
  return full;
}

// ---------- Cloudinary (production) ----------
const cloud = () => process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME!;
const apiKey = () => process.env.CLOUDINARY_API_KEY!;
const apiSecret = () => process.env.CLOUDINARY_API_SECRET!;
const publicId = (key: string) => key.replace(/\.[^./]+$/, "");

function sign(params: Record<string, string>) {
  const text = Object.keys(params)
    .sort()
    .map((k) => `${k}=${params[k]}`)
    .join("&");
  return createHash("sha1").update(text + apiSecret()).digest("hex");
}

export function storageReady() {
  if (driver() === "local") return true;
  return Boolean(process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY && process.env.CLOUDINARY_API_SECRET);
}

/** Everything the browser needs to upload one file. */
export async function signUpload(key: string, _contentType: string): Promise<UploadTarget> {
  if (driver() === "local") return { url: "/api/uploads/local", fields: { key } };

  const timestamp = String(Math.floor(Date.now() / 1000));
  const id = publicId(key);
  return {
    url: `https://api.cloudinary.com/v1_1/${cloud()}/image/upload`,
    fields: {
      api_key: apiKey(),
      timestamp,
      public_id: id,
      signature: sign({ public_id: id, timestamp }),
    },
  };
}

/** A link that shows the photo. On Cloudinary, f_auto,q_auto picks the lightest good format. */
export async function signView(key: string, width?: number) {
  if (driver() === "local") return `/api/uploads/local?key=${encodeURIComponent(key)}`;
  const size = width ? `,w_${width}` : "";
  return `https://res.cloudinary.com/${cloud()}/image/upload/f_auto,q_auto${size}/${publicId(key)}`;
}

/** Confirms a file really arrived. Returns null if it is missing. */
export async function headObject(key: string) {
  try {
    if (driver() === "local") return { size: (await fs.stat(localPath(key))).size };

    const res = await fetch(
      `https://api.cloudinary.com/v1_1/${cloud()}/resources/image/upload/${encodeURI(publicId(key))}`,
      { headers: { Authorization: "Basic " + Buffer.from(`${apiKey()}:${apiSecret()}`).toString("base64") } },
    );
    if (!res.ok) return null;
    const data = (await res.json()) as { bytes?: number };
    return { size: data.bytes ?? 0 };
  } catch {
    return null;
  }
}

export async function deleteObject(key: string) {
  try {
    if (driver() === "local") {
      await fs.rm(localPath(key), { force: true });
      return;
    }
    const timestamp = String(Math.floor(Date.now() / 1000));
    const id = publicId(key);
    await fetch(`https://api.cloudinary.com/v1_1/${cloud()}/image/destroy`, {
      method: "POST",
      body: new URLSearchParams({
        public_id: id,
        timestamp,
        api_key: apiKey(),
        signature: sign({ public_id: id, timestamp }),
      }),
    });
  } catch {
    /* best effort: the database row is the source of truth */
  }
}