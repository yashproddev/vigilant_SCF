"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Counterparty, Evaluation, BucketResult, SubBucketResult } from "@/lib/types";
import { fmtRawValue, fmtScore } from "@/lib/format";
import { RatingBadge, CoverageMeter } from "@/components/RatingBadge";

type Stage = "idle" | "loading_framework" | "scoring" | "computing" | "done";

const STAGES: { id: Stage; label: string; ms: number }[] = [
  { id: "loading_framework", label: "Loading framework rules…",    ms: 1400 },
  { id: "scoring",            label: "Scoring 25 sub-buckets…",     ms: 1800 },
  { id: "computing",          label: "Computing rating & recommendations…", ms: 1300 },
];

export default function EvaluationClient({ counterparty, evaluation: initialEval }: { counterparty: Counterparty; evaluation: Evaluation | null }) {
  const router = useRouter();
  const [stage, setStage] = useState<Stage>("idle");
  const [evaluation, setEvaluation] = useState<Evaluation | null>(initialEval);
  const [showResults, setShowResults] = useState(!!initialEval);

  async function runAnalysis() {
    setShowResults(false);
    for (const s of STAGES) {
      setStage(s.id);
      await new Promise((r) => setTimeout(r, s.ms));
    }
    // Real scoring (idempotent — same inputs → same result)
    const res = await fetch(`/api/counterparties/${counterparty.id}/evaluate`, { method: "POST" });
    if (res.ok) {
      // Re-fetch latest evaluation by reloading
      router.refresh();
      // For client-side responsiveness, re-pull the evaluation
      const ev = await fetch(`/api/counterparties/${counterparty.id}/latest-evaluation`).then((r) => r.ok ? r.json() : null).catch(() => null);
      if (ev) setEvaluation(ev);
    }
    setStage("done");
    setShowResults(true);
  }

  useEffect(() => {
    if (!initialEval) {
      // Auto-run for non-evaluated counterparties
      runAnalysis();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="px-10 py-8 max-w-7xl">
      <Link href="/dashboard" className="text-[11px] mono uppercase tracking-wider text-[var(--text-dim)] mb-3 inline-block">
        ← Dashboard
      </Link>

      {/* Header */}
      <div className="flex items-start justify-between mb-6">
        <div>
          <div className="text-[11px] mono uppercase tracking-[0.18em] text-[var(--text-dim)] mb-2">
            Evaluation · {counterparty.type === "supplier" ? "↑ Supplier" : "↓ Customer"}
          </div>
          <h1 className="text-[26px] font-semibold tracking-tight">{counterparty.legalName}</h1>
          <div className="text-[12px] mono text-[var(--text-muted)] mt-1.5 flex flex-wrap gap-x-5">
            {counterparty.cin && <span>CIN: {counterparty.cin}</span>}
            {counterparty.gstin && <span>GSTIN: {counterparty.gstin}</span>}
            {counterparty.sector && <span>· {counterparty.sector}</span>}
            {counterparty.region && <span>· {counterparty.region}</span>}
          </div>
        </div>
        <div className="flex gap-2">
          <button onClick={runAnalysis} disabled={stage !== "idle" && stage !== "done"} className="px-4 py-2 bg-[var(--bg-elevated)] border border-[var(--border)] rounded text-[12px] hover:bg-[var(--bg-hover)] disabled:opacity-50">
            {stage === "idle" || stage === "done" ? "↻ Re-run analysis" : "Running…"}
          </button>
          {evaluation && showResults && (
            <Link href={`/results?cp=${counterparty.id}`} className="px-4 py-2 bg-[var(--accent)] text-black rounded font-semibold text-[12px]">
              Proceed to Results →
            </Link>
          )}
        </div>
      </div>

      {/* Animation overlay */}
      {(stage !== "idle" && stage !== "done") && (
        <ProcessingPanel currentStage={stage} />
      )}

      {/* Results */}
      {showResults && evaluation && (
        <>
          <ScorecardSummary ev={evaluation} />
          <div className="mt-5 space-y-5">
            <div className="card p-5">
              <div className="text-[10px] mono uppercase tracking-[0.14em] text-[var(--text-dim)] mb-2">
                Methodology
              </div>
              <p className="text-[13px] text-[var(--text-muted)] max-w-3xl">
                Framework: <span className="mono text-[var(--text)]">{evaluation.framework}</span>. Each sub-bucket&apos;s
                raw input passes through its rubric (banded or linear) producing a 0–100 sub-score. Bucket score =
                weighted average of available sub-scores. Overall score = weighted average of buckets. Coverage
                tracks how much of the framework had real data.
              </p>
            </div>
            {evaluation.buckets.map((b) => <BucketCard key={b.id} b={b} />)}
          </div>

          <div className="mt-8 flex justify-center">
            <Link href={`/results?cp=${counterparty.id}`} className="px-8 py-3 bg-[var(--accent)] text-black rounded font-semibold text-[14px]">
              Proceed to Results →
            </Link>
          </div>
        </>
      )}

      {!showResults && stage === "idle" && (
        <div className="card p-10 text-center">
          <div className="text-[14px] text-[var(--text-muted)]">No evaluation yet.</div>
          <button onClick={runAnalysis} className="mt-4 px-5 py-2.5 bg-[var(--accent)] text-black rounded font-semibold text-[13px]">
            ▶ Run Analysis
          </button>
        </div>
      )}
    </div>
  );
}

function ProcessingPanel({ currentStage }: { currentStage: Stage }) {
  const idx = STAGES.findIndex((s) => s.id === currentStage);
  return (
    <div className="card p-8 fade-in-up">
      <div className="flex items-center gap-3 mb-6">
        <div className="w-3 h-3 rounded-full bg-[var(--accent)] pulse-dot" />
        <div className="text-[10px] mono uppercase tracking-[0.18em] text-[var(--accent)]">
          Analysis in progress
        </div>
      </div>
      <div className="space-y-3">
        {STAGES.map((s, i) => {
          const isPast = i < idx;
          const isActive = i === idx;
          return (
            <div key={s.id} className={`flex items-center gap-3 transition-opacity ${isPast || isActive ? "opacity-100" : "opacity-40"}`}>
              <div className={`w-6 h-6 rounded-full flex items-center justify-center text-[11px] mono ${
                isPast ? "bg-[var(--accent)] text-black" :
                isActive ? "bg-[var(--accent-dim)] text-[var(--accent)]" :
                "bg-[var(--bg-hover)] text-[var(--text-dim)]"
              }`}>
                {isPast ? "✓" : i + 1}
              </div>
              <div className={`text-[13px] ${isActive ? "font-medium" : ""}`}>
                {s.label}
              </div>
              {isActive && <div className="ml-auto text-[10px] mono uppercase tracking-wider text-[var(--accent)]">processing</div>}
            </div>
          );
        })}
      </div>
      <div className="mt-6 h-1 bg-[var(--bg-hover)] rounded overflow-hidden">
        <div className="h-full bg-gradient-to-r from-[var(--accent)] to-[var(--info)] shimmer" style={{ width: `${((idx + 1) / STAGES.length) * 100}%`, transition: "width 0.4s" }} />
      </div>
    </div>
  );
}

function ScorecardSummary({ ev }: { ev: Evaluation }) {
  return (
    <div className="card p-6 fade-in-up">
      <div className="grid grid-cols-4 gap-6">
        <div>
          <div className="text-[10px] mono uppercase tracking-[0.14em] text-[var(--text-dim)] mb-2">Risk Score Rating</div>
          <div className="flex items-baseline gap-3">
            <RatingBadge rating={ev.rating} color={ev.ratingColor} coldStart={ev.coldStart} size="lg" />
            <div className="text-[28px] font-semibold mono">{ev.overallScore}<span className="text-[14px] text-[var(--text-dim)] font-normal">/100</span></div>
          </div>
          <div className="text-[11px] text-[var(--text-muted)] mt-1">{ev.actionTierLabel}</div>
        </div>
        <div>
          <div className="text-[10px] mono uppercase tracking-[0.14em] text-[var(--text-dim)] mb-2">Coverage</div>
          <CoverageMeter coverage={ev.coveragePct} tier={ev.confidenceTier} />
          <div className="text-[11px] text-[var(--text-muted)] mt-2">{ev.confidenceTier === "high" ? "High confidence" : ev.confidenceTier === "partial" ? "Partial coverage" : ev.confidenceTier === "low" ? "Low confidence" : "Insufficient"}</div>
        </div>
        <div>
          <div className="text-[10px] mono uppercase tracking-[0.14em] text-[var(--text-dim)] mb-2">Top Strength</div>
          {ev.drivers.positive[0] ? (
            <>
              <div className="text-[13px] font-medium">{ev.drivers.positive[0].subBucketName}</div>
              <div className="text-[11px] text-[var(--text-muted)] mt-0.5">+{ev.drivers.positive[0].contribution.toFixed(2)} contribution</div>
            </>
          ) : <div className="text-[12px] text-[var(--text-muted)]">—</div>}
        </div>
        <div>
          <div className="text-[10px] mono uppercase tracking-[0.14em] text-[var(--text-dim)] mb-2">Top Weakness</div>
          {ev.drivers.negative[0] ? (
            <>
              <div className="text-[13px] font-medium">{ev.drivers.negative[0].subBucketName}</div>
              <div className="text-[11px] text-[var(--danger)] mt-0.5">{ev.drivers.negative[0].contribution.toFixed(2)} contribution</div>
            </>
          ) : <div className="text-[12px] text-[var(--text-muted)]">—</div>}
        </div>
      </div>
    </div>
  );
}

function BucketCard({ b }: { b: BucketResult }) {
  return (
    <div className="card overflow-hidden">
      <div className="px-5 py-4 flex items-center justify-between border-b border-[var(--border)]">
        <div>
          <div className="text-[14px] font-semibold">{b.name}</div>
          <div className="text-[11px] mono text-[var(--text-muted)] mt-0.5">
            Bucket weight: {(b.weight * 100).toFixed(1)}% · Effective: {(b.effectiveWeight * 100).toFixed(1)}%
          </div>
        </div>
        <div className="text-right">
          <div className="text-[22px] font-semibold mono tracking-tight">{fmtScore(b.score)}</div>
          <div className="text-[10px] mono uppercase tracking-wider text-[var(--text-dim)]">bucket score</div>
        </div>
      </div>
      <table className="w-full text-[12px]">
        <thead>
          <tr className="text-[10px] mono uppercase tracking-wider text-[var(--text-dim)] text-left border-b border-[var(--border)]">
            <th className="px-5 py-2 font-medium">Sub-bucket</th>
            <th className="px-3 py-2 font-medium">Weight</th>
            <th className="px-3 py-2 font-medium">Raw input</th>
            <th className="px-3 py-2 font-medium">Sub-score</th>
            <th className="px-5 py-2 font-medium">Rubric explanation</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[var(--border)]">
          {b.subBuckets.map((s) => <SubRow key={s.id} s={s} />)}
        </tbody>
      </table>
    </div>
  );
}

function SubRow({ s }: { s: SubBucketResult }) {
  return (
    <tr className={s.available ? "" : "opacity-50"}>
      <td className="px-5 py-2.5">
        <div className="font-medium">{s.name}</div>
        <div className="text-[10px] mono uppercase tracking-wider text-[var(--text-dim)] mt-0.5">
          {s.direction === "higher_better" ? "↑ higher better" : "↓ lower better"}{s.unit ? ` · ${s.unit}` : ""}
        </div>
      </td>
      <td className="px-3 py-2.5 mono text-[11px] text-[var(--text-muted)]">{(s.weight * 100).toFixed(2)}%</td>
      <td className="px-3 py-2.5 mono">{fmtRawValue(s.rawValue, s.unit)}</td>
      <td className="px-3 py-2.5 mono">
        {s.subScore !== null ? (
          <span style={{ color: s.subScore >= 80 ? "var(--bucket-high)" : s.subScore >= 60 ? "var(--bucket-high-medium)" : s.subScore >= 40 ? "var(--bucket-medium)" : s.subScore >= 20 ? "var(--bucket-medium-low)" : "var(--bucket-low)" }}>{s.subScore}</span>
        ) : (
          <span className="text-[var(--text-dim)] text-[10px] uppercase tracking-wider">{s.reason === "cold_start" ? "cold-start" : "no data"}</span>
        )}
      </td>
      <td className="px-5 py-2.5 text-[11px] text-[var(--text-muted)]">{s.rubricExplanation}</td>
    </tr>
  );
}
