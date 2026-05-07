export default function Done() {
  return (
    <div className="min-h-screen flex items-center justify-center px-6">
      <div className="text-center max-w-md">
        <div className="w-14 h-14 mx-auto mb-5 rounded-full bg-[var(--accent-dim)] flex items-center justify-center">
          <span className="text-[24px] text-[var(--accent)]">✓</span>
        </div>
        <h1 className="text-[24px] font-semibold tracking-tight">Submitted</h1>
        <p className="text-[13px] text-[var(--text-muted)] mt-2">
          Your data has been submitted to Vigilant for risk evaluation. You&apos;ll receive a copy
          of the assessment if requested.
        </p>
        <p className="text-[11px] mono uppercase tracking-wider text-[var(--text-dim)] mt-6">
          You can close this window.
        </p>
      </div>
    </div>
  );
}
