const soft = "bg-[var(--k-brand-soft)] text-[var(--k-ink)]";
const solid = "bg-[var(--k-primary)] text-[var(--k-on-primary)]";
const outline = "border border-[var(--k-ink)]/25 text-[var(--k-ink)]/70";
const warn = "border border-[var(--k-warm)]/60 bg-[var(--k-warm)]/15 text-[var(--k-ink)]";

const styles: Record<string, string> = {
  VACANT: soft,
  RESERVED: warn,
  OCCUPIED: solid,
  UNAVAILABLE: outline,
  DRAFT: soft,
  AWAITING_PAYMENT: warn,
  ACTIVE: solid,
  ENDED: outline,
  TERMINATED: warn,
  DUE: soft,
  PARTIAL: soft,
  PAID: solid,
  VOID: outline,
  OVERDUE: warn,
  PENDING: soft,
  CONFIRMED: solid,
  REJECTED: warn,
  OPEN: warn,
  IN_PROGRESS: soft,
  RESOLVED: solid,
  CLOSED: outline,
};

export function StatusBadge({ status }: { status: string }) {
  return (
    <span
      className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${
        styles[status] ?? outline
      }`}
    >
      {status.toLowerCase().replace(/_/g, " ")}
    </span>
  );
}