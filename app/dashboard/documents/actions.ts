"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { DOC_TYPES, MAX_DOC_BYTES, MAX_DOCS_PER_LEASE } from "@/lib/documents";
import { deletePrivate, headProof, signProofUpload } from "@/lib/private-storage";
import { requireWorkspace } from "@/lib/session";
import { storageReady } from "@/lib/storage";

export type DocTicket = { key: string; type: string; url: string; fields: Record<string, string> };
export type DocEditState = { error?: string; success?: boolean };

const KINDS = ["AGREEMENT", "NOTICE", "OTHER"] as const;

function refresh() {
  revalidatePath("/dashboard/documents");
  revalidatePath("/dashboard/documents/[id]", "page");
  revalidatePath("/portal/documents");
}

/** Step 1: check the lease, the type, the size and the limit, then give a short-lived upload ticket. */
export async function requestDocumentUpload(
  leaseId: string,
  file: { type: string; size: number },
): Promise<{ error?: string; ticket?: DocTicket }> {
  if (!storageReady()) return { error: "File storage is not set up yet." };
  const { landlord } = await requireWorkspace();

  const lease = await db.lease.findFirst({ where: { id: leaseId, landlordId: landlord.id }, select: { id: true } });
  if (!lease) return { error: "Choose a lease." };
  if (!DOC_TYPES[file.type]) return { error: "Upload a PDF or an image (JPEG, PNG or WebP)." };
  if (file.size > MAX_DOC_BYTES) return { error: "The file is over 3 MB. Please upload a smaller one." };

  const existing = await db.document.count({ where: { landlordId: landlord.id, leaseId } });
  if (existing >= MAX_DOCS_PER_LEASE) return { error: `A lease can have up to ${MAX_DOCS_PER_LEASE} documents.` };

  const key = `landlords/${landlord.id}/documents/${leaseId}/${crypto.randomUUID()}.${DOC_TYPES[file.type]}`;
  return { ticket: { key, type: file.type, ...(await signProofUpload(key)) } };
}

/** Step 2: after the upload, confirm the file arrived, then save the record. */
export async function saveDocument(input: {
  leaseId: string;
  key: string;
  type: string;
  name: string;
  kind: string;
  shared: boolean;
}): Promise<{ error?: string; id?: string }> {
  const { landlord } = await requireWorkspace();

  const lease = await db.lease.findFirst({ where: { id: input.leaseId, landlordId: landlord.id }, select: { id: true } });
  const prefix = `landlords/${landlord.id}/documents/${input.leaseId}/`;
  const kind = KINDS.find((k) => k === input.kind);
  const name = input.name.trim().slice(0, 120);
  if (!lease || !input.key.startsWith(prefix) || input.key.includes("..") || !DOC_TYPES[input.type] || !kind) {
    return { error: "Invalid upload." };
  }
  if (name.length < 2) {
    await deletePrivate(input.key);
    return { error: "Give the document a name." };
  }

  const head = await headProof(input.key);
  if (!head) return { error: "The file did not upload. Please try again." };
  if (head.size > MAX_DOC_BYTES) {
    await deletePrivate(input.key);
    return { error: "The file is over 3 MB." };
  }

  const doc = await db.document.create({
    data: {
      landlordId: landlord.id,
      leaseId: input.leaseId,
      name,
      url: input.key,
      kind,
      contentType: input.type,
      sizeBytes: head.size,
      sharedWithTenant: input.shared,
    },
  });
  refresh();
  return { id: doc.id };
}

export async function updateDocument(id: string, _prev: DocEditState, formData: FormData): Promise<DocEditState> {
  const { landlord } = await requireWorkspace();

  const name = String(formData.get("name") ?? "").trim().slice(0, 120);
  const kind = KINDS.find((k) => k === formData.get("kind"));
  const shared = formData.get("shared") === "on";
  if (name.length < 2) return { error: "Give the document a name." };
  if (!kind) return { error: "Choose a type." };

  const result = await db.document.updateMany({
    where: { id, landlordId: landlord.id },
    data: { name, kind, sharedWithTenant: shared },
  });
  if (result.count === 0) return { error: "Document not found." };

  refresh();
  return { success: true };
}

/** Removes the database record AND the file, from whichever storage is on. */
export async function deleteDocument(id: string, _prev: { error?: string }, _formData: FormData): Promise<{ error?: string }> {
  const { landlord } = await requireWorkspace();

  const doc = await db.document.findFirst({ where: { id, landlordId: landlord.id } });
  if (!doc) return { error: "Document not found." };

  await db.document.delete({ where: { id } });
  await deletePrivate(doc.url);

  refresh();
  redirect("/dashboard/documents");
}