import Link from "next/link";
import { listCounterparties, getCounterparty, getLatestEvaluation } from "@/lib/storage";
import EvaluationClient from "./EvaluationClient";

export const dynamic = "force-dynamic";

export default async function EvaluationPage({
  searchParams,
}: {
  searchParams: Promise<{ cp?: string }>;
}) {
  const sp = await searchParams;
  if (!sp.cp) return <EmptyState />;
  const cp = getCounterparty(sp.cp);
  if (!cp) return <EmptyState message="Counterparty not found." />;
  const evaluation = getLatestEvaluation(cp.id);
  return <EvaluationClient counterparty={cp} evaluation={evaluation} />;
}

function EmptyState({ message }: { message?: string }) {
  const all = listCounterparties();
  return (
    <div className="px-10 py-10 max-w-3xl">
      <div className="text-[11px] mono uppercase tracking-[0.18em] text-[var(--text-dim)] mb-2">Evaluation</div>
      <h1 className="text-[28px] font-semibold tracking-tight">Select a counterparty</h1>
      <p className="text-[13px] text-[var(--text-muted)] mt-1.5 mb-6">
        {message ?? "Pick a counterparty from the Dashboard to run or view its evaluation."}
      </p>
      <div className="card p-5">
        <div className="text-[10px] mono uppercase tracking-wider text-[var(--text-dim)] mb-3">Quick pick</div>
        <div className="space-y-1.5">
          {all.map((c) => (
            <Link key={c.id} href={`/evaluation?cp=${c.id}`} className="flex justify-between text-[13px] py-2 px-3 rounded hover:bg-[var(--bg-hover)]">
              <span>{c.legalName}</span>
              <span className="text-[var(--text-muted)] text-[11px] mono uppercase tracking-wider">{c.type} · {c.status}</span>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
