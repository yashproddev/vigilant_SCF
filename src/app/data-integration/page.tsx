import { listIntegrations } from "@/lib/storage";
import IntegrationsClient from "./IntegrationsClient";
import InviteForm from "./InviteForm";

export const dynamic = "force-dynamic";

export default function DataIntegration() {
  const integrations = listIntegrations();
  return (
    <div className="px-10 py-10 max-w-6xl">
      <div className="text-[11px] mono uppercase tracking-[0.18em] text-[var(--text-dim)] mb-2">
        Data Integration
      </div>
      <h1 className="text-[28px] font-semibold tracking-tight">Connect data sources & invite counterparties</h1>
      <p className="text-[14px] text-[var(--text-muted)] mt-1.5 mb-8 max-w-3xl">
        Connect your ERP and CRM systems for continuous data sync. For one-off counterparty data (bank
        statements, GST, MCA) generate an invite link and the counterparty uploads on their side.
      </p>

      <IntegrationsClient initial={integrations} />

      <div className="mt-8 mb-3">
        <div className="text-[11px] mono uppercase tracking-[0.18em] text-[var(--text-dim)] mb-2">
          Invite a Counterparty
        </div>
        <h2 className="text-[20px] font-semibold tracking-tight">One-off document collection via invite link</h2>
      </div>
      <InviteForm />
    </div>
  );
}
