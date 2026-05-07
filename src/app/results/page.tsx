import Link from "next/link";
import { listCounterparties, getCounterparty, getLatestEvaluation } from "@/lib/storage";
import { loadRatingScale } from "@/lib/framework";
import { RatingBadge, CoverageMeter } from "@/components/RatingBadge";
import { fmtDate } from "@/lib/format";
import { BarChart, PieChart, TrendChart } from "./Charts";
import CommercialRelationship from "./CommercialRelationship";

export const dynamic = "force-dynamic";

export default async function ResultsPage({
  searchParams,
}: {
  searchParams: Promise<{ cp?: string }>;
}) {
  const sp = await searchParams;
  if (!sp.cp) return <EmptyState />;
  const cp = getCounterparty(sp.cp);
  if (!cp) return <EmptyState message="Counterparty not found." />;
  const ev = getLatestEvaluation(cp.id);
  if (!ev) {
    return (
      <div className="px-10 py-10 max-w-3xl">
        <div className="text-[11px] mono uppercase tracking-[0.18em] text-[var(--text-dim)] mb-2">Results</div>
        <h1 className="text-[26px] font-semibold tracking-tight">{cp.legalName}</h1>
        <div className="card p-10 mt-6 text-center">
          <div className="text-[14px] text-[var(--text-muted)]">No evaluation yet.</div>
          <Link href={`/evaluation?cp=${cp.id}`} className="mt-4 inline-block px-5 py-2.5 bg-[var(--accent)] text-black rounded font-semibold text-[13px]">
            Run Analysis →
          </Link>
        </div>
      </div>
    );
  }

  const scale = loadRatingScale();
  const tier = scale.actionTiers[ev.actionTier];

  // Synth a 6-month trend ending at current score for illustration
  const trend = synthTrend(ev.overallScore);

  const bucketBars = ev.buckets.map((b) => ({
    label: b.name,
    score: b.score ?? 0,
    weight: b.weight,
  }));

  const pieData = ev.buckets.map((b) => ({
    label: b.name,
    value: b.weight,
  }));

  return (
    <div className="px-10 py-10 max-w-7xl">
      <Link href={`/evaluation?cp=${cp.id}`} className="text-[11px] mono uppercase tracking-wider text-[var(--text-dim)] mb-3 inline-block">
        ← Evaluation
      </Link>

      <div className="flex items-start justify-between gap-6 mb-8">
        <div>
          <div className="text-[11px] mono uppercase tracking-[0.18em] text-[var(--text-dim)] mb-2">
            Results · {cp.type === "supplier" ? "↑ Supplier" : "↓ Customer"}
          </div>
          <h1 className="text-[28px] font-semibold tracking-tight">{cp.legalName}</h1>
          <div className="text-[12px] mono text-[var(--text-muted)] mt-1.5 flex flex-wrap gap-x-5">
            {cp.cin && <span>CIN: {cp.cin}</span>}
            {cp.gstin && <span>GSTIN: {cp.gstin}</span>}
            {cp.sector && <span>· {cp.sector}</span>}
            {cp.region && <span>· {cp.region}</span>}
          </div>
        </div>
        <Link href={`/counterparties/${cp.id}/report`} className="inline-flex items-center gap-2 px-5 py-2.5 bg-[var(--accent)] text-black rounded font-semibold text-[13px]">
          ⤓ Download PDF
        </Link>
      </div>

      {/* Headline numbers */}
      <div className="grid grid-cols-4 gap-4 mb-6">
        <Headline label="Risk Score Rating">
          <div className="flex items-baseline gap-3">
            <RatingBadge rating={ev.rating} color={ev.ratingColor} coldStart={ev.coldStart} size="lg" />
            <div className="text-[28px] font-semibold mono">{ev.overallScore}<span className="text-[14px] text-[var(--text-dim)] font-normal">/100</span></div>
          </div>
          <div className="text-[11px] text-[var(--text-muted)] mt-1">{tier.label}</div>
        </Headline>
        <Headline label="Coverage">
          <CoverageMeter coverage={ev.coveragePct} tier={ev.confidenceTier} />
          <div className="text-[11px] text-[var(--text-muted)] mt-2">{scale.confidenceTiers.find((t) => t.id === ev.confidenceTier)?.label}</div>
        </Headline>
        <Headline label="Framework">
          <div className="text-[15px] mono">{ev.framework}</div>
          <div className="text-[11px] text-[var(--text-muted)] mt-1">v1.0.0</div>
        </Headline>
        <Headline label="Evaluated">
          <div className="text-[15px] mono">{fmtDate(ev.evaluatedAt)}</div>
          <div className="text-[11px] text-[var(--text-muted)] mt-1">point-in-time</div>
        </Headline>
      </div>

      {/* Commercial Relationship — credit gauge for customers, spend analysis for suppliers */}
      <div className="mb-6">
        <CommercialRelationship cp={cp} />
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-12 gap-5 mb-6">
        <div className="col-span-7 card p-5">
          <div className="text-[10px] mono uppercase tracking-[0.14em] text-[var(--text-dim)] mb-4">
            Bucket Scores
          </div>
          <BarChart data={bucketBars} />
        </div>
        <div className="col-span-5 card p-5">
          <div className="text-[10px] mono uppercase tracking-[0.14em] text-[var(--text-dim)] mb-4">
            Bucket Weight Composition
          </div>
          <PieChart data={pieData} />
        </div>
      </div>

      <div className="card p-5 mb-6">
        <div className="flex items-center justify-between mb-4">
          <div className="text-[10px] mono uppercase tracking-[0.14em] text-[var(--text-dim)]">
            Score Trend (illustrative · 6 months)
          </div>
          <div className="text-[10px] mono uppercase tracking-wider text-[var(--text-dim)]">
            ⓘ synthesised — point-in-time scoring only
          </div>
        </div>
        <TrendChart points={trend} />
      </div>

      {/* Summary, drivers, recs */}
      <div className="grid grid-cols-3 gap-5 mb-6">
        <div className="col-span-2 card p-6">
          <div className="text-[10px] mono uppercase tracking-[0.14em] text-[var(--text-dim)] mb-3">
            Executive Summary
          </div>
          <p className="text-[13px] leading-relaxed mb-3">
            <span className="font-semibold">{cp.legalName}</span> has been assigned a Risk Score Rating of{" "}
            <span className="font-semibold mono">{ev.rating}</span>{ev.coldStart ? " (cold-start)" : ""} ({ev.overallScore}/100), placing it in the{" "}
            <span className="font-semibold">{tier.label}</span> tier. {tier.summary}
          </p>
          <p className="text-[13px] leading-relaxed text-[var(--text-muted)]">
            Data coverage is {(ev.coveragePct * 100).toFixed(0)}% ({scale.confidenceTiers.find((t) => t.id === ev.confidenceTier)?.label}).
            The full audit trail — bucket × sub-bucket scores, raw inputs, rubric explanations, consent records, and document inventory —
            is in the downloadable PDF report.
          </p>

          <div className="grid grid-cols-2 gap-5 mt-6 pt-5 border-t border-[var(--border)]">
            <div>
              <div className="text-[10px] mono uppercase tracking-wider text-[var(--accent)] mb-2">Top Strengths</div>
              {ev.drivers.positive.length === 0 ? <div className="text-[12px] text-[var(--text-muted)]">None notable</div> : ev.drivers.positive.map((d) => (
                <div key={d.subBucketId} className="mb-2.5">
                  <div className="text-[12px] font-semibold">{d.subBucketName}</div>
                  <div className="text-[11px] text-[var(--text-muted)]">{d.bucketName} · score {d.subScore}/100</div>
                </div>
              ))}
            </div>
            <div>
              <div className="text-[10px] mono uppercase tracking-wider text-[var(--danger)] mb-2">Top Weaknesses</div>
              {ev.drivers.negative.length === 0 ? <div className="text-[12px] text-[var(--text-muted)]">None notable</div> : ev.drivers.negative.map((d) => (
                <div key={d.subBucketId} className="mb-2.5">
                  <div className="text-[12px] font-semibold">{d.subBucketName}</div>
                  <div className="text-[11px] text-[var(--text-muted)]">{d.bucketName} · score {d.subScore}/100</div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="card p-6">
          <div className="text-[10px] mono uppercase tracking-[0.14em] text-[var(--text-dim)] mb-3">
            Recommended Actions
          </div>
          <ul className="space-y-2.5">
            {tier.recommendations.map((r, i) => (
              <li key={i} className="flex gap-3">
                <span className="text-[var(--accent)] shrink-0 mt-0.5">▸</span>
                <span className="text-[12px]">{r}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="flex justify-center pb-8">
        <Link href={`/counterparties/${cp.id}/report`} className="inline-flex items-center gap-2 px-8 py-3 bg-[var(--accent)] text-black rounded font-semibold text-[14px]">
          ⤓ Download Full PDF Report
        </Link>
      </div>
    </div>
  );
}

function Headline({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="card p-4">
      <div className="text-[10px] mono uppercase tracking-[0.14em] text-[var(--text-dim)] mb-2">{label}</div>
      {children}
    </div>
  );
}

function EmptyState({ message }: { message?: string }) {
  const all = listCounterparties();
  return (
    <div className="px-10 py-10 max-w-3xl">
      <div className="text-[11px] mono uppercase tracking-[0.18em] text-[var(--text-dim)] mb-2">Results</div>
      <h1 className="text-[28px] font-semibold tracking-tight">Select a counterparty</h1>
      <p className="text-[13px] text-[var(--text-muted)] mt-1.5 mb-6">
        {message ?? "Pick an evaluated counterparty from the Dashboard to see results."}
      </p>
      <div className="card p-5">
        <div className="text-[10px] mono uppercase tracking-wider text-[var(--text-dim)] mb-3">Quick pick</div>
        <div className="space-y-1.5">
          {all.filter((c) => c.status === "evaluated").map((c) => (
            <Link key={c.id} href={`/results?cp=${c.id}`} className="flex justify-between text-[13px] py-2 px-3 rounded hover:bg-[var(--bg-hover)]">
              <span>{c.legalName}</span>
              <span className="text-[var(--text-muted)] text-[11px] mono uppercase tracking-wider">{c.rating} · {c.overallScore}</span>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}

function synthTrend(currentScore: number): { label: string; value: number }[] {
  const months = ["6mo ago", "5mo ago", "4mo ago", "3mo ago", "2mo ago", "1mo ago", "Now"];
  // Random-ish walk that lands on currentScore
  const seed = currentScore * 13.7;
  const rand = (n: number) => (Math.sin(seed + n * 1.7) * 9);
  const drift = (currentScore - 60) / 6;
  return months.map((m, i) => ({
    label: m,
    value: Math.max(0, Math.min(100, Math.round(currentScore - drift * (months.length - 1 - i) + rand(i)))),
  }));
}
