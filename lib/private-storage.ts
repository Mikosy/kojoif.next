import "server-only";
import { createHash } from "node:crypto";
import { promises as fs } from "node:fs";
import { v2 as cloudinary } from "cloudinary";
import { localPath, type UploadTarget } from "@/lib/storage";

// Same rule as lib/storage.ts: local folder in development, Cloudinary in production.
const isLocal = () =>
  (process.env.STORAGE_DRIVER ?? (process.env.NODE_ENV === "production" ? "cloudinary" : "local")) === "local";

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

const MIME: Record<string, string> = {
  jpg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  pdf: "application/pdf",
};

/** Everything the browser needs to upload one private file (receipts, repair photos, documents). */
export async function signProofUpload(key: string): Promise<UploadTarget> {
  if (isLocal()) {
    const url = key.includes("/documents/") ? "/api/uploads/local-document" : "/api/uploads/local-proof";
    return { url, fields: { key } };
  }

  const timestamp = String(Math.floor(Date.now() / 1000));
  const id = publicId(key);
  return {
    url: `https://api.cloudinary.com/v1_1/${cloud()}/image/upload`,
    fields: {
      api_key: apiKey(),
      timestamp,
      public_id: id,
      type: "authenticated",
      signature: sign({ public_id: id, timestamp, type: "authenticated" }),
    },
  };
}

/** Confirms the file really arrived. Returns null if it is missing. */
export async function headProof(key: string) {
  try {
    if (isLocal()) return { size: (await fs.stat(localPath(key))).size };

    const res = await fetch(
      `https://api.cloudinary.com/v1_1/${cloud()}/resources/image/authenticated/${encodeURI(publicId(key))}`,
      { headers: { Authorization: "Basic " + Buffer.from(`${apiKey()}:${apiSecret()}`).toString("base64") } },
    );
    if (!res.ok) return null;
    const data = (await res.json()) as { bytes?: number };
    return { size: data.bytes ?? 0 };
  } catch {
    return null;
  }
}

/** The file itself (local) or a redirect to a signed Cloudinary link. Callers must authorize first. */
export async function proofResponse(key: string): Promise<Response> {
  if (isLocal()) {
    try {
      const data = await fs.readFile(localPath(key));
      return new Response(new Uint8Array(data), {
        headers: {
          "Content-Type": MIME[key.split(".").pop() ?? ""] ?? "application/octet-stream",
          "Content-Disposition": "inline",
          "Cache-Control": "private, no-store",
        },
      });
    } catch {
      return new Response("Not found", { status: 404 });
    }
  }

  cloudinary.config({ cloud_name: cloud(), api_key: apiKey(), api_secret: apiSecret(), secure: true });
  const url = cloudinary.url(publicId(key), {
    type: "authenticated",
    sign_url: true,
    resource_type: "image",
    secure: true,
  });
  return Response.redirect(url, 302);
}

/** Deletes the file from whichever storage is switched on right now. Never throws. */
export async function deletePrivate(key: string) {
  try {
    if (isLocal()) {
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
        type: "authenticated",
        api_key: apiKey(),
        signature: sign({ public_id: id, timestamp, type: "authenticated" }),
      }),
    });
  } catch {
    /* best effort: the database row is the source of truth */
  }
}