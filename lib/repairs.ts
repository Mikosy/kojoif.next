export const CAUSES = [
  { value: "NOT_TENANT", label: "Not caused by me" },
  { value: "TENANT", label: "I caused it" },
  { value: "UNSURE", label: "Not sure" },
] as const;

export const CAUSE_LABEL = {
  NOT_TENANT: "Not caused by me",
  TENANT: "I caused it",
  UNSURE: "Not sure",
} as const;

export const REPAIR_STATUSES = [
  { value: "OPEN", label: "Open" },
  { value: "IN_PROGRESS", label: "In progress" },
  { value: "RESOLVED", label: "Resolved" },
  { value: "CLOSED", label: "Closed" },
] as const;

// Repair photos are kept deliberately small to save storage.
export const MAX_REPAIR_PHOTOS = 3;
export const MAX_REPAIR_PHOTO_BYTES = 1024 * 1024; // 1 MB after shrinking