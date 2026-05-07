"use client";
import { useState } from "react";
import Link from "next/link";
import { CounterpartyIndex } from "@/lib/types";

const COLOR: Record<string, string> = {
  high: "#4ade80",
  "high-medium": "#a3e635",
  medium: "#fbbf24",
  "medium-low": "#fb923c",
  low: "#f87171",
};

function isRisky(rating?: string) {
  if (!rating) return false;
  return /^(BB[+-]?|B[+-]?|C|D)$/.test(rating);
}

export default function PortfolioGraph({ nodes }: { nodes: CounterpartyIndex[] }) {
  const [hovered, setHovered] = useState<CounterpartyIndex | null>(null);
  const [tooltipPos, setTooltipPos] = useState({ x: 0, y: 0 });

  const suppliers = nodes.filter((c) => c.type === "supplier");
  const customers = nodes.filter((c) => c.type === "customer");

  const W = 1100;
  const H = Math.max(520, 120 + Math.max(suppliers.length, customers.length) * 80);
  const cx = W / 2;
  const cy = H / 2;
  const supplierX = 160;
  const customerX = W - 160;

  function ySpread(count: number, i: number): number {
    if (count === 1) return cy;
    const span = Math.min(H - 120, count * 80);
    const start = cy - span / 2;
    return start + (i + 0.5) * (span / count);
  }

  return (
    <div className="card overflow-hidden relative">
      <div className="px-5 py-3 border-b border-[var(--border)] flex items-center gap-4">
        <div className="text-[11px] mono uppercase tracking-[0.14em] text-[var(--text-dim)]">
          Network Graph
        </div>
        <div className="flex-1" />
        <Legend />
      </div>

      <div className="relative">
        <svg width="100%" viewBox={`0 0 ${W} ${H}`} style={{ display: "block" }}>
          <defs>
            <radialGradient id="anchorGrad" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#4ade80" stopOpacity="0.95" />
              <stop offset="100%" stopColor="#1f3a2a" stopOpacity="0.9" />
            </radialGradient>
            <filter id="glow" x="-50%" y="-50%" width="200%" height="200%">
              <feGaussianBlur stdDeviation="3" result="b" />
              <feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
            </filter>
          </defs>

          {/* Side labels */}
          <text x={supplierX} y={40} textAnchor="middle" fill="#8a93a6" fontSize="11" letterSpacing="2" fontFamily="ui-monospace, monospace">↑ SUPPLIERS · UPSTREAM</text>
          <text x={customerX} y={40} textAnchor="middle" fill="#8a93a6" fontSize="11" letterSpacing="2" fontFamily="ui-monospace, monospace">↓ CUSTOMERS · DOWNSTREAM</text>
          <text x={cx} y={40} textAnchor="middle" fill="#8a93a6" fontSize="11" letterSpacing="2" fontFamily="ui-monospace, monospace">⬢ ANCHOR</text>

          {/* Edges */}
          {suppliers.map((s, i) => {
            const y = ySpread(suppliers.length, i);
            const color = s.ratingColor ? COLOR[s.ratingColor] : "#555c6e";
            const risky = isRisky(s.rating);
            return (
              <g key={`e-s-${s.id}`}>
                <line
                  x1={supplierX + 30} y1={y} x2={cx - 50} y2={cy}
                  stroke={color} strokeWidth={risky ? 2 : 1} strokeOpacity={risky ? 0.85 : 0.35}
                  strokeDasharray={risky ? "0" : "0"}
                >
                  {risky && (
                    <animate attributeName="stroke-opacity" values="0.4;1;0.4" dur="1.6s" repeatCount="indefinite" />
                  )}
                </line>
              </g>
            );
          })}
          {customers.map((c, i) => {
            const y = ySpread(customers.length, i);
            const color = c.ratingColor ? COLOR[c.ratingColor] : "#555c6e";
            const risky = isRisky(c.rating);
            return (
              <g key={`e-c-${c.id}`}>
                <line
                  x1={cx + 50} y1={cy} x2={customerX - 30} y2={y}
                  stroke={color} strokeWidth={risky ? 2 : 1} strokeOpacity={risky ? 0.85 : 0.35}
                >
                  {risky && (
                    <animate attributeName="stroke-opacity" values="0.4;1;0.4" dur="1.6s" repeatCount="indefinite" />
                  )}
                </line>
              </g>
            );
          })}

          {/* Anchor */}
          <g>
            <circle cx={cx} cy={cy} r={50} fill="url(#anchorGrad)" filter="url(#glow)" />
            <circle cx={cx} cy={cy} r={50} fill="none" stroke="#4ade80" strokeOpacity="0.5" strokeWidth="1.5" />
            <text x={cx} y={cy - 4} textAnchor="middle" fill="#08090b" fontWeight="700" fontSize="14">VIGILANT</text>
            <text x={cx} y={cy + 12} textAnchor="middle" fill="#08090b" fontSize="9" letterSpacing="2" opacity="0.7">ANCHOR</text>
          </g>

          {/* Supplier nodes */}
          {suppliers.map((s, i) => {
            const y = ySpread(suppliers.length, i);
            return (
              <Node
                key={s.id} x={supplierX} y={y} cp={s}
                onHover={(c, e) => { setHovered(c); setTooltipPos({ x: e.clientX, y: e.clientY }); }}
                onLeave={() => setHovered(null)}
              />
            );
          })}
          {/* Customer nodes */}
          {customers.map((c, i) => {
            const y = ySpread(customers.length, i);
            return (
              <Node
                key={c.id} x={customerX} y={y} cp={c}
                onHover={(cp, e) => { setHovered(cp); setTooltipPos({ x: e.clientX, y: e.clientY }); }}
                onLeave={() => setHovered(null)}
              />
            );
          })}
        </svg>

        {hovered && (
          <div
            style={{
              position: "fixed", left: tooltipPos.x + 14, top: tooltipPos.y + 14, pointerEvents: "none", zIndex: 50,
            }}
            className="card p-3 min-w-[240px] shadow-xl"
          >
            <div className="text-[13px] font-semibold">{hovered.legalName}</div>
            <div className="text-[10px] mono uppercase tracking-wider text-[var(--text-dim)] mt-0.5">
              {hovered.type === "supplier" ? "↑ supplier" : "↓ customer"} · {hovered.sector ?? "—"} · {hovered.region ?? "—"}
            </div>
            <div className="grid grid-cols-3 gap-2 mt-3 pt-3 border-t border-[var(--border)]">
              <Stat label="Rating" value={hovered.rating ?? "—"} color={hovered.ratingColor ? COLOR[hovered.ratingColor] : undefined} />
              <Stat label="Score" value={hovered.overallScore !== undefined ? `${hovered.overallScore}` : "—"} />
              <Stat label="Coverage" value={hovered.coveragePct !== undefined ? `${(hovered.coveragePct * 100).toFixed(0)}%` : "—"} />
            </div>
            <div className="text-[10px] mono uppercase tracking-wider text-[var(--text-dim)] mt-2">
              {hovered.status} · {isRisky(hovered.rating) ? "↯ risky link" : "stable link"}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function Node({
  x, y, cp, onHover, onLeave,
}: {
  x: number; y: number; cp: CounterpartyIndex;
  onHover: (cp: CounterpartyIndex, e: React.MouseEvent) => void; onLeave: () => void;
}) {
  const color = cp.ratingColor ? COLOR[cp.ratingColor] : "#555c6e";
  const risky = isRisky(cp.rating);
  return (
    <Link href={`/dashboard?cp=${cp.id}`}>
      <g
        style={{ cursor: "pointer" }}
        onMouseMove={(e) => onHover(cp, e)}
        onMouseLeave={onLeave}
      >
        <circle cx={x} cy={y} r={26} fill="#12141a" stroke={color} strokeWidth={risky ? 2.5 : 1.5} />
        {risky && <circle cx={x} cy={y} r={32} fill="none" stroke={color} strokeOpacity="0.5">
          <animate attributeName="r" values="26;36;26" dur="1.6s" repeatCount="indefinite" />
          <animate attributeName="stroke-opacity" values="0.6;0;0.6" dur="1.6s" repeatCount="indefinite" />
        </circle>}
        <text x={x} y={y - 2} textAnchor="middle" fill={color} fontSize="11" fontWeight="700" fontFamily="ui-monospace, monospace">{cp.rating ?? "—"}</text>
        <text x={x} y={y + 10} textAnchor="middle" fill="#8a93a6" fontSize="8.5" fontFamily="ui-monospace, monospace">{cp.overallScore !== undefined ? cp.overallScore : "—"}</text>
        <text x={x} y={y + 48} textAnchor="middle" fill="#e6e8ee" fontSize="11" fontWeight="500">
          {(cp.legalName.length > 18 ? cp.legalName.slice(0, 18) + "…" : cp.legalName)}
        </text>
        <text x={x} y={y + 62} textAnchor="middle" fill="#555c6e" fontSize="9" fontFamily="ui-monospace, monospace">
          {cp.sector ?? "—"}
        </text>
      </g>
    </Link>
  );
}

function Stat({ label, value, color }: { label: string; value: string; color?: string }) {
  return (
    <div>
      <div className="text-[9px] mono uppercase tracking-wider text-[var(--text-dim)]">{label}</div>
      <div className="text-[12px] font-semibold mono mt-0.5" style={{ color }}>{value}</div>
    </div>
  );
}

function Legend() {
  return (
    <div className="flex items-center gap-3 text-[10px] mono uppercase tracking-wider">
      {[
        { c: "#4ade80", l: "AAA-AA-" },
        { c: "#a3e635", l: "A+/A/A-" },
        { c: "#fbbf24", l: "BBB" },
        { c: "#fb923c", l: "BB" },
        { c: "#f87171", l: "B/C/D" },
      ].map((x) => (
        <div key={x.l} className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full" style={{ background: x.c }} />
          <span className="text-[var(--text-muted)]">{x.l}</span>
        </div>
      ))}
    </div>
  );
}
