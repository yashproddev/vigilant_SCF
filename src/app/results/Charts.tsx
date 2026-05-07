"use client";

function scoreColor(score: number) {
  if (score >= 80) return "#4ade80";
  if (score >= 60) return "#a3e635";
  if (score >= 40) return "#fbbf24";
  if (score >= 20) return "#fb923c";
  return "#f87171";
}

const PIE_COLORS = ["#4ade80", "#60a5fa", "#a3e635", "#fbbf24", "#fb923c", "#f87171", "#c084fc", "#34d399"];

export function BarChart({ data }: { data: { label: string; score: number; weight: number }[] }) {
  const W = 600, H = 24 * data.length + 30;
  const labelW = 200;
  const barW = W - labelW - 60;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" style={{ display: "block" }}>
      {data.map((d, i) => {
        const y = i * 24 + 10;
        const w = (d.score / 100) * barW;
        const color = scoreColor(d.score);
        return (
          <g key={d.label}>
            <text x={0} y={y + 12} fill="#e6e8ee" fontSize="11">{d.label}</text>
            <rect x={labelW} y={y + 4} width={barW} height={16} fill="#181b22" rx="2" />
            <rect x={labelW} y={y + 4} width={w} height={16} fill={color} rx="2" opacity="0.85">
              <animate attributeName="width" from="0" to={w} dur="0.8s" fill="freeze" />
            </rect>
            <text x={labelW + barW + 8} y={y + 12} fontFamily="ui-monospace, monospace" fontSize="11" fill={color} fontWeight="600">{d.score}</text>
            <text x={labelW + barW + 38} y={y + 12} fontFamily="ui-monospace, monospace" fontSize="9" fill="#555c6e">{(d.weight * 100).toFixed(0)}%</text>
          </g>
        );
      })}
    </svg>
  );
}

export function PieChart({ data }: { data: { label: string; value: number }[] }) {
  const W = 360, H = 240;
  const cx = 110, cy = 120, r = 90;
  const total = data.reduce((a, b) => a + b.value, 0);
  let acc = 0;
  const slices = data.map((d, i) => {
    const start = (acc / total) * Math.PI * 2 - Math.PI / 2;
    acc += d.value;
    const end = (acc / total) * Math.PI * 2 - Math.PI / 2;
    const large = end - start > Math.PI ? 1 : 0;
    const x1 = cx + r * Math.cos(start);
    const y1 = cy + r * Math.sin(start);
    const x2 = cx + r * Math.cos(end);
    const y2 = cy + r * Math.sin(end);
    return {
      d: `M${cx},${cy} L${x1},${y1} A${r},${r} 0 ${large} 1 ${x2},${y2} Z`,
      fill: PIE_COLORS[i % PIE_COLORS.length],
      label: d.label,
      pct: ((d.value / total) * 100).toFixed(0),
    };
  });
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" style={{ display: "block" }}>
      {slices.map((s, i) => (
        <path key={i} d={s.d} fill={s.fill} stroke="#08090b" strokeWidth="1.5" opacity="0.9" />
      ))}
      <g transform={`translate(220,15)`}>
        {slices.map((s, i) => (
          <g key={i} transform={`translate(0,${i * 26})`}>
            <rect x={0} y={0} width={10} height={10} fill={s.fill} rx="2" />
            <text x={16} y={9} fill="#e6e8ee" fontSize="10">{s.label}</text>
            <text x={16} y={20} fontFamily="ui-monospace, monospace" fontSize="9" fill="#8a93a6">{s.pct}%</text>
          </g>
        ))}
      </g>
    </svg>
  );
}

export function TrendChart({ points }: { points: { label: string; value: number }[] }) {
  const W = 900, H = 200;
  const padL = 40, padR = 40, padT = 20, padB = 30;
  const innerW = W - padL - padR;
  const innerH = H - padT - padB;
  const xStep = innerW / (points.length - 1);
  const min = 0, max = 100;
  const yFor = (v: number) => padT + innerH - ((v - min) / (max - min)) * innerH;

  const path = points.map((p, i) => `${i === 0 ? "M" : "L"} ${padL + i * xStep},${yFor(p.value)}`).join(" ");
  const area = `${path} L ${padL + (points.length - 1) * xStep},${padT + innerH} L ${padL},${padT + innerH} Z`;
  const last = points[points.length - 1];
  const lastColor = scoreColor(last.value);

  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" style={{ display: "block" }}>
      {/* Grid */}
      {[0, 25, 50, 75, 100].map((v) => (
        <g key={v}>
          <line x1={padL} y1={yFor(v)} x2={padL + innerW} y2={yFor(v)} stroke="#181b22" strokeWidth="1" />
          <text x={padL - 6} y={yFor(v) + 3} fontFamily="ui-monospace, monospace" fontSize="9" fill="#555c6e" textAnchor="end">{v}</text>
        </g>
      ))}
      <defs>
        <linearGradient id="trendArea" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor={lastColor} stopOpacity="0.30" />
          <stop offset="100%" stopColor={lastColor} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={area} fill="url(#trendArea)" />
      <path d={path} fill="none" stroke={lastColor} strokeWidth="2" />
      {points.map((p, i) => (
        <g key={i}>
          <circle cx={padL + i * xStep} cy={yFor(p.value)} r={3} fill={scoreColor(p.value)} />
          <text x={padL + i * xStep} y={H - 8} fontFamily="ui-monospace, monospace" fontSize="9" fill="#8a93a6" textAnchor="middle">{p.label}</text>
        </g>
      ))}
      <text x={padL + (points.length - 1) * xStep + 6} y={yFor(last.value) - 8} fontFamily="ui-monospace, monospace" fontSize="11" fontWeight="600" fill={lastColor}>{last.value}</text>
    </svg>
  );
}
