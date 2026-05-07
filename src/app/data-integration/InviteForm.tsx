"use client";
import { useState } from "react";
import Link from "next/link";

export default function InviteForm() {
  const [form, setForm] = useState({
    legalName: "",
    type: "supplier" as "supplier" | "customer",
    sector: "",
    region: "",
    pan: "",
    gstin: "",
    cin: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<{ id: string; token: string; url: string } | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/counterparties", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(form),
      });
      if (!res.ok) throw new Error(await res.text());
      const data = await res.json();
      const url = `${window.location.origin}/invite/${data.token}`;
      setResult({ id: data.id, token: data.token, url });
    } catch (e: unknown) {
      setError((e as Error).message ?? "Failed");
    } finally {
      setSubmitting(false);
    }
  }

  if (result) {
    return (
      <div className="card p-6">
        <div className="text-[10px] mono uppercase tracking-[0.14em] text-[var(--accent)] mb-2">✓ Invite generated</div>
        <h3 className="text-[18px] font-semibold tracking-tight mb-4">Share this link with the counterparty</h3>
        <div className="bg-[var(--bg-elevated)] border border-[var(--border)] rounded p-3 mono text-[12px] break-all">
          {result.url}
        </div>
        <button onClick={() => navigator.clipboard.writeText(result.url)} className="mt-4 px-4 py-2 bg-[var(--accent)] text-black rounded text-[12px] font-semibold">
          Copy URL
        </button>
        <div className="mt-6 flex gap-3">
          <Link href={`/dashboard?cp=${result.id}`} className="text-[12px] text-[var(--accent)]">View in Dashboard →</Link>
          <button onClick={() => { setResult(null); setForm({ legalName: "", type: "supplier", sector: "", region: "", pan: "", gstin: "", cin: "" }); }} className="text-[12px] text-[var(--text-muted)]">+ Invite another</button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="card p-6 space-y-4">
      <Field label="Legal name *" value={form.legalName} onChange={(v) => setForm({ ...form, legalName: v })} required />
      <div>
        <Label label="Type *" />
        <div className="flex gap-2 mt-1">
          <TypePill active={form.type === "supplier"} onClick={() => setForm({ ...form, type: "supplier" })} label="↑ Supplier" />
          <TypePill active={form.type === "customer"} onClick={() => setForm({ ...form, type: "customer" })} label="↓ Customer" />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Sector" value={form.sector} onChange={(v) => setForm({ ...form, sector: v })} />
        <Field label="Region" value={form.region} onChange={(v) => setForm({ ...form, region: v })} />
      </div>
      <div className="grid grid-cols-3 gap-3">
        <Field label="PAN" value={form.pan} onChange={(v) => setForm({ ...form, pan: v.toUpperCase() })} mono />
        <Field label="GSTIN" value={form.gstin} onChange={(v) => setForm({ ...form, gstin: v.toUpperCase() })} mono />
        <Field label="CIN" value={form.cin} onChange={(v) => setForm({ ...form, cin: v.toUpperCase() })} mono />
      </div>
      {error && <div className="text-[12px] text-[var(--danger)]">{error}</div>}
      <button type="submit" disabled={submitting || !form.legalName} className="w-full py-2.5 bg-[var(--accent)] text-black rounded font-semibold text-[13px] disabled:opacity-50">
        {submitting ? "Generating…" : "Generate Invite Link"}
      </button>
    </form>
  );
}

function Label({ label }: { label: string }) {
  return <div className="text-[10px] mono uppercase tracking-[0.14em] text-[var(--text-dim)]">{label}</div>;
}
function Field({ label, value, onChange, required, mono }: { label: string; value: string; onChange: (v: string) => void; required?: boolean; mono?: boolean; }) {
  return (
    <div>
      <Label label={label} />
      <input value={value} onChange={(e) => onChange(e.target.value)} required={required} className={`w-full mt-1 bg-[var(--bg-elevated)] border border-[var(--border)] rounded px-3 py-2 text-[13px] focus:outline-none focus:border-[var(--accent)] ${mono ? "mono" : ""}`} />
    </div>
  );
}
function TypePill({ active, onClick, label }: { active: boolean; onClick: () => void; label: string }) {
  return (
    <button type="button" onClick={onClick} className={`px-4 py-2 rounded text-[12px] mono uppercase tracking-wider transition-colors ${active ? "bg-[var(--accent-dim)] text-[var(--accent)] border border-[var(--accent)]/40" : "bg-[var(--bg-elevated)] border border-[var(--border)] text-[var(--text-muted)]"}`}>
      {label}
    </button>
  );
}
