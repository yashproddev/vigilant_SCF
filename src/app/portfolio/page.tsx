import { listCounterparties } from "@/lib/storage";
import { seedIfEmpty } from "@/lib/seed";
import PortfolioGraph from "./PortfolioGraph";

export const dynamic = "force-dynamic";

export default function PortfolioPage() {
  seedIfEmpty();
  const all = listCounterparties();

  const suppliers = all.filter((c) => c.type === "supplier");
  const customers = all.filter((c) => c.type === "customer");
  const investmentGrade = all.filter((c) => c.rating && /^(AAA|AA[+-]?|A[+-]?|BBB[+-]?)$/.test(c.rating));
  const watchlist = all.filter((c) => c.rating && /^(BB[+-]?|B[+-]?|C|D)$/.test(c.rating));

  return (
    <div className="px-10 py-10 max-w-7xl">
      <div className="mb-8">
        <div className="text-[11px] mono uppercase tracking-[0.18em] text-[var(--text-dim)] mb-2">
          Portfolio
        </div>
        <h1 className="text-[28px] font-semibold tracking-tight">Value-Chain Risk Network</h1>
        <p className="text-[14px] text-[var(--text-muted)] mt-1.5 max-w-2xl">
          Upstream suppliers and downstream customers, color-coded by Risk Score Rating. Hover any node
          for key metrics; risky links pulse to draw attention.
        </p>
      </div>

      <div className="grid grid-cols-4 gap-3 mb-8">
        <StatCard label="Total counterparties" value={String(all.length)} sub="active" />
        <StatCard label="Suppliers (upstream)" value={String(suppliers.length)} sub="value chain in" />
        <StatCard label="Customers (downstream)" value={String(customers.length)} sub="value chain out" />
        <StatCard label="On watchlist" value={String(watchlist.length)} sub={`${investmentGrade.length} investment-grade`} accent={watchlist.length > 0 ? "warn" : undefined} />
      </div>

      <PortfolioGraph nodes={all} />

      <div className="mt-10 text-center text-[11px] mono uppercase tracking-wider text-[var(--text-dim)]">
        Vigilant · Supply Chain Risk Intelligence · Demo Mode
      </div>
    </div>
  );
}

function StatCard({ label, value, sub, accent }: { label: string; value: string; sub: string; accent?: "warn" }) {
  return (
    <div className="card px-4 py-4">
      <div className="text-[10px] mono uppercase tracking-[0.14em] text-[var(--text-dim)]">{label}</div>
      <div className="text-[26px] font-semibold mt-1.5 tracking-tight" style={{
        color: accent === "warn" ? "var(--warn)" : undefined,
      }}>{value}</div>
      <div className="text-[11px] text-[var(--text-muted)] mt-0.5">{sub}</div>
    </div>
  );
}
