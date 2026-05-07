# Vigilant — Supply Chain Risk Intelligence

A vendor risk evaluation and supply chain finance intelligence platform for corporate anchors. Evaluates upstream suppliers and downstream customers using a rule-based scoring framework, produces a CRISIL-style credit rating (AAA → D), and recommends concrete actions per rating tier.

## Quick start

```bash
npm install
npm run dev
# http://localhost:3000  (or 3001 if 3000 in use)
```

The portfolio auto-seeds 5 demo counterparties on first load.

## Demo flow

1. **Portfolio** ([/portfolio](http://localhost:3001/portfolio)) — table view of all 5 seeded counterparties (suppliers + customers) with ratings spanning AA → BB. Filter by type.
2. **Open a counterparty** — e.g. *Acme Steel* (AA, healthy supplier) or *SmallBuyer Traders* (BB, watchlist customer).
3. **Tabs:**
   - *Overview* — identity + top drivers + recommended actions
   - *Data Sources* — six tiles (bank statements active, others placeholder)
   - *Evaluation* — full bucket × sub-bucket breakdown with rubric explanations and missing-data handling
   - *Rating & Action* — large rating, action tier with recommendations, rating-scale reference, confidence indicator
   - *Consents* — DPDP-aligned consent log
   - *Report (PDF)* — full audit-grade report; click "Print / Save as PDF" → use browser print dialog
4. **Invite a new counterparty** ([/counterparties/new](http://localhost:3001/counterparties/new)) — generates a tokenized URL.
5. **Open the invite URL in incognito** — invitee sees: landing → consent screen → upload tiles → submitted.
6. **Cold-start demo** — open *NewVendor Logistics Co* to see how a 2-month-old relationship gets the `(cs)` flag and partial coverage; history-dependent metrics are excluded and weights re-normalized.

## What's real vs placeholder

| Area | V1 |
|---|---|
| Auth | Single hardcoded analyst (Yash) — no real session/RBAC |
| Anchor | Single org (Vigilant) — no multi-tenancy |
| Bank statements | Real upload, files persisted to `data/uploads/` |
| GST / MCA / ERP / Bureau / News | Placeholder tiles; raw inputs seeded manually |
| Scoring engine | Real — runs on every load, framework-driven |
| PDF report | Real — full audit-grade content; uses browser print-to-PDF (no library) |
| Consent capture | Real — signed, timestamped, persisted |
| Monitoring / alerts | Out of scope for V1 (point-in-time only) |
| Chatbot widget | Out of scope for V1 (representational in original wireframe) |
| Network graph view | Deferred — table view ships in V1 |

## Architecture

```
scf-platform/
├── framework/                          # Rule-based scorecards (editable JSON)
│   ├── rating-scale.json               # AAA → D notches + 6 action tiers + recommendations
│   ├── supplier-recurrent.json         # 8 buckets, ~25 sub-buckets, weights+rubrics
│   ├── supplier-onboarding.json        # Subset of recurrent, reweighted (no history-dep)
│   ├── customer-recurrent.json         # 8 buckets for downstream
│   └── customer-onboarding.json        # Subset
├── data/                               # Disk storage (created on first run)
│   ├── counterparties/                 # One JSON per CP + index.json
│   ├── evaluations/{cpId}/             # Point-in-time snapshots + latest.json
│   ├── consents/                       # One JSON per consent record
│   ├── invites/                        # Token → counterparty mapping
│   └── uploads/{cpId}/{scope}/         # Raw uploaded files
└── src/
    ├── app/                            # Next.js routes
    │   ├── portfolio/                  # Anchor home
    │   ├── counterparties/[id]/        # Profile + 6 tabs (incl. report)
    │   ├── counterparties/new/         # Invite form
    │   ├── invite/[token]/             # Invitee scoped portal (no auth)
    │   ├── framework/                  # Read-only framework viewer
    │   ├── admin/                      # Workspace info + V1 scope notes
    │   └── api/                        # Counterparty/consent/upload endpoints
    ├── components/                     # Sidebar, RatingBadge, CounterpartyTabs
    └── lib/
        ├── types.ts                    # All shared types
        ├── storage.ts                  # Atomic JSON file storage
        ├── framework.ts                # Framework loader (handles `extends`)
        ├── scoring.ts                  # The engine — rubric application, drivers, ratings
        ├── seed.ts                     # 5 demo counterparties auto-seeded
        ├── session.ts                  # Hardcoded current user
        └── format.ts                   # Display helpers
```

## Scoring algorithm (in order)

1. For each sub-bucket: lookup raw input from counterparty record. If missing → `available=false, reason=missing_data`. If `relationshipStartDate + requiresHistoryDays > now` → `reason=cold_start`.
2. Apply rubric (banded or linear) to raw input → 0–100 sub-score.
3. Bucket score = weighted mean of available sub-scores, weights re-normalized within bucket.
4. Overall score = weighted mean of available bucket scores, weights re-normalized across buckets.
5. Coverage % = Σ(weights of available sub-buckets) / Σ(all weights).
6. Confidence tier: ≥80% high, ≥60% partial, ≥40% low, else insufficient.
7. Rating notch from `rating-scale.json`.
8. Action tier + recommendations from rating scale.
9. Drivers: top 3 sub-buckets by `weight × (sub-score − 50)`, split positive/negative.

## Editing the framework

All scoring rules live in `framework/*.json`. Change a band, weight, or rubric type, save the file, refresh the page — the new rules apply. Bucket weights are display-only intent; sub-bucket weights drive the math.

## Where to extend next (post-MVP)

- Real GST / MCA / Account Aggregator integrations
- Bank statement parsing (DSO extraction)
- News / sentiment / sanctions APIs
- Continuous monitoring + alerts
- Network graph view (radial, anchor in centre)
- Multi-tenancy + real auth + RBAC
- Chatbot widget with grounded responses
- Score history + trend charts
- Industry-specific framework variants

## Tech

- Next.js 16.2.4 (App Router, Turbopack)
- React 19.2 (Server Components throughout)
- Tailwind v4 (raw, no UI library)
- TypeScript 5
- Disk JSON storage (no DB; trivial migration to SQLite later)

## Risk Plan source

Scoring framework derived from `Vigilant SCM Risk plan.xlsx` (parent directory). Two known weight reconciliation issues in the source were fixed during framework JSON authoring:

- Supplier ESG sub-weights summed to 0.07 vs. bucket 0.05 → scaled down to match
- Supplier Market sub-weights summed to 0.08 vs. bucket 0.07 → scaled down
- Customer EWS sub-weights summed to 0.08 vs. bucket 0.10 → scaled up

User-authored bucket weights preserved exactly.
