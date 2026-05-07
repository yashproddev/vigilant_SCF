"use client";
import { Counterparty } from "@/lib/types";
import { fmtINR } from "@/lib/format";

export default function CommercialRelationship({ cp }: { cp: Counterparty }) {
  if (cp.type === "supplier" && cp.commercialSupplier) {
    return <SupplierBlock cp={cp} />;
  }
  if (cp.type === "customer" && cp.commercialCustomer) {
    return <CustomerBlock cp={cp} />;
  }
  return null;
}

function SupplierBlock({ cp }: { cp: Counterparty }) {
  const c = cp.commercialSupplier!;
  const total = c.spendBreakdown.reduce((a, b) => a + b.amount, 0);
  const sorted = [...c.spendBreakdown].sort((a, b) => b.amount - a.amount);
  const departments = Array.from(new Set(c.spendBreakdown.map((s) => s.department).filter(Boolean))) as string[];
  return (
    <div className="card p-6">
      <div className="text-[10px] mono uppercase tracking-[0.14em] text-[var(--text-dim)] mb-4">
        Commercial Relationship · Spend Analysis
      </div>
      <div className="grid grid-cols-3 gap-5 mb-6">
        <Stat label="Current Accounts Payable" value={fmtINR(c.currentAP)} sub="outstanding to this supplier" />
        <Stat label="Trailing 12-mo Spend" value={fmtINR(c.trailing12MonthSpend)} sub="total invoiced" />
        <Stat label="Payment Terms" value={`${c.paymentTermsDays} days`} sub="contractual" />
      </div>

      <div className="grid grid-cols-5 gap-5">
        <div className="col-span-3">
          <div className="text-[10px] mono uppercase tracking-wider text-[var(--text-dim)] mb-3">Spend Breakdown by Category</div>
          <div className="space-y-2">
            {sorted.map((s) => {
              const pct = total > 0 ? (s.amount / total) * 100 : 0;
              return (
                <div key={s.category}>
                  <div className="flex justify-between items-baseline text-[12px] mb-1">
                    <span>{s.category}</span>
                    <span className="mono text-[var(--text-muted)]">{fmtINR(s.amount)} · {pct.toFixed(0)}%</span>
                  </div>
                  <div className="h-2 bg-[var(--bg-elevated)] rounded overflow-hidden">
                    <div className="h-full bg-gradient-to-r from-[var(--info)] to-[var(--accent)] rounded" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="col-span-2">
          <div className="text-[10px] mono uppercase tracking-wider text-[var(--text-dim)] mb-3">Internal Departments</div>
          <div className="space-y-1.5">
            {departments.length === 0 ? (
              <div className="text-[12px] text-[var(--text-muted)]">No department mapping</div>
            ) : departments.map((d) => {
              const subtotal = c.spendBreakdown.filter((s) => s.department === d).reduce((a, b) => a + b.amount, 0);
              const pct = total > 0 ? (subtotal / total) * 100 : 0;
              return (
                <div key={d} className="flex justify-between items-baseline text-[12px] py-1.5 border-b border-[var(--border)]">
                  <span className="font-medium">{d}</span>
                  <span className="mono text-[var(--text-muted)]">{fmtINR(subtotal)} · {pct.toFixed(0)}%</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

function CustomerBlock({ cp }: { cp: Counterparty }) {
  const c = cp.commercialCustomer!;
  const utilPct = c.creditLimit > 0 ? (c.creditUsed / c.creditLimit) * 100 : 0;
  const utilColor = utilPct > 90 ? "var(--danger)" : utilPct > 75 ? "var(--warn)" : utilPct > 50 ? "var(--bucket-high-medium)" : "var(--accent)";

  return (
    <div className="card p-6">
      <div className="text-[10px] mono uppercase tracking-[0.14em] text-[var(--text-dim)] mb-4">
        Commercial Relationship · Credit & Receivables
      </div>
      <div className="grid grid-cols-4 gap-5 mb-6">
        <Stat label="Credit Limit" value={fmtINR(c.creditLimit)} sub="sanctioned" />
        <Stat label="Currently Used" value={fmtINR(c.creditUsed)} sub={`${utilPct.toFixed(0)}% utilization`} />
        <Stat label="Current Receivables" value={fmtINR(c.currentAR)} sub="outstanding from this customer" />
        <Stat label="Days Credit Outstanding" value={`${c.daysCreditOutstanding} d`} sub={`vs. ${c.paymentTermsDays}d contractual`} />
      </div>

      <div>
        <div className="flex items-baseline justify-between mb-2">
          <div className="text-[10px] mono uppercase tracking-wider text-[var(--text-dim)]">Credit Utilization</div>
          <div className="mono text-[14px] font-semibold" style={{ color: utilColor }}>{utilPct.toFixed(1)}%</div>
        </div>
        <div className="h-3 bg-[var(--bg-elevated)] rounded overflow-hidden relative">
          <div className="h-full transition-all" style={{ width: `${Math.min(100, utilPct)}%`, background: utilColor }} />
          {/* Threshold markers */}
          {[50, 75, 90].map((t) => (
            <div key={t} className="absolute top-0 bottom-0 border-l border-[var(--border-strong)]" style={{ left: `${t}%` }} />
          ))}
        </div>
        <div className="flex justify-between text-[9px] mono uppercase tracking-wider text-[var(--text-dim)] mt-1">
          <span>0</span>
          <span>50% safe</span>
          <span>75% caution</span>
          <span>90% high</span>
          <span>{fmtINR(c.creditLimit)}</span>
        </div>
      </div>

      {c.daysCreditOutstanding > c.paymentTermsDays && (
        <div className="mt-5 p-3 bg-[rgba(248,113,113,0.08)] border border-[var(--danger)]/30 rounded text-[12px] text-[var(--danger)]">
          ⚠ Receivables overdue by <span className="mono font-semibold">{c.daysCreditOutstanding - c.paymentTermsDays}</span> days vs. contractual terms.
        </div>
      )}
    </div>
  );
}

function Stat({ label, value, sub }: { label: string; value: string; sub: string }) {
  return (
    <div>
      <div className="text-[10px] mono uppercase tracking-wider text-[var(--text-dim)]">{label}</div>
      <div className="text-[20px] font-semibold mono mt-1">{value}</div>
      <div className="text-[10px] text-[var(--text-muted)] mt-0.5">{sub}</div>
    </div>
  );
}
