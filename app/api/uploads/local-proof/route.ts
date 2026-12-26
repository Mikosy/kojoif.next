import { promises as fs } from "node:fs";
import path from "node:path";
import { db } from "@/lib/db";
import { MAX_REPAIR_PHOTO_BYTES } from "@/lib/repairs";
import { getSession } from "@/lib/session";
import { IMAGE_TYPES, MAX_IMAGE_BYTES, localPath } from "@/lib/storage";

const ID = "[A-Za-z0-9_-]+";
const PROOF = new RegExp(`^landlords/(${ID})/proofs/(${ID})/[0-9a-f-]{36}\\.(jpg|png|webp)$`);
const REPAIR = new RegExp(`^landlords/(${ID})/repairs/(${ID})/[0-9a-f-]{36}\\.(jpg|png|webp)$`);

export async function POST(request: Request) {
  if (process.env.NODE_ENV === "production" && process.env.STORAGE_DRIVER !== "local") {
    return new Response("Not allowed", { status: 403 });
  }
  const session = await getSession();
  if (!session) return new Response("Not allowed", { status: 401 });

  const form = await request.formData();
  const key = String(form.get("key") ?? "");
  const file = form.get("file");
  if (!(file instanceof File) || !IMAGE_TYPES[file.type]) return new Response("Bad request", { status: 400 });

  const userId = session.user.id;
  const proof = PROOF.exec(key);
  const repair = REPAIR.exec(key);
  let allowed = false;
  let limit = MAX_IMAGE_BYTES;

  if (proof) {
    // The charge in the path must belong to this signed-in tenant.
    allowed = Boolean(
      await db.charge.findFirst({
        where: { id: proof[2], landlordId: proof[1], lease: { tenant: { userId } } },
        select: { id: true },
      }),
    );
  } else if (repair) {
    // The repair request in the path must belong to this signed-in tenant.
    limit = MAX_REPAIR_PHOTO_BYTES;
    allowed = Boolean(
      await db.repairRequest.findFirst({
        where: { id: repair[2], landlordId: repair[1], tenant: { userId } },
        select: { id: true },
      }),
    );
  } else {
    return new Response("Bad request", { status: 400 });
  }

  if (!allowed) return new Response("Not allowed", { status: 403 });
  if (file.size > limit) return new Response("Bad file", { status: 400 });

  const target = localPath(key);
  await fs.mkdir(path.dirname(target), { recursive: true });
  await fs.writeFile(target, new Uint8Array(await file.arrayBuffer()));
  return Response.json({ ok: true });
}