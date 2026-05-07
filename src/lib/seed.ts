import fs from "fs";
import { Counterparty } from "./types";
import { saveCounterparty, saveEvaluation, paths, listCounterparties } from "./storage";
import { frameworkForCounterparty, loadRatingScale } from "./framework";
import { evaluate } from "./scoring";

// 5 demo counterparties with realistic dummy data spanning the rating spectrum.
const DEMO: Counterparty[] = [
  {
    id: "cp_acme_steel",
    type: "supplier",
    legalName: "Acme Steel Industries Limited",
    shortName: "Acme Steel",
    pan: "AABCA1234X",
    gstin: "27AABCA1234X1Z5",
    cin: "L27100MH1985PLC012345",
    sector: "Steel & Metals",
    region: "Maharashtra",
    relationshipStartDate: "2022-04-15",
    invitedAt: "2025-11-20T10:00:00Z",
    invitedBy: "user_yash",
    status: "evaluated",
    metadata: { tier1: true, criticalSupplier: true, annualSpend: 45_00_00_000 },
    commercialSupplier: {
      currentAP: 4_85_00_000,
      trailing12MonthSpend: 45_00_00_000,
      paymentTermsDays: 45,
      spendBreakdown: [
        { category: "Hot-rolled coils", department: "Plant Ops", amount: 22_50_00_000 },
        { category: "Cold-rolled sheets", department: "Plant Ops", amount: 12_00_00_000 },
        { category: "Galvanized steel", department: "Plant Ops", amount: 6_50_00_000 },
        { category: "Tubes & pipes", department: "Maintenance", amount: 3_00_00_000 },
        { category: "Specialty alloys", department: "R&D", amount: 1_00_00_000 },
      ],
    },
    inputs: {
      // Financial Health
      revenue_growth_trend: 0.12,
      ebitda_margin_trend: 0.14,
      leverage: 1.8,
      working_capital: 1.85,
      // Operational
      delivery_delays: 0.018,
      order_fulfillment_rate: 0.97,
      capacity_dependency: 3,
      // Compliance
      gst_defaults: 0,
      mca_compliance: 96,
      nclt_exposure: 0,
      // Dependency
      procurement_concentration: 0.18,
      alternatives_availability: 3,
      // Behavioral
      responsiveness_tat: 6,
      communication_quality: 4,
      issue_resolution_efficiency: 0.91,
      contract_adherence: 0.96,
      dispute_frequency: 1,
      // ESG
      environmental_compliance: 3,
      social_risk: 0,
      governance_quality: 82,
      regulatory_violations: 0,
      // Market
      industry_cyclicality: 3,
      commodity_exposure: 4,
      // EWS
      negative_news: 1,
      rating_downgrade: 0,
      auditor_resignation: 0,
    },
  },
  {
    id: "cp_bharat_auto",
    type: "supplier",
    legalName: "Bharat Auto Components Pvt Ltd",
    shortName: "Bharat Auto",
    pan: "AAACB5678P",
    gstin: "29AAACB5678P1ZQ",
    cin: "U34300KA2008PTC045678",
    sector: "Auto Components",
    region: "Karnataka",
    relationshipStartDate: "2023-08-01",
    invitedAt: "2025-12-05T14:30:00Z",
    invitedBy: "user_yash",
    status: "evaluated",
    metadata: { tier2: true, annualSpend: 12_00_00_000 },
    commercialSupplier: {
      currentAP: 1_42_00_000,
      trailing12MonthSpend: 12_00_00_000,
      paymentTermsDays: 60,
      spendBreakdown: [
        { category: "Engine components", department: "Assembly Line A", amount: 5_20_00_000 },
        { category: "Body panels", department: "Assembly Line B", amount: 3_30_00_000 },
        { category: "Plastic mouldings", department: "Trim Shop", amount: 2_10_00_000 },
        { category: "Wiring harness", department: "Electrical", amount: 1_40_00_000 },
      ],
    },
    inputs: {
      revenue_growth_trend: 0.04,
      ebitda_margin_trend: 0.07,
      leverage: 3.2,
      working_capital: 1.35,
      delivery_delays: 0.06,
      order_fulfillment_rate: 0.93,
      capacity_dependency: 5,
      gst_defaults: 1,
      mca_compliance: 84,
      nclt_exposure: 0,
      procurement_concentration: 0.28,
      alternatives_availability: 2,
      responsiveness_tat: 18,
      communication_quality: 3,
      issue_resolution_efficiency: 0.78,
      contract_adherence: 0.88,
      dispute_frequency: 2,
      environmental_compliance: 1,
      social_risk: 1,
      governance_quality: 65,
      regulatory_violations: 1,
      industry_cyclicality: 4,
      commodity_exposure: 4,
      negative_news: 3,
      rating_downgrade: 0,
      auditor_resignation: 0,
    },
  },
  {
    id: "cp_newvendor",
    type: "supplier",
    legalName: "NewVendor Logistics Co",
    shortName: "NewVendor",
    pan: "AAJCN9999Q",
    gstin: "07AAJCN9999Q1ZX",
    cin: "U63010DL2024PTC987654",
    sector: "Logistics",
    region: "Delhi NCR",
    relationshipStartDate: "2026-03-01", // ~2 months — cold start for many
    invitedAt: "2026-04-10T09:15:00Z",
    invitedBy: "user_yash",
    status: "evaluated",
    metadata: { onboardingStage: true },
    commercialSupplier: {
      currentAP: 22_00_000,
      trailing12MonthSpend: 0,
      paymentTermsDays: 30,
      spendBreakdown: [
        { category: "Inbound freight", department: "Logistics", amount: 14_00_000 },
        { category: "Last-mile delivery", department: "Logistics", amount: 8_00_000 },
      ],
    },
    inputs: {
      // Day-0 available data
      revenue_growth_trend: 0.08,
      ebitda_margin_trend: 0.06,
      leverage: 2.4,
      working_capital: 1.4,
      gst_defaults: 0,
      mca_compliance: 90,
      nclt_exposure: 0,
      alternatives_availability: 2,
      environmental_compliance: 2,
      social_risk: 0,
      governance_quality: 70,
      regulatory_violations: 0,
      industry_cyclicality: 3,
      commodity_exposure: 2,
      negative_news: 0,
      rating_downgrade: 0,
      auditor_resignation: 0,
      // History-dependent → null (cold start will catch these)
      delivery_delays: null,
      order_fulfillment_rate: null,
      capacity_dependency: 4,
      procurement_concentration: null,
      responsiveness_tat: null,
      communication_quality: null,
      issue_resolution_efficiency: null,
      contract_adherence: null,
      dispute_frequency: null,
    },
  },
  {
    id: "cp_megaretail",
    type: "customer",
    legalName: "MegaRetail Distribution Pvt Ltd",
    shortName: "MegaRetail",
    pan: "AAFCM3456R",
    gstin: "06AAFCM3456R1ZP",
    cin: "U51900HR2010PTC034567",
    sector: "Retail Distribution",
    region: "Haryana",
    relationshipStartDate: "2021-11-10",
    invitedAt: "2025-10-15T11:00:00Z",
    invitedBy: "user_yash",
    status: "evaluated",
    metadata: { keyAccount: true, annualRevenue: 28_00_00_000 },
    commercialCustomer: {
      currentAR: 4_60_00_000,
      creditLimit: 8_00_00_000,
      creditUsed: 5_20_00_000,
      daysCreditOutstanding: 52,
      paymentTermsDays: 45,
    },
    inputs: {
      // Payment behavior
      dso_trend: 52,
      invoice_aging: 0.12,
      payment_delays_frequency: 0.18,
      cheque_bounce: 0,
      // Financial strength
      revenue_trend: 0.09,
      profitability: 0.08,
      liquidity: 1.6,
      // Exposure
      revenue_concentration: 0.14,
      dependency_criticality: 3,
      // Compliance
      gst_defaults: 0,
      nclt_litigation: 0,
      // Behavioral
      payment_intent_pattern: 72,
      responsiveness_followups: 0.78,
      negotiation_behavior: 4,
      dispute_frequency: 1,
      transparency: 4,
      // ESG
      governance_quality: 75,
      regulatory_violations: 0,
      // Market
      industry_downturn: 2,
      // EWS
      negative_news: 1,
      rating_change_delta: 0,
      governance_alerts: 0,
    },
  },
  {
    id: "cp_smallbuyer",
    type: "customer",
    legalName: "SmallBuyer Traders & Co",
    shortName: "SmallBuyer",
    pan: "AAJCS7777T",
    gstin: "33AAJCS7777T1ZQ",
    cin: "U51100TN2018PTC123987",
    sector: "Trading",
    region: "Tamil Nadu",
    relationshipStartDate: "2024-02-20",
    invitedAt: "2026-01-12T16:00:00Z",
    invitedBy: "user_yash",
    status: "evaluated",
    metadata: { watchlist: true },
    commercialCustomer: {
      currentAR: 88_00_000,
      creditLimit: 1_00_00_000,
      creditUsed: 95_00_000,
      daysCreditOutstanding: 88,
      paymentTermsDays: 30,
    },
    inputs: {
      dso_trend: 88,
      invoice_aging: 0.34,
      payment_delays_frequency: 0.55,
      cheque_bounce: 2,
      revenue_trend: -0.08,
      profitability: 0.02,
      liquidity: 1.05,
      revenue_concentration: 0.08,
      dependency_criticality: 2,
      gst_defaults: 2,
      nclt_litigation: 1,
      payment_intent_pattern: 35,
      responsiveness_followups: 0.42,
      negotiation_behavior: 2,
      dispute_frequency: 3,
      transparency: 2,
      governance_quality: 48,
      regulatory_violations: 1,
      industry_downturn: 4,
      negative_news: 4,
      rating_change_delta: 1,
      governance_alerts: 1,
    },
  },
];

export function seedIfEmpty() {
  if (!fs.existsSync(paths.root)) fs.mkdirSync(paths.root, { recursive: true });
  if (listCounterparties().length > 0) return;

  const ratingScale = loadRatingScale();
  for (const cp of DEMO) {
    saveCounterparty(cp);
    const fw = frameworkForCounterparty(cp.type, cp.id === "cp_newvendor" ? "onboarding" : "recurrent");
    const ev = evaluate(cp, fw, ratingScale);
    saveEvaluation(ev);
  }
}
