export function fmtPct(n: number, digits = 0): string {
  if (Number.isNaN(n)) return "—";
  return `${(n * 100).toFixed(digits)}%`;
}

export function fmtScore(n: number | null | undefined): string {
  if (n === null || n === undefined) return "—";
  return `${Math.round(n)}`;
}

export function fmtDate(iso?: string | null): string {
  if (!iso) return "—";
  try {
    const d = new Date(iso);
    return d.toLocaleDateString("en-IN", { year: "numeric", month: "short", day: "numeric" });
  } catch {
    return iso;
  }
}

export function fmtDateTime(iso?: string | null): string {
  if (!iso) return "—";
  try {
    const d = new Date(iso);
    return d.toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });
  } catch {
    return iso;
  }
}

export function fmtRawValue(v: number | string | null | undefined, unit?: string): string {
  if (v === null || v === undefined || v === "") return "—";
  if (typeof v === "string") return v;
  if (unit?.includes("%") || unit?.startsWith("% ")) return `${(v * 100).toFixed(1)}%`;
  if (unit === "% YoY") return `${(v * 100).toFixed(1)}% YoY`;
  if (unit === "% margin") return `${(v * 100).toFixed(1)}%`;
  if (unit?.startsWith("ratio")) return `${v.toFixed(2)}x`;
  if (unit === "current ratio") return `${v.toFixed(2)}`;
  if (unit === "days") return `${Math.round(v)} d`;
  if (unit === "hours") return `${Math.round(v)} h`;
  return `${v}`;
}

export function ratingClass(color: "high" | "high-medium" | "medium" | "medium-low" | "low"): string {
  return `bucket bucket-${color}`;
}

// ₹ Indian currency formatter — Lakhs / Crores
export function fmtINR(amount: number | null | undefined): string {
  if (amount === null || amount === undefined || Number.isNaN(amount)) return "—";
  if (amount === 0) return "₹0";
  const abs = Math.abs(amount);
  const sign = amount < 0 ? "-" : "";
  if (abs >= 1_00_00_000) return `${sign}₹${(abs / 1_00_00_000).toFixed(2)} Cr`;
  if (abs >= 1_00_000) return `${sign}₹${(abs / 1_00_000).toFixed(2)} L`;
  if (abs >= 1_000) return `${sign}₹${(abs / 1_000).toFixed(1)}K`;
  return `${sign}₹${abs.toFixed(0)}`;
}
