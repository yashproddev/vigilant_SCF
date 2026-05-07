import { getInvite, getCounterparty } from "@/lib/storage";
import { notFound } from "next/navigation";
import Link from "next/link";

export const dynamic = "force-dynamic";

export default async function InviteLanding({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const invite = getInvite(token);
  if (!invite) notFound();
  const cp = getCounterparty(invite.counterpartyId);
  if (!cp) notFound();

  return (
    <div className="min-h-screen flex items-center justify-center px-6">
      <div className="max-w-xl w-full">
        <div className="text-center mb-8">
          <div className="text-[10px] mono uppercase tracking-[0.18em] text-[var(--text-dim)]">
            Vigilant · Counterparty Portal
          </div>
          <h1 className="text-[28px] font-semibold tracking-tight mt-2">
            You&apos;ve been invited by Vigilant
          </h1>
          <p className="text-[14px] text-[var(--text-muted)] mt-2 max-w-md mx-auto">
            Vigilant wants to evaluate {cp.legalName} for{" "}
            {cp.type === "supplier" ? "supplier risk" : "customer credit risk"}. To proceed, please grant
            consent for the data you&apos;re willing to share, then upload the relevant documents.
          </p>
        </div>

        <div className="card p-6 space-y-4">
          <Step n={1} label="Review what data will be shared and grant consent" />
          <Step n={2} label="Upload documents (bank statements, GST, MCA, etc.)" />
          <Step n={3} label="Submit — your evaluation is then prepared by the anchor" />
        </div>

        <div className="mt-6 flex justify-center">
          <Link
            href={`/invite/${token}/consent`}
            className="px-6 py-3 bg-[var(--accent)] text-black rounded font-semibold text-[13px]"
          >
            Begin →
          </Link>
        </div>

        <div className="mt-8 text-center text-[10px] mono uppercase tracking-wider text-[var(--text-dim)]">
          DPDP-aligned · Consent revocable · Data scope: minimal
        </div>
      </div>
    </div>
  );
}

function Step({ n, label }: { n: number; label: string }) {
  return (
    <div className="flex items-center gap-4">
      <div className="w-8 h-8 rounded-full bg-[var(--bg-hover)] flex items-center justify-center mono text-[12px] font-semibold text-[var(--accent)]">
        {n}
      </div>
      <div className="text-[13px]">{label}</div>
    </div>
  );
}
