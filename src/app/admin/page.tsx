import { CURRENT_USER } from "@/lib/session";

export default function Admin() {
  return (
    <div className="px-10 py-10 max-w-3xl">
      <div className="text-[11px] mono uppercase tracking-[0.18em] text-[var(--text-dim)] mb-2">Admin</div>
      <h1 className="text-[28px] font-semibold tracking-tight">Workspace</h1>

      <div className="card p-5 mt-6">
        <div className="text-[10px] mono uppercase tracking-[0.14em] text-[var(--text-dim)] mb-3">
          Current User
        </div>
        <div className="space-y-1 text-[13px]">
          <Row label="Name" v={CURRENT_USER.name} />
          <Row label="Role" v={CURRENT_USER.role} />
          <Row label="Email" v={CURRENT_USER.email} />
          <Row label="Organization" v={CURRENT_USER.organization} />
        </div>
      </div>

      <div className="card p-5 mt-4">
        <div className="text-[10px] mono uppercase tracking-[0.14em] text-[var(--text-dim)] mb-3">
          V1 Scope Notes
        </div>
        <ul className="text-[12px] text-[var(--text-muted)] space-y-1.5 list-disc pl-5">
          <li>Single hardcoded analyst — no auth, no RBAC.</li>
          <li>Single anchor (Vigilant) — no multi-tenancy.</li>
          <li>Bank statements: real upload; numeric inputs (DSO, etc.) seeded manually.</li>
          <li>GST / MCA / ERP / News / Bureau — placeholders or seeded data.</li>
          <li>Point-in-time scoring; no continuous monitoring or alerts.</li>
          <li>Chatbot widget: representational only.</li>
        </ul>
      </div>
    </div>
  );
}

function Row({ label, v }: { label: string; v: string }) {
  return (
    <div className="flex justify-between"><span className="text-[var(--text-muted)]">{label}</span><span className="mono">{v}</span></div>
  );
}
