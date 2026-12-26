type LogoProps = { size?: number; showName?: boolean; className?: string };

export function LogoMark({ size = 40 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" fill="none" aria-hidden="true">
      <rect width="40" height="40" rx="11" fill="#17575c" />
      <path
        d="M20 8.5 31.5 17.6V30a2.5 2.5 0 0 1-2.5 2.5H11A2.5 2.5 0 0 1 8.5 30V17.6L20 8.5Z"
        fill="#9fcace"
      />
      <circle cx="20" cy="21.5" r="3.2" fill="#17575c" />
      <rect x="18.9" y="23.5" width="2.2" height="5.5" rx="1.1" fill="#17575c" />
    </svg>
  );
}

export function Logo({ size = 40, showName = true, className = "" }: LogoProps) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <LogoMark size={size} />
      {showName && (
        <span className="text-xl font-bold tracking-tight text-[var(--k-ink)]">kojoif</span>
      )}
    </span>
  );
}