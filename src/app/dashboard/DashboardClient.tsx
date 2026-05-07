"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CounterpartyIndex } from "@/lib/types";
import { RatingBadge, CoverageMeter } from "@/components/RatingBadge";
import { fmtDate, fmtScore, fmtINR } from "@/lib/format";

export default function DashboardClient({
  initialCounterparties,
  initialSelectedId,
  initialFilters,
}: {
  initialCounterparties: CounterpartyIndex[];
  initialSelectedId: string | null;
  initialFilters: { region: string; status: string };
}) {
  const [list, setList] = useState(initialCounterparties);
  const [selectedId, setSelectedId] = useState<string | null>(initialSelectedId);
  const [filters, setFilters] = useState(initialFilters);
  const router = useRouter();

  const regions = useMemo(() => Array.from(new Set(list.map((c) => c.region).filter(Boolean))) as string[], [list]);

  const passes = (c: CounterpartyIndex) => {
    if (filters.region !== "all" && c.region !== filters.region) return false;
    if (filters.status !== "all" && c.status !== filters.status) return false;
    return true;
  };
  const suppliers = list.filter((c) => c.type === "supplier" && passes(c));
  const customers = list.filter((c) => c.type === "customer" && passes(c));

  const selected = list.find((c) => c.id === selectedId) ?? null;
  const isNonEvaluated = selected && selected.status !== "evaluated";

  async function deleteCp(id: string) {
    const cp = list.find((c) => c.id === id);
    if (!confirm(`Delete ${cp?.legalName ?? id} and all its evaluations? This cannot be undone.`)) return;
    const res = await fetch(`/api/counterparties/${id}`, { method: "DELETE" });
    if (res.ok) {
      setList(list.filter((c) => c.id !== id));
      if (selectedId === id) setSelectedId(null);
    } else {
      alert("Delete failed");
    }
  }

  return (
    <div className="px-10 py-10 max-w-7xl">
      <div className="flex items-start justify-between mb-8">
        <div>
          <div className="text-[11px] mono uppercase tracking-[0.18em] text-[var(--text-dim)] mb-2">
            Dashboard
          </div>
          <h1 className="text-[28px] font-semibold tracking-tight">Counterparties</h1>
          <p className="text-[14px] text-[var(--text-muted)] mt-1.5 max-w-2xl">
            Suppliers and customers shown separately with the metrics that matter for each side.
          </p>
        </div>
        <Link
          href="/data-integration"
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-[var(--accent)] text-black rounded-md text-[13px] font-semibold"
        >
          + Invite Counterparty
        </Link>
      </div>

      {/* Filters */}
      <div className="card p-4 mb-4 flex flex-wrap gap-3 items-center">
        <FilterDropdown label="Region" value={filters.region} options={[["all","All regions"], ...regions.map((r) => [r, r] as [string, string])]} onChange={(v) => setFilters({ ...filters, region: v })} />
        <FilterDropdown label="Status" value={filters.status} options={[["all","All"],["invited","Invited"],["data_pending","Awaiting data"],["ready","Ready to evaluate"],["evaluated","Evaluated"]]} onChange={(v) => setFilters({ ...filters, status: v })} />
        <div className="flex-1" />
        <div className="text-[11px] mono uppercase tracking-wider text-[var(--text-dim)]">{suppliers.length + customers.length} of {list.length}</div>
      </div>

      <div className="grid grid-cols-3 gap-5">
        <div className="col-span-2 space-y-5">
          {/* Suppliers list */}
          <ListCard title="Suppliers · Upstream" subtitle="Spend partners — money we owe" count={suppliers.length} accent="info">
            <table className="w-full text-[13px]">
              <thead>
                <tr className="text-[10px] mono uppercase tracking-[0.12em] text-[var(--text-dim)] text-left border-b border-[var(--border)]">
                  <th className="px-5 py-3 font-medium">Name</th>
                  <th className="px-3 py-3 font-medium">Region</th>
                  <th className="px-3 py-3 font-medium text-right">Current AP</th>
                  <th className="px-3 py-3 font-medium">Risk Rating</th>
                  <th className="px-3 py-3 font-medium">Score</th>
                  <th className="px-3 py-3 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {suppliers.length === 0 ? (
                  <tr><td colSpan={6} className="px-5 py-10 text-center text-[var(--text-muted)] text-[12px]">No suppliers match the current filter.</td></tr>
                ) : suppliers.map((c) => (
                  <tr
                    key={c.id}
                    onClick={() => setSelectedId(c.id)}
                    className={`cursor-pointer transition-colors ${selectedId === c.id ? "bg-[var(--bg-hover)]" : "hover:bg-[var(--bg-hover)]/40"}`}
                  >
                    <td className="px-5 py-3">
                      <div className="font-semibold">{c.legalName}</div>
                      <div className="text-[10px] mono uppercase tracking-wider text-[var(--text-dim)] mt-0.5">{c.sector ?? "—"}</div>
                    </td>
                    <td className="px-3 py-3 text-[var(--text-muted)] text-[12px]">{c.region ?? "—"}</td>
                    <td className="px-3 py-3 mono text-right">{fmtINR(c.currentAP)}</td>
                    <td className="px-3 py-3"><RatingBadge rating={c.rating} color={c.ratingColor} size="sm" /></td>
                    <td className="px-3 py-3 mono">{fmtScore(c.overallScore)}</td>
                    <td className="px-3 py-3 text-[10px] mono uppercase tracking-wider text-[var(--text-muted)]">{c.status.replace("_"," ")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </ListCard>

          {/* Customers list */}
          <ListCard title="Customers · Downstream" subtitle="Receivables partners — credit extended" count={customers.length} accent="warn">
            <table className="w-full text-[13px]">
              <thead>
                <tr className="text-[10px] mono uppercase tracking-[0.12em] text-[var(--text-dim)] text-left border-b border-[var(--border)]">
                  <th className="px-5 py-3 font-medium">Name</th>
                  <th className="px-3 py-3 font-medium">Region</th>
                  <th className="px-3 py-3 font-medium text-right">Credit Limit</th>
                  <th className="px-3 py-3 font-medium text-right">Utilization</th>
                  <th className="px-3 py-3 font-medium text-right">Current AR</th>
                  <th className="px-3 py-3 font-medium">Risk Rating</th>
                  <th className="px-3 py-3 font-medium">Score</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {customers.length === 0 ? (
                  <tr><td colSpan={7} className="px-5 py-10 text-center text-[var(--text-muted)] text-[12px]">No customers match the current filter.</td></tr>
                ) : customers.map((c) => (
                  <tr
                    key={c.id}
                    onClick={() => setSelectedId(c.id)}
                    className={`cursor-pointer transition-colors ${selectedId === c.id ? "bg-[var(--bg-hover)]" : "hover:bg-[var(--bg-hover)]/40"}`}
                  >
                    <td className="px-5 py-3">
                      <div className="font-semibold">{c.legalName}</div>
                      <div className="text-[10px] mono uppercase tracking-wider text-[var(--text-dim)] mt-0.5">{c.sector ?? "—"}</div>
                    </td>
                    <td className="px-3 py-3 text-[var(--text-muted)] text-[12px]">{c.region ?? "—"}</td>
                    <td className="px-3 py-3 mono text-right">{fmtINR(c.creditLimit)}</td>
                    <td className="px-3 py-3 mono text-right">
                      {c.utilizationPct !== undefined ? <UtilizationPill pct={c.utilizationPct} /> : "—"}
                    </td>
                    <td className="px-3 py-3 mono text-right">{fmtINR(c.currentAR)}</td>
                    <td className="px-3 py-3"><RatingBadge rating={c.rating} color={c.ratingColor} size="sm" /></td>
                    <td className="px-3 py-3 mono">{fmtScore(c.overallScore)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </ListCard>
        </div>

        {/* Detail / Actions panel */}
        <div className="space-y-4">
          {selected ? (
            <>
              <div className="card p-5">
                <div className="text-[10px] mono uppercase tracking-[0.14em] text-[var(--text-dim)] mb-2">Selected</div>
                <div className="text-[15px] font-semibold">{selected.legalName}</div>
                <div className="text-[11px] mono text-[var(--text-muted)] mt-0.5">
                  {selected.type === "supplier" ? "Supplier · upstream" : "Customer · downstream"}
                </div>
                <div className="mt-4 grid grid-cols-2 gap-3">
                  <Mini label="Rating">{selected.rating ? <RatingBadge rating={selected.rating} color={selected.ratingColor} size="sm" /> : "n/a"}</Mini>
                  <Mini label="Score">{fmtScore(selected.overallScore)}</Mini>
                  <Mini label="Coverage">{selected.coveragePct !== undefined && selected.confidenceTier ? <CoverageMeter coverage={selected.coveragePct} tier={selected.confidenceTier} /> : "n/a"}</Mini>
                  <Mini label="Last evaluated">{fmtDate(selected.lastEvaluatedAt)}</Mini>
                </div>
                {selected.type === "supplier" ? (
                  <div className="mt-3 pt-3 border-t border-[var(--border)] grid grid-cols-2 gap-3">
                    <Mini label="Current AP">{fmtINR(selected.currentAP)}</Mini>
                    <Mini label="Type">↑ Upstream</Mini>
                  </div>
                ) : (
                  <div className="mt-3 pt-3 border-t border-[var(--border)] grid grid-cols-2 gap-3">
                    <Mini label="Credit Limit">{fmtINR(selected.creditLimit)}</Mini>
                    <Mini label="Current AR">{fmtINR(selected.currentAR)}</Mini>
                  </div>
                )}
              </div>

              <div className="card p-5 space-y-2">
                <div className="text-[10px] mono uppercase tracking-[0.14em] text-[var(--text-dim)] mb-2">Actions</div>

                <ActionBtn
                  primary
                  onClick={() => router.push(`/evaluation?cp=${selected.id}`)}
                  label={isNonEvaluated ? "▶ Open Evaluation (run analysis)" : "▶ Open Evaluation"}
                />
                <ActionBtn
                  onClick={() => router.push(`/results?cp=${selected.id}`)}
                  label="Open Results"
                  disabled={selected.status !== "evaluated"}
                />
                <ActionBtn
                  onClick={() => router.push(`/dashboard/edit/${selected.id}`)}
                  label="✎ Edit Inputs"
                />
                <ActionBtn
                  onClick={() => deleteCp(selected.id)}
                  label="🗑 Delete Counterparty"
                  danger
                />
              </div>
            </>
          ) : (
            <div className="card p-6 text-center">
              <div className="text-[12px] text-[var(--text-muted)]">Select a counterparty to see actions.</div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function ListCard({ title, subtitle, count, children, accent }: { title: string; subtitle: string; count: number; children: React.ReactNode; accent: "info" | "warn" }) {
  const color = accent === "info" ? "var(--info)" : "var(--warn)";
  return (
    <div className="card overflow-hidden">
      <div className="px-5 py-3 border-b border-[var(--border)] flex items-center gap-3">
        <div className="text-[12px] font-semibold" style={{ color }}>{title}</div>
        <div className="text-[10px] mono uppercase tracking-wider text-[var(--text-dim)]">{subtitle}</div>
        <div className="flex-1" />
        <div className="text-[10px] mono uppercase tracking-wider text-[var(--text-muted)]">{count}</div>
      </div>
      {children}
    </div>
  );
}

function UtilizationPill({ pct }: { pct: number }) {
  const p = Math.round(pct * 100);
  const color = p > 90 ? "var(--danger)" : p > 75 ? "var(--warn)" : p > 50 ? "var(--bucket-high-medium)" : "var(--accent)";
  return (
    <div className="inline-flex items-center gap-1.5">
      <div className="w-12 h-1.5 bg-[var(--bg-hover)] rounded overflow-hidden">
        <div className="h-full" style={{ width: `${Math.min(100, p)}%`, background: color }} />
      </div>
      <span className="mono text-[11px]" style={{ color }}>{p}%</span>
    </div>
  );
}

function FilterDropdown({ label, value, options, onChange }: {
  label: string; value: string; options: [string, string][]; onChange: (v: string) => void;
}) {
  return (
    <div className="flex items-center gap-2">
      <span className="text-[10px] mono uppercase tracking-wider text-[var(--text-dim)]">{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)} className="bg-[var(--bg-elevated)] border border-[var(--border)] rounded px-2 py-1 text-[12px] text-[var(--text)]">
        {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select>
    </div>
  );
}

function ActionBtn({ label, onClick, primary, danger, disabled }: { label: string; onClick: () => void; primary?: boolean; danger?: boolean; disabled?: boolean }) {
  const cls = primary
    ? "bg-[var(--accent)] text-black font-semibold"
    : danger
    ? "bg-transparent text-[var(--danger)] border border-[var(--danger)]/30 hover:bg-[var(--danger)]/10"
    : "bg-[var(--bg-elevated)] border border-[var(--border)] text-[var(--text)] hover:bg-[var(--bg-hover)]";
  return (
    <button
      disabled={disabled}
      onClick={onClick}
      className={`w-full px-3 py-2 rounded text-[12px] transition-colors disabled:opacity-40 disabled:cursor-not-allowed ${cls}`}
    >
      {label}
    </button>
  );
}

function Mini({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="text-[9px] mono uppercase tracking-wider text-[var(--text-dim)]">{label}</div>
      <div className="text-[12px] mono mt-1">{children}</div>
    </div>
  );
}
