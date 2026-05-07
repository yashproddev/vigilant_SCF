import { ratingClass } from "@/lib/format";

export function RatingBadge({
  rating,
  color,
  coldStart,
  size = "md",
}: {
  rating?: string;
  color?: "high" | "high-medium" | "medium" | "medium-low" | "low";
  coldStart?: boolean;
  size?: "sm" | "md" | "lg";
}) {
  if (!rating || !color) return <span className="text-[var(--text-dim)] mono text-[11px]">—</span>;
  const sizeCls =
    size === "lg" ? "text-[14px] px-3 py-1.5" :
    size === "sm" ? "text-[10px] px-2 py-0.5" : "";
  return (
    <span className={`${ratingClass(color)} ${sizeCls}`}>
      {rating}
      {coldStart && <span className="opacity-70 ml-1">(cs)</span>}
    </span>
  );
}

export function CoverageMeter({ coverage, tier }: { coverage: number; tier: string }) {
  const pct = Math.round(coverage * 100);
  const color =
    tier === "high" ? "var(--accent)" :
    tier === "partial" ? "var(--bucket-high-medium)" :
    tier === "low" ? "var(--warn)" : "var(--danger)";
  return (
    <div className="flex items-center gap-2">
      <div className="w-20 h-1.5 bg-[var(--bg-hover)] rounded overflow-hidden">
        <div className="h-full rounded" style={{ width: `${pct}%`, background: color }} />
      </div>
      <span className="text-[11px] mono" style={{ color }}>{pct}%</span>
    </div>
  );
}
