/** Calendar date for display, e.g. "12 Jan 2027". Dates are stored as UTC midnight. */
export const formatDate = (d: Date) =>
  d.toLocaleDateString("en-NG", { dateStyle: "medium", timeZone: "UTC" });

/** Date -> "2027-01-12" for an <input type="date">. */
export const toDateInput = (d: Date) => d.toISOString().slice(0, 10);

/** "2027-01-12" -> Date at UTC midnight, or null if invalid. */
export function parseDateInput(value: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const date = new Date(`${value}T00:00:00.000Z`);
  return Number.isNaN(date.getTime()) ? null : date;
}