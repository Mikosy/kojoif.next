export const DOC_KINDS = [
  { value: "AGREEMENT", label: "Tenancy agreement" },
  { value: "NOTICE", label: "Notice" },
  { value: "OTHER", label: "Other" },
] as const;

export const KIND_LABEL = { AGREEMENT: "Tenancy agreement", NOTICE: "Notice", OTHER: "Other" } as const;

export const MAX_DOCS_PER_LEASE = 10;
export const MAX_DOC_BYTES = 3 * 1024 * 1024; // 3 MB

/** Allowed file types and the extension each is stored with. */
export const DOC_TYPES: Record<string, string> = {
  "application/pdf": "pdf",
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

export function formatSize(bytes: number) {
  return bytes < 1024 * 1024
    ? `${Math.max(1, Math.round(bytes / 1024))} KB`
    : `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}