import { promises as fs } from "node:fs";
import path from "node:path";
import { db } from "@/lib/db";
import { DOC_TYPES, MAX_DOC_BYTES } from "@/lib/documents";
import { getSession } from "@/lib/session";
import { localPath } from "@/lib/storage";

const ID = "[A-Za-z0-9_-]+";
const KEY = new RegExp(`^landlords/(${ID})/documents/(${ID})/[0-9a-f-]{36}\\.(pdf|jpg|png|webp)$`);

export async function POST(request: Request) {
  if (process.env.NODE_ENV === "production" && process.env.STORAGE_DRIVER !== "local") {
    return new Response("Not allowed", { status: 403 });
  }
  const session = await getSession();
  if (!session) return new Response("Not allowed", { status: 401 });

  const form = await request.formData();
  const key = String(form.get("key") ?? "");
  const file = form.get("file");
  const match = KEY.exec(key);
  if (!match || !(file instanceof File) || !DOC_TYPES[file.type] || file.size > MAX_DOC_BYTES) {
    return new Response("Bad request", { status: 400 });
  }

  // The landlord in the path must be this user's workspace, and the lease must be theirs.
  const [, landlordId, leaseId] = match;
  const [member, lease] = await Promise.all([
    db.membership.findFirst({ where: { userId: session.user.id, landlordId }, select: { userId: true } }),
    db.lease.findFirst({ where: { id: leaseId, landlordId }, select: { id: true } }),
  ]);
  if (!member || !lease) return new Response("Not allowed", { status: 403 });

  const target = localPath(key);
  await fs.mkdir(path.dirname(target), { recursive: true });
  await fs.writeFile(target, new Uint8Array(await file.arrayBuffer()));
  return Response.json({ ok: true });
}