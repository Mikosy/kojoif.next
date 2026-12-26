import type { LucideIcon } from "lucide-react";

type StatCardProps = {
  label: string;
  value: string | number;
  hint?: string;
  icon: LucideIcon;
};

export function StatCard({ label, value, hint, icon: Icon }: StatCardProps) {
  return (
    <div className="rounded-3xl border border-[var(--k-ink)]/10 bg-[var(--k-card)] p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-[var(--k-ink)]/65">{label}</p>
        <span className="grid h-9 w-9 place-items-center rounded-full bg-[var(--k-brand-soft)] text-[var(--k-primary)]">
          <Icon size={17} />
        </span>
      </div>
      <p className="mt-4 text-4xl font-bold tracking-tight text-[var(--k-ink)]">{value}</p>
      {hint && <p className="mt-1 text-xs text-[var(--k-ink)]/55">{hint}</p>}
    </div>
  );
}