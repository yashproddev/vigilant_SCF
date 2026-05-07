"use client";
import { useEffect, useState } from "react";
import { IntegrationProvider } from "@/lib/types";
import { fmtDateTime } from "@/lib/format";

export default function IntegrationsClient({ initial }: { initial: IntegrationProvider[] }) {
  const [list, setList] = useState<IntegrationProvider[]>(initial);
  const [connecting, setConnecting] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState<string | null>(null);

  async function refresh() {
    const r = await fetch("/api/integrations").then((r) => r.json());
    setList(r);
  }

  async function connect(id: string) {
    setModalOpen(id);
    setConnecting(id);
    // Mock OAuth — fake delay
    await new Promise((r) => setTimeout(r, 1500));
    await fetch("/api/integrations", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ id, status: "connected" }),
    });
    await refresh();
    setConnecting(null);
    setTimeout(() => setModalOpen(null), 800);
  }

  async function disconnect(id: string) {
    if (!confirm("Disconnect this integration? Stored data is retained.")) return;
    await fetch("/api/integrations", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ id, status: "disconnected" }),
    });
    refresh();
  }

  const erps = list.filter((p) => p.kind === "erp");
  const crms = list.filter((p) => p.kind === "crm");

  return (
    <>
      <div className="card p-5 mb-5">
        <div className="flex items-center gap-3 mb-3">
          <div className="text-[12px] font-semibold text-[var(--info)]">ERP Systems</div>
          <div className="text-[10px] mono uppercase tracking-wider text-[var(--text-dim)]">Suppliers · Customers · Internal</div>
          <div className="flex-1" />
          <div className="text-[10px] mono uppercase tracking-wider text-[var(--text-muted)]">
            {erps.filter((p) => p.status === "connected").length}/{erps.length} connected
          </div>
        </div>
        <p className="text-[12px] text-[var(--text-muted)] mb-4">
          Connect your ERP to pull purchase orders, AP/AR ledgers, GST data, and document attachments.
          OAuth-based; data syncs continuously.
        </p>
        <div className="grid grid-cols-3 gap-3">
          {erps.map((p) => <ProviderCard key={p.id} p={p} onConnect={connect} onDisconnect={disconnect} />)}
        </div>
      </div>

      <div className="card p-5 mb-5">
        <div className="flex items-center gap-3 mb-3">
          <div className="text-[12px] font-semibold text-[var(--warn)]">CRM Systems</div>
          <div className="text-[10px] mono uppercase tracking-wider text-[var(--text-dim)]">Customer-side data</div>
          <div className="flex-1" />
          <div className="text-[10px] mono uppercase tracking-wider text-[var(--text-muted)]">
            {crms.filter((p) => p.status === "connected").length}/{crms.length} connected
          </div>
        </div>
        <p className="text-[12px] text-[var(--text-muted)] mb-4">
          Connect your CRM to pull customer interactions, support tickets, payment-intent signals, and credit
          history for downstream risk scoring.
        </p>
        <div className="grid grid-cols-3 gap-3">
          {crms.map((p) => <ProviderCard key={p.id} p={p} onConnect={connect} onDisconnect={disconnect} />)}
        </div>
      </div>

      {/* Mock OAuth Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center backdrop-blur-sm" onClick={() => !connecting && setModalOpen(null)}>
          <div className="card p-8 max-w-md w-full mx-4" onClick={(e) => e.stopPropagation()}>
            <div className="text-[10px] mono uppercase tracking-[0.18em] text-[var(--accent)] mb-3">
              {connecting ? "Authenticating…" : "✓ Connected"}
            </div>
            <h3 className="text-[20px] font-semibold tracking-tight">
              {list.find((p) => p.id === modalOpen)?.name}
            </h3>
            {connecting ? (
              <>
                <div className="mt-6 space-y-2.5">
                  {["Initiating OAuth handshake…", "Verifying credentials…", "Establishing data pipeline…"].map((s, i) => (
                    <div key={i} className="flex items-center gap-3 text-[12px]">
                      <div className="w-2 h-2 rounded-full bg-[var(--accent)] pulse-dot" />
                      <span>{s}</span>
                    </div>
                  ))}
                </div>
                <div className="mt-6 h-1 bg-[var(--bg-hover)] rounded overflow-hidden">
                  <div className="h-full bg-gradient-to-r from-[var(--accent)] to-[var(--info)] shimmer w-full" />
                </div>
              </>
            ) : (
              <>
                <p className="text-[13px] text-[var(--text-muted)] mt-4">
                  Connection established. First sync will run automatically and fetch the last 12 months of data.
                </p>
                <button onClick={() => setModalOpen(null)} className="mt-5 w-full px-4 py-2.5 bg-[var(--accent)] text-black rounded text-[13px] font-semibold">
                  Done
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
}

function ProviderCard({ p, onConnect, onDisconnect }: { p: IntegrationProvider; onConnect: (id: string) => void; onDisconnect: (id: string) => void }) {
  const connected = p.status === "connected";
  return (
    <div className={`border rounded-lg p-4 transition-colors ${connected ? "border-[var(--accent)]/40 bg-[var(--accent-dim)]/30" : "border-[var(--border)] bg-[var(--bg-elevated)]"}`}>
      <div className="flex items-start justify-between mb-2">
        <div>
          <div className="text-[13px] font-semibold">{p.name}</div>
          <div className="text-[10px] mono uppercase tracking-wider mt-0.5" style={{ color: connected ? "var(--accent)" : "var(--text-dim)" }}>
            {connected ? "● Connected" : "○ Not connected"}
          </div>
        </div>
      </div>
      {connected && p.lastSyncAt && (
        <div className="text-[10px] mono text-[var(--text-muted)] mb-2">
          Last sync · {fmtDateTime(p.lastSyncAt)}
        </div>
      )}
      <button
        onClick={() => connected ? onDisconnect(p.id) : onConnect(p.id)}
        className={`w-full mt-2 px-3 py-1.5 rounded text-[11px] font-semibold transition-colors ${
          connected
            ? "bg-transparent border border-[var(--border)] text-[var(--text-muted)] hover:bg-[var(--bg-hover)]"
            : "bg-[var(--accent)] text-black"
        }`}
      >
        {connected ? "Disconnect" : "Connect →"}
      </button>
    </div>
  );
}
