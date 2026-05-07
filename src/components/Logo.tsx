export function Logo({ size = 28 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="shrink-0"
    >
      <rect x="2" y="2" width="28" height="28" rx="7" fill="var(--bg-card)" stroke="var(--border-strong)" />
      {/* Network nodes — supply chain motif */}
      <circle cx="16" cy="16" r="3" fill="var(--accent)" />
      <circle cx="7" cy="9" r="2" fill="var(--info)" opacity="0.85" />
      <circle cx="7" cy="23" r="2" fill="var(--info)" opacity="0.85" />
      <circle cx="25" cy="9" r="2" fill="var(--warn)" opacity="0.85" />
      <circle cx="25" cy="23" r="2" fill="var(--warn)" opacity="0.85" />
      <line x1="16" y1="16" x2="7" y2="9" stroke="var(--accent)" strokeWidth="1" opacity="0.5" />
      <line x1="16" y1="16" x2="7" y2="23" stroke="var(--accent)" strokeWidth="1" opacity="0.5" />
      <line x1="16" y1="16" x2="25" y2="9" stroke="var(--accent)" strokeWidth="1" opacity="0.5" />
      <line x1="16" y1="16" x2="25" y2="23" stroke="var(--accent)" strokeWidth="1" opacity="0.5" />
    </svg>
  );
}
