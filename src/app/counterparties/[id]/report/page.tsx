import { getCounterparty, getLatestEvaluation, listConsentsFor, listUploads } from "@/lib/storage";
import { loadRatingScale } from "@/lib/framework";
import { notFound } from "next/navigation";
import { fmtDate, fmtDateTime, fmtRawValue, fmtScore, fmtINR } from "@/lib/format";
import { RatingBadge } from "@/components/RatingBadge";
import PrintControls from "./PrintControls";

export const dynamic = "force-dynamic";

export default async function ReportPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const cp = getCounterparty(id);
  if (!cp) notFound();
  const ev = getLatestEvaluation(id);
  const consents = listConsentsFor(id);
  const uploads = listUploads(id);
  const scale = loadRatingScale();

  if (!ev) {
    return <div className="p-10 text-center">No evaluation available to report.</div>;
  }

  const tier = scale.actionTiers[ev.actionTier];

  return (
    <div className="bg-white text-black min-h-screen">
      <PrintControls />
      <div className="max-w-[820px] mx-auto px-12 py-10">
        {/* Cover */}
        <div className="print-page mb-10 pb-6 border-b border-gray-300">
          <div className="text-[10px] mono uppercase tracking-[0.2em] text-gray-500 mb-3">
            Vigilant · Risk Evaluation Report
          </div>
          <h1 className="text-[34px] font-semibold tracking-tight">{cp.legalName}</h1>
          <div className="mt-1 text-[13px] text-gray-700">
            {cp.type === "supplier" ? "Supplier · Upstream counterparty" : "Customer · Downstream counterparty"}
            {cp.sector ? ` · ${cp.sector}` : ""}
            {cp.region ? ` · ${cp.region}` : ""}
          </div>
          <div className="mt-1 text-[12px] mono text-gray-600">
            CIN: {cp.cin ?? "—"} · GSTIN: {cp.gstin ?? "—"} · PAN: {cp.pan ?? "—"}
          </div>

          <div className="mt-8 grid grid-cols-3 gap-6">
            <Box label="Risk Score Rating">
              <div className="flex items-baseline gap-3">
                <RatingBadge rating={ev.rating} color={ev.ratingColor} coldStart={ev.coldStart} size="lg" />
                <div className="text-[28px] font-semibold mono">{ev.overallScore}<span className="text-[14px] text-gray-500 font-normal">/100</span></div>
              </div>
              <div className="text-[11px] mt-1 text-gray-700">{tier.label}</div>
            </Box>
            <Box label="Coverage">
              <div className="text-[28px] font-semibold mono">{(ev.coveragePct * 100).toFixed(0)}%</div>
              <div className="text-[11px] mt-1 text-gray-700">
                {scale.confidenceTiers.find((t) => t.id === ev.confidenceTier)?.label}
              </div>
            </Box>
            <Box label="Evaluated">
              <div className="text-[14px] mono">{fmtDateTime(ev.evaluatedAt)}</div>
              <div className="text-[11px] mt-1 text-gray-700 mono">Framework: {ev.framework}</div>
            </Box>
          </div>

          <div className="mt-8 text-[11px] mono uppercase tracking-wider text-gray-500">
            Report generated {fmtDateTime(new Date().toISOString())} · Prepared for Vigilant
          </div>
        </div>

        {/* Executive Summary */}
        <Section title="1. Executive Summary">
          <p className="text-[13px] leading-relaxed mb-3">
            <span className="font-semibold">{cp.legalName}</span> has been assigned a Risk Score Rating of{" "}
            <span className="font-semibold mono">{ev.rating}</span>{ev.coldStart ? " (cold-start)" : ""}{" "}
            ({ev.overallScore}/100), placing it in the <span className="font-semibold">{tier.label}</span> tier.
            {" "}{tier.summary}
          </p>
          <p className="text-[13px] leading-relaxed mb-3">
            The evaluation was performed against the <span className="mono">{ev.framework}</span> framework
            with a data coverage of {(ev.coveragePct * 100).toFixed(0)}%
            ({scale.confidenceTiers.find((t) => t.id === ev.confidenceTier)?.label}). Score reliability is
            commensurate with this coverage; data gaps are listed in Section 7.
          </p>
        </Section>

        {/* Drivers */}
        <Section title="2. Top Risk Drivers">
          <div className="grid grid-cols-2 gap-6">
            <div>
              <div className="text-[11px] mono uppercase tracking-wider mb-2 font-semibold" style={{ color: "#065f46" }}>Strengths</div>
              {ev.drivers.positive.length === 0 ? (
                <div className="text-[12px] text-gray-600">None notable</div>
              ) : ev.drivers.positive.map((d) => (
                <div key={d.subBucketId} className="mb-3">
                  <div className="text-[12px] font-semibold">{d.subBucketName}</div>
                  <div className="text-[11px] text-gray-600">
                    {d.bucketName} · sub-score {d.subScore}/100 · contribution +{d.contribution.toFixed(2)}
                  </div>
                </div>
              ))}
            </div>
            <div>
              <div className="text-[11px] mono uppercase tracking-wider mb-2 font-semibold" style={{ color: "#991b1b" }}>Weaknesses</div>
              {ev.drivers.negative.length === 0 ? (
                <div className="text-[12px] text-gray-600">None notable</div>
              ) : ev.drivers.negative.map((d) => (
                <div key={d.subBucketId} className="mb-3">
                  <div className="text-[12px] font-semibold">{d.subBucketName}</div>
                  <div className="text-[11px] text-gray-600">
                    {d.bucketName} · sub-score {d.subScore}/100 · contribution {d.contribution.toFixed(2)}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </Section>

        {/* Commercial Relationship */}
        {(cp.commercialSupplier || cp.commercialCustomer) && (
          <Section title="3. Commercial Relationship">
            {cp.type === "supplier" && cp.commercialSupplier ? (
              <>
                <div className="grid grid-cols-3 gap-4 mb-4">
                  <Box label="Current AP">
                    <div className="text-[18px] font-semibold mono">{fmtINR(cp.commercialSupplier.currentAP)}</div>
                  </Box>
                  <Box label="T12M Spend">
                    <div className="text-[18px] font-semibold mono">{fmtINR(cp.commercialSupplier.trailing12MonthSpend)}</div>
                  </Box>
                  <Box label="Payment Terms">
                    <div className="text-[18px] font-semibold mono">{cp.commercialSupplier.paymentTermsDays} days</div>
                  </Box>
                </div>
                <div className="text-[11px] uppercase tracking-wider text-gray-600 font-semibold mb-2">Spend Breakdown</div>
                <table className="w-full text-[11px] border-collapse">
                  <thead>
                    <tr className="border-b border-gray-400 text-left">
                      <th className="py-1 font-semibold">Category</th>
                      <th className="py-1 font-semibold">Department</th>
                      <th className="py-1 font-semibold text-right">Amount</th>
                      <th className="py-1 font-semibold text-right">Share</th>
                    </tr>
                  </thead>
                  <tbody>
                    {cp.commercialSupplier.spendBreakdown.map((s, i) => {
                      const total = cp.commercialSupplier!.spendBreakdown.reduce((a, b) => a + b.amount, 0);
                      const pct = total > 0 ? (s.amount / total) * 100 : 0;
                      return (
                        <tr key={i} className="border-b border-gray-200">
                          <td className="py-1">{s.category}</td>
                          <td className="py-1 text-gray-600">{s.department ?? "—"}</td>
                          <td className="py-1 mono text-right">{fmtINR(s.amount)}</td>
                          <td className="py-1 mono text-right">{pct.toFixed(0)}%</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </>
            ) : cp.type === "customer" && cp.commercialCustomer ? (
              <div className="grid grid-cols-2 gap-4">
                <Box label="Credit Limit"><div className="text-[18px] font-semibold mono">{fmtINR(cp.commercialCustomer.creditLimit)}</div></Box>
                <Box label="Currently Used">
                  <div className="text-[18px] font-semibold mono">{fmtINR(cp.commercialCustomer.creditUsed)}</div>
                  <div className="text-[10px] mono text-gray-600">{cp.commercialCustomer.creditLimit > 0 ? ((cp.commercialCustomer.creditUsed / cp.commercialCustomer.creditLimit) * 100).toFixed(0) : 0}% utilization</div>
                </Box>
                <Box label="Current AR"><div className="text-[18px] font-semibold mono">{fmtINR(cp.commercialCustomer.currentAR)}</div></Box>
                <Box label="DCO vs Terms">
                  <div className="text-[18px] font-semibold mono">{cp.commercialCustomer.daysCreditOutstanding} d</div>
                  <div className="text-[10px] mono text-gray-600">vs. {cp.commercialCustomer.paymentTermsDays}d contractual</div>
                </Box>
              </div>
            ) : null}
          </Section>
        )}

        {/* Recommended Actions */}
        <Section title="4. Recommended Actions">
          <ul className="space-y-2">
            {ev.recommendations.map((r, i) => (
              <li key={i} className="text-[13px] flex gap-3">
                <span className="font-semibold">{i + 1}.</span>
                <span>{r}</span>
              </li>
            ))}
          </ul>
        </Section>

        {/* Bucket-level breakdown */}
        <Section title="5. Bucket-level Breakdown">
          <table className="w-full text-[12px] border-collapse">
            <thead>
              <tr className="border-b border-gray-400 text-left">
                <th className="py-2 font-semibold">Bucket</th>
                <th className="py-2 font-semibold">Weight</th>
                <th className="py-2 font-semibold">Effective</th>
                <th className="py-2 font-semibold text-right">Score</th>
              </tr>
            </thead>
            <tbody>
              {ev.buckets.map((b) => (
                <tr key={b.id} className="border-b border-gray-200">
                  <td className="py-2">{b.name}</td>
                  <td className="py-2 mono">{(b.weight * 100).toFixed(1)}%</td>
                  <td className="py-2 mono">{(b.effectiveWeight * 100).toFixed(1)}%</td>
                  <td className="py-2 mono text-right font-semibold">{fmtScore(b.score)}</td>
                </tr>
              ))}
              <tr className="border-t-2 border-gray-700 font-semibold">
                <td className="py-2">Overall</td>
                <td className="py-2 mono">100%</td>
                <td className="py-2 mono">100%</td>
                <td className="py-2 mono text-right">{ev.overallScore}</td>
              </tr>
            </tbody>
          </table>
        </Section>

        {/* Sub-bucket detail */}
        <Section title="6. Sub-bucket Detail (Audit Trail)">
          {ev.buckets.map((b) => (
            <div key={b.id} className="mb-6">
              <div className="flex items-baseline justify-between border-b border-gray-300 pb-1 mb-2">
                <div className="text-[14px] font-semibold">{b.name}</div>
                <div className="text-[11px] mono text-gray-600">
                  Bucket {b.weight === 0 ? 0 : (b.weight * 100).toFixed(1)}% · Score {fmtScore(b.score)}
                </div>
              </div>
              <table className="w-full text-[11px] border-collapse">
                <thead>
                  <tr className="text-left text-gray-600">
                    <th className="py-1 font-semibold w-1/3">Sub-bucket</th>
                    <th className="py-1 font-semibold">Wt</th>
                    <th className="py-1 font-semibold">Dir</th>
                    <th className="py-1 font-semibold">Raw</th>
                    <th className="py-1 font-semibold">Score</th>
                    <th className="py-1 font-semibold">Rubric explanation</th>
                  </tr>
                </thead>
                <tbody>
                  {b.subBuckets.map((s) => (
                    <tr key={s.id} className="border-t border-gray-200 align-top">
                      <td className="py-1">{s.name}</td>
                      <td className="py-1 mono">{(s.weight * 100).toFixed(2)}%</td>
                      <td className="py-1 mono">{s.direction === "higher_better" ? "↑" : "↓"}</td>
                      <td className="py-1 mono">{fmtRawValue(s.rawValue, s.unit)}</td>
                      <td className="py-1 mono font-semibold">{s.subScore ?? "—"}</td>
                      <td className="py-1 text-gray-600">{s.rubricExplanation}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ))}
        </Section>

        {/* Data gaps */}
        <Section title="7. Data Gaps & Coverage Notes">
          <p className="text-[12px] mb-3">
            Coverage: <span className="mono font-semibold">{(ev.coveragePct * 100).toFixed(1)}%</span> of
            framework weight available. Tier:{" "}
            <span className="font-semibold">{scale.confidenceTiers.find((t) => t.id === ev.confidenceTier)?.label}</span>.
          </p>
          {ev.coldStart && (
            <p className="text-[12px] mb-3 italic">
              Cold-start condition active: relationship history is too short for some metrics. Affected sub-buckets are excluded from the score and re-normalised.
            </p>
          )}
          <ul className="text-[11px] space-y-1 list-disc pl-5">
            {ev.buckets.flatMap((b) => b.subBuckets.filter((s) => !s.available).map((s) => ({ b, s }))).map(({ b, s }) => (
              <li key={`${b.id}-${s.id}`}>
                <span className="font-semibold">{s.name}</span> ({b.name}) — {s.reason === "cold_start" ? "cold start" : "missing data"}
              </li>
            ))}
            {ev.buckets.flatMap((b) => b.subBuckets.filter((s) => !s.available)).length === 0 && (
              <li>None — full coverage</li>
            )}
          </ul>
        </Section>

        {/* Inputs snapshot */}
        <Section title="8. Raw Input Snapshot">
          <p className="text-[11px] text-gray-600 mb-3">
            All raw inputs that fed the evaluation, captured at {fmtDateTime(ev.evaluatedAt)} for audit.
          </p>
          <table className="w-full text-[11px] border-collapse">
            <tbody>
              {Object.entries(ev.inputSnapshot).map(([k, v]) => (
                <tr key={k} className="border-b border-gray-200">
                  <td className="py-1 mono">{k}</td>
                  <td className="py-1 mono text-right">{v === null ? "—" : String(v)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Section>

        {/* Consents */}
        <Section title="9. Consent Records">
          {consents.length === 0 ? (
            <p className="text-[12px] text-gray-600">No consent records on file.</p>
          ) : (
            <table className="w-full text-[11px] border-collapse">
              <thead>
                <tr className="border-b border-gray-400 text-left">
                  <th className="py-1 font-semibold">Date</th>
                  <th className="py-1 font-semibold">Signatory</th>
                  <th className="py-1 font-semibold">Scopes</th>
                  <th className="py-1 font-semibold">Expires</th>
                </tr>
              </thead>
              <tbody>
                {consents.map((c) => (
                  <tr key={c.id} className="border-b border-gray-200">
                    <td className="py-1 mono">{fmtDate(c.consentedAt)}</td>
                    <td className="py-1">{c.signatureName}</td>
                    <td className="py-1 mono">{c.scopes.join(", ")}</td>
                    <td className="py-1 mono">{fmtDate(c.expiresAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Section>

        {/* Documents */}
        <Section title="10. Documents on File">
          {uploads.length === 0 ? (
            <p className="text-[12px] text-gray-600">No documents uploaded yet.</p>
          ) : (
            <table className="w-full text-[11px] border-collapse">
              <thead>
                <tr className="border-b border-gray-400 text-left">
                  <th className="py-1 font-semibold">Scope</th>
                  <th className="py-1 font-semibold">File</th>
                  <th className="py-1 font-semibold">Size</th>
                  <th className="py-1 font-semibold">Uploaded</th>
                </tr>
              </thead>
              <tbody>
                {uploads.map((u) => (
                  <tr key={u.scope + u.filename} className="border-b border-gray-200">
                    <td className="py-1 mono">{u.scope}</td>
                    <td className="py-1 mono">{u.filename}</td>
                    <td className="py-1 mono">{(u.size / 1024).toFixed(1)} KB</td>
                    <td className="py-1 mono">{fmtDate(u.uploadedAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Section>

        {/* Rating Scale Reference */}
        <Section title="11. Rating Scale Reference">
          <p className="text-[11px] text-gray-600 mb-3">Vigilant uses a CRISIL-style 18-notch scale, grouped into 6 action tiers.</p>
          <table className="w-full text-[11px] border-collapse">
            <thead>
              <tr className="border-b border-gray-400 text-left">
                <th className="py-1 font-semibold">Rating</th>
                <th className="py-1 font-semibold">Range</th>
                <th className="py-1 font-semibold">Tier</th>
              </tr>
            </thead>
            <tbody>
              {scale.notches.map((n) => (
                <tr key={n.rating} className={`border-b border-gray-200 ${n.rating === ev.rating ? "font-semibold bg-gray-100" : ""}`}>
                  <td className="py-1 mono">{n.rating}</td>
                  <td className="py-1 mono">{n.min}–{n.max}</td>
                  <td className="py-1">{n.verbalLabel}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Section>

        <div className="mt-12 pt-4 border-t border-gray-300 text-[10px] mono text-gray-500 uppercase tracking-wider">
          End of report · Vigilant · Demo mode
        </div>
      </div>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mb-8">
      <h2 className="text-[16px] font-semibold mb-3 border-b border-gray-300 pb-1">{title}</h2>
      <div>{children}</div>
    </div>
  );
}

function Box({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="border border-gray-300 rounded p-3">
      <div className="text-[10px] mono uppercase tracking-wider text-gray-500 mb-1">{label}</div>
      {children}
    </div>
  );
}
