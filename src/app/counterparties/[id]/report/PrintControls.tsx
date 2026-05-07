"use client";
import Link from "next/link";
import { useParams } from "next/navigation";

export default function PrintControls() {
  const params = useParams();
  const id = params.id as string;
  return (
    <div className="no-print sticky top-0 z-50 bg-[var(--bg-elevated)] border-b border-[var(--border)] px-6 py-3 flex items-center gap-4">
      <Link href={`/results?cp=${id}`} className="text-[11px] mono uppercase tracking-wider text-[var(--text-muted)] hover:text-[var(--text)]">
        ← Back to results
      </Link>
      <div className="text-[11px] mono uppercase tracking-wider text-[var(--text-dim)]">
        Vigilant · Print Preview
      </div>
      <div className="flex-1" />
      <button
        onClick={() => window.print()}
        className="px-4 py-2 bg-[var(--accent)] text-black rounded text-[12px] font-semibold"
      >
        Print / Save as PDF
      </button>
    </div>
  );
}
