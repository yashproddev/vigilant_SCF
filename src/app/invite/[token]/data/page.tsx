"use client";
import { useState, use } from "react";
import { useRouter } from "next/navigation";

const TILES = [
  { scope: "bank_statements", label: "Bank Statements", required: true, desc: "Last 6 months, PDF or CSV", digilocker: false },
  { scope: "gst", label: "GST Filings", required: false, desc: "GSTR-1 / GSTR-3B last 12 months", digilocker: true },
  { scope: "mca", label: "MCA Filings", required: false, desc: "Annual return, charges (PDF)", digilocker: true },
  { scope: "other", label: "Other Documents", required: false, desc: "Vendor disclosures, audit reports", digilocker: false },
];

export default function DataUpload({ params }: { params: Promise<{ token: string }> }) {
  const { token } = use(params);
  const router = useRouter();
  const [uploaded, setUploaded] = useState<Record<string, string[]>>({});
  const [activeUploadingScope, setActiveUploadingScope] = useState<string | null>(null);
  const [digilockerConnecting, setDigilockerConnecting] = useState<string | null>(null);
  const [digilockerLinked, setDigilockerLinked] = useState<Record<string, boolean>>({});

  async function upload(scope: string, file: File) {
    setActiveUploadingScope(scope);
    const fd = new FormData();
    fd.append("token", token);
    fd.append("scope", scope);
    fd.append("file", file);
    const res = await fetch("/api/uploads", { method: "POST", body: fd });
    if (res.ok) {
      setUploaded((u) => ({ ...u, [scope]: [...(u[scope] ?? []), file.name] }));
    }
    setActiveUploadingScope(null);
  }

  async function connectDigilocker(scope: string) {
    setDigilockerConnecting(scope);
    await new Promise((r) => setTimeout(r, 1400));
    setDigilockerLinked((d) => ({ ...d, [scope]: true }));
    // Mark a synthetic "uploaded" entry so the tile shows progress
    setUploaded((u) => ({ ...u, [scope]: [...(u[scope] ?? []), `[DigiLocker] auto-fetched ${scope}.zip`] }));
    setDigilockerConnecting(null);
  }

  const requiredDone = TILES.filter((t) => t.required).every((t) => uploaded[t.scope]?.length);

  return (
    <div className="min-h-screen px-6 py-10 max-w-3xl mx-auto">
      <div className="text-[10px] mono uppercase tracking-[0.18em] text-[var(--text-dim)]">
        Step 2 of 3
      </div>
      <h1 className="text-[24px] font-semibold tracking-tight mt-2 mb-1">Upload your data</h1>
      <p className="text-[13px] text-[var(--text-muted)] mb-6">
        Connect via DigiLocker for instant verified pulls of GST and MCA, or upload files directly.
      </p>

      <div className="grid grid-cols-2 gap-4">
        {TILES.map((t) => {
          const filesUploaded = uploaded[t.scope] ?? [];
          const linked = !!digilockerLinked[t.scope];
          return (
            <div key={t.scope} className="card p-5">
              <div className="flex items-center justify-between mb-1">
                <div className="text-[14px] font-semibold">{t.label}</div>
                {t.required ? (
                  <span className="text-[10px] mono uppercase tracking-wider text-[var(--warn)]">Required</span>
                ) : (
                  <span className="text-[10px] mono uppercase tracking-wider text-[var(--text-dim)]">Optional</span>
                )}
              </div>
              <div className="text-[11px] text-[var(--text-muted)] mb-3">{t.desc}</div>

              {t.digilocker && (
                <button
                  disabled={linked || digilockerConnecting === t.scope}
                  onClick={() => connectDigilocker(t.scope)}
                  className={`w-full mb-2 px-3 py-2 rounded text-[12px] font-semibold transition-colors ${
                    linked
                      ? "bg-[var(--accent-dim)] text-[var(--accent)] border border-[var(--accent)]/30"
                      : "bg-[var(--info)]/15 text-[var(--info)] border border-[var(--info)]/30 hover:bg-[var(--info)]/25"
                  } disabled:opacity-50`}
                >
                  {digilockerConnecting === t.scope
                    ? "Connecting to DigiLocker…"
                    : linked
                    ? "✓ Linked via DigiLocker"
                    : "🔗 Connect via DigiLocker"}
                </button>
              )}

              <label className="block w-full">
                <input
                  type="file"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) upload(t.scope, f);
                  }}
                />
                <div className="border border-dashed border-[var(--border-strong)] rounded p-4 text-center text-[12px] text-[var(--text-muted)] hover:bg-[var(--bg-hover)]/40 cursor-pointer">
                  {activeUploadingScope === t.scope ? "Uploading…" : "Or click to upload manually"}
                </div>
              </label>

              {filesUploaded.length > 0 && (
                <div className="mt-3 space-y-1 pt-3 border-t border-[var(--border)]">
                  {filesUploaded.map((fn) => (
                    <div key={fn} className="text-[11px] mono flex items-center gap-1.5">
                      <span className="text-[var(--accent)]">✓</span>
                      <span className="truncate">{fn}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <button
        disabled={!requiredDone}
        onClick={() => router.push(`/invite/${token}/done`)}
        className="mt-6 w-full py-3 bg-[var(--accent)] text-black rounded font-semibold text-[13px] disabled:opacity-50"
      >
        Submit for evaluation →
      </button>
      {!requiredDone && (
        <div className="text-[11px] text-[var(--text-muted)] mt-2 text-center">
          Upload bank statements (required) to proceed. Other categories are optional but improve evaluation accuracy.
        </div>
      )}
    </div>
  );
}
