import { promises as fs } from "node:fs";
import path from "node:path";
import { db } from "@/lib/db";
import { getSession } from "@/lib/session";
import { IMAGE_TYPES, MAX_IMAGE_BYTES, localPath } from "@/lib/storage";

const MIME: Record<string, string> = { jpg: "image/jpeg", png: "image/png", webp: "image/webp" };
const PHOTO_KEY = /^landlords\/([A-Za-z0-9_-]+)\/properties\/[A-Za-z0-9_-]+\/[0-9a-f-]{36}\.(jpg|png|webp)$/;

const blocked = () => process.env.NODE_ENV === "production" && process.env.STORAGE_DRIVER !== "local";

// Saving photos: landlord team only, and only into their own folder.
export async function POST(request: Request) {
  if (blocked()) return new Response("Not allowed", { status: 403 });
  const session = await getSession();
  if (!session) return new Response("Not allowed", { status: 401 });
  const membership = await db.membership.findFirst({ where: { userId: session.user.id } });
  if (!membership) return new Response("Not allowed", { status: 403 });

  const form = await request.formData();
  const key = String(form.get("key") ?? "");
  const file = form.get("file");
  const match = PHOTO_KEY.exec(key);
  if (!match || match[1] !== membership.landlordId || !(file instanceof File)) {
    return new Response("Bad request", { status: 400 });
  }
  if (!IMAGE_TYPES[file.type] || file.size > MAX_IMAGE_BYTES) return new Response("Bad file", { status: 400 });

  const target = localPath(key);
  await fs.mkdir(path.dirname(target), { recursive: true });
  await fs.writeFile(target, new Uint8Array(await file.arrayBuffer()));
  return Response.json({ ok: true });
}

// Viewing photos: the landlord's team, or a tenant who holds a lease at that property.
export async function GET(request: Request) {
  if (blocked()) return new Response("Not found", { status: 404 });
  const session = await getSession();
  const key = new URL(request.url).searchParams.get("key") ?? "";
  const match = PHOTO_KEY.exec(key);
  if (!session || !match) return new Response("Not found", { status: 404 });

  const landlordId = match[1];
  const userId = session.user.id;
  const allowed =
    (await db.membership.findFirst({ where: { userId, landlordId }, select: { userId: true } })) ||
    (await db.image.findFirst({
      where: {
        storageKey: key,
        landlordId,
        property: { units: { some: { leases: { some: { tenant: { userId } } } } } },
      },
      select: { id: true },
    }));
  if (!allowed) return new Response("Not found", { status: 404 });

  try {
    const data = await fs.readFile(localPath(key));
    return new Response(new Uint8Array(data), {
      headers: {
        "Content-Type": MIME[key.split(".").pop() ?? ""] ?? "application/octet-stream",
        "Cache-Control": "private, max-age=3600",
      },
    });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}