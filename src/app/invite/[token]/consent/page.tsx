"use client";
import { useState, use } from "react";
import { useRouter } from "next/navigation";

const SCOPES = [
  { id: "bank_statements", label: "Bank Statements", desc: "Used for cash-flow & DSO analysis" },
  { id: "gst", label: "GST filings (GSTR-1, GSTR-3B)", desc: "Used for compliance scoring" },
  { id: "mca", label: "MCA filings (Annual Return, charges)", desc: "Used for governance & compliance" },
  { id: "behavioral", label: "Internal behavioural data (TAT, disputes)", desc: "Used for relationship scoring" },
  { id: "other", label: "Other supporting documents", desc: "Vendor disclosures, audit reports" },
];

export default function ConsentPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = use(params);
  const router = useRouter();
  const [selected, setSelected] = useState<string[]>(["bank_statements", "gst", "mca"]);
  const [name, setName] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const consentText = `I, ${name || "[Authorised Signatory]"}, on behalf of the named counterparty, grant Vigilant consent to access and process the selected data scopes for the purpose of risk evaluation under the Vigilant framework. This consent is valid for 12 months from the date below and is revocable in writing.`;

  async function submit() {
    setSubmitting(true);
    const res = await fetch("/api/consents", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ token, scopes: selected, signatureName: name, consentText }),
    });
    if (res.ok) router.push(`/invite/${token}/data`);
    setSubmitting(false);
  }

  return (
    <div className="min-h-screen px-6 py-10 max-w-2xl mx-auto">
      <div className="text-[10px] mono uppercase tracking-[0.18em] text-[var(--text-dim)]">
        Step 1 of 3
      </div>
      <h1 className="text-[24px] font-semibold tracking-tight mt-2 mb-1">Data sharing consent</h1>
      <p className="text-[13px] text-[var(--text-muted)] mb-6">
        Select the data scopes you&apos;re willing to share. You can revoke this consent at any time.
      </p>

      <div className="card p-5 space-y-3">
        {SCOPES.map((s) => (
          <label key={s.id} className="flex items-start gap-3 cursor-pointer hover:bg-[var(--bg-hover)]/40 -mx-2 px-2 py-2 rounded">
            <input
              type="checkbox"
              checked={selected.includes(s.id)}
              onChange={(e) => {
                setSelected(e.target.checked ? [...selected, s.id] : selected.filter((x) => x !== s.id));
              }}
              className="mt-1 accent-[var(--accent)]"
            />
            <div>
              <div className="text-[13px] font-medium">{s.label}</div>
              <div className="text-[11px] text-[var(--text-muted)]">{s.desc}</div>
            </div>
          </label>
        ))}
      </div>

      <div className="card p-5 mt-4">
        <div className="text-[10px] mono uppercase tracking-[0.14em] text-[var(--text-dim)] mb-3">
          Consent Text
        </div>
        <p className="text-[12px] text-[var(--text-muted)] leading-relaxed">{consentText}</p>
        <div className="mt-4">
          <div className="text-[10px] mono uppercase tracking-[0.14em] text-[var(--text-dim)]">
            Authorised signatory name
          </div>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Type your full name"
            className="w-full mt-1 bg-[var(--bg-elevated)] border border-[var(--border)] rounded px-3 py-2 text-[13px] focus:outline-none focus:border-[var(--accent)]"
          />
        </div>
      </div>

      <button
        disabled={!name || selected.length === 0 || submitting}
        onClick={submit}
        className="mt-5 w-full py-3 bg-[var(--accent)] text-black rounded font-semibold text-[13px] disabled:opacity-50"
      >
        {submitting ? "Recording consent…" : "I consent → Continue to data upload"}
      </button>
    </div>
  );
}
