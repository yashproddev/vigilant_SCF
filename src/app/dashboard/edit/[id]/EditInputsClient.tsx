"use client";
import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Counterparty, Framework, CommercialSupplier, CommercialCustomer } from "@/lib/types";

export default function EditInputsClient({ counterparty, framework }: { counterparty: Counterparty; framework: Framework }) {
  const [inputs, setInputs] = useState<Record<string, string>>(() => {
    const o: Record<string, string> = {};
    for (const b of framework.buckets)
      for (const sb of b.subBuckets) {
        const v = counterparty.inputs[sb.id];
        o[sb.id] = v === null || v === undefined ? "" : String(v);
      }
    return o;
  });

  const [supplierComm, setSupplierComm] = useState<CommercialSupplier>(
    counterparty.commercialSupplier ?? {
      currentAP: 0,
      trailing12MonthSpend: 0,
      paymentTermsDays: 30,
      spendBreakdown: [],
    },
  );

  const [customerComm, setCustomerComm] = useState<CommercialCustomer>(
    counterparty.commercialCustomer ?? {
      currentAR: 0,
      creditLimit: 0,
      creditUsed: 0,
      daysCreditOutstanding: 0,
      paymentTermsDays: 30,
    },
  );

  const [saving, setSaving] = useState(false);
  const router = useRouter();

  async function save() {
    setSaving(true);
    const parsed: Record<string, number | string | null> = {};
    for (const [k, v] of Object.entries(inputs)) {
      if (v === "") parsed[k] = null;
      else if (!isNaN(Number(v))) parsed[k] = Number(v);
      else parsed[k] = v;
    }
    const body: {
      inputs: Record<string, number | string | null>;
      commercialSupplier?: CommercialSupplier;
      commercialCustomer?: CommercialCustomer;
    } = { inputs: parsed };
    if (counterparty.type === "supplier") body.commercialSupplier = supplierComm;
    else body.commercialCustomer = customerComm;

    await fetch(`/api/counterparties/${counterparty.id}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });
    await fetch(`/api/counterparties/${counterparty.id}/evaluate`, { method: "POST" });
    router.push(`/dashboard?cp=${counterparty.id}`);
    router.refresh();
  }

  return (
    <div className="px-10 py-8 max-w-5xl">
      <Link href={`/dashboard?cp=${counterparty.id}`} className="text-[11px] mono uppercase tracking-wider text-[var(--text-dim)] mb-3 inline-block">
        ← Dashboard
      </Link>
      <h1 className="text-[24px] font-semibold tracking-tight">Edit Inputs · {counterparty.legalName}</h1>
      <p className="text-[13px] text-[var(--text-muted)] mt-1 mb-6">
        Modify any sub-bucket value or commercial relationship metric. Saving will re-run the evaluation.
      </p>

      {/* Commercial Relationship card first — most likely to edit */}
      <div className="card p-5 mb-4 border-[var(--accent)]/30">
        <div className="text-[13px] font-semibold mb-1">
          Commercial Relationship · {counterparty.type === "supplier" ? "Supplier" : "Customer"}
        </div>
        <div className="text-[10px] mono uppercase tracking-wider text-[var(--text-dim)] mb-3">
          Informational metrics — not used in risk scoring, but shown on Dashboard, Results, and PDF report
        </div>

        {counterparty.type === "supplier" ? (
          <div className="grid grid-cols-3 gap-3">
            <NumField label="Current AP (₹)" value={supplierComm.currentAP} onChange={(n) => setSupplierComm({ ...supplierComm, currentAP: n })} />
            <NumField label="T12M Spend (₹)" value={supplierComm.trailing12MonthSpend} onChange={(n) => setSupplierComm({ ...supplierComm, trailing12MonthSpend: n })} />
            <NumField label="Payment Terms (days)" value={supplierComm.paymentTermsDays} onChange={(n) => setSupplierComm({ ...supplierComm, paymentTermsDays: n })} />
            <div className="col-span-3 mt-2 text-[10px] mono uppercase tracking-wider text-[var(--text-dim)]">
              Spend breakdown ({supplierComm.spendBreakdown.length} categories) — edit via JSON below
            </div>
            <textarea
              value={JSON.stringify(supplierComm.spendBreakdown, null, 2)}
              onChange={(e) => {
                try {
                  const arr = JSON.parse(e.target.value);
                  if (Array.isArray(arr)) setSupplierComm({ ...supplierComm, spendBreakdown: arr });
                } catch { /* ignore */ }
              }}
              className="col-span-3 w-full bg-[var(--bg-elevated)] border border-[var(--border)] rounded px-2 py-2 text-[11px] mono focus:outline-none focus:border-[var(--accent)] h-32"
            />
          </div>
        ) : (
          <div className="grid grid-cols-3 gap-3">
            <NumField label="Credit Limit (₹)" value={customerComm.creditLimit} onChange={(n) => setCustomerComm({ ...customerComm, creditLimit: n })} />
            <NumField label="Credit Used (₹)" value={customerComm.creditUsed} onChange={(n) => setCustomerComm({ ...customerComm, creditUsed: n })} />
            <NumField label="Current AR (₹)" value={customerComm.currentAR} onChange={(n) => setCustomerComm({ ...customerComm, currentAR: n })} />
            <NumField label="Days Credit Outstanding" value={customerComm.daysCreditOutstanding} onChange={(n) => setCustomerComm({ ...customerComm, daysCreditOutstanding: n })} />
            <NumField label="Payment Terms (days)" value={customerComm.paymentTermsDays} onChange={(n) => setCustomerComm({ ...customerComm, paymentTermsDays: n })} />
          </div>
        )}
      </div>

      <div className="text-[11px] mono uppercase tracking-wider text-[var(--text-dim)] mb-2 mt-6">
        Risk Scoring Inputs
      </div>
      <div className="space-y-4">
        {framework.buckets.map((b) => (
          <div key={b.id} className="card p-5">
            <div className="text-[13px] font-semibold mb-1">{b.name}</div>
            <div className="text-[10px] mono uppercase tracking-wider text-[var(--text-dim)] mb-3">
              Bucket weight {(b.weight * 100).toFixed(1)}%
            </div>
            <div className="grid grid-cols-2 gap-3">
              {b.subBuckets.map((sb) => (
                <div key={sb.id}>
                  <div className="text-[11px] mono uppercase tracking-wider text-[var(--text-dim)]">
                    {sb.name} · {sb.unit}
                  </div>
                  <input
                    value={inputs[sb.id]}
                    onChange={(e) => setInputs({ ...inputs, [sb.id]: e.target.value })}
                    placeholder="n/a"
                    className="w-full mt-1 bg-[var(--bg-elevated)] border border-[var(--border)] rounded px-2 py-1.5 text-[12px] mono focus:outline-none focus:border-[var(--accent)]"
                  />
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      <div className="mt-6 flex gap-3">
        <button onClick={save} disabled={saving} className="px-5 py-2.5 bg-[var(--accent)] text-black rounded font-semibold text-[13px] disabled:opacity-50">
          {saving ? "Saving & Re-scoring…" : "Save & Re-Score"}
        </button>
        <Link href={`/dashboard?cp=${counterparty.id}`} className="px-5 py-2.5 bg-[var(--bg-elevated)] border border-[var(--border)] rounded text-[13px] text-[var(--text-muted)]">
          Cancel
        </Link>
      </div>
    </div>
  );
}

function NumField({ label, value, onChange }: { label: string; value: number; onChange: (n: number) => void }) {
  return (
    <div>
      <div className="text-[11px] mono uppercase tracking-wider text-[var(--text-dim)]">{label}</div>
      <input
        type="number"
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full mt-1 bg-[var(--bg-elevated)] border border-[var(--border)] rounded px-2 py-1.5 text-[12px] mono focus:outline-none focus:border-[var(--accent)]"
      />
    </div>
  );
}
