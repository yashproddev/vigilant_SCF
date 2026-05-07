export type CounterpartyType = "supplier" | "customer";
export type FrameworkStage = "onboarding" | "recurrent";
export type FrameworkId =
  | "supplier-recurrent"
  | "supplier-onboarding"
  | "customer-recurrent"
  | "customer-onboarding";

export type Direction = "higher_better" | "lower_better";

export type BandedRubric = {
  type: "banded";
  bands: { max: number | null; score: number }[];
};
export type LinearRubric = {
  type: "linear";
  min: number;
  max: number;
  minScore: number;
  maxScore: number;
};
export type Rubric = BandedRubric | LinearRubric;

export type SubBucketDef = {
  id: string;
  name: string;
  weight: number;
  direction: Direction;
  unit: string;
  dataSources: string[];
  requiresHistoryDays: number;
  rubric: Rubric;
};
export type BucketDef = {
  id: string;
  name: string;
  weight: number;
  subBuckets: SubBucketDef[];
};
export type Framework = {
  id: FrameworkId;
  name: string;
  counterpartyType: CounterpartyType;
  stage: FrameworkStage;
  version: string;
  notes?: string;
  buckets: BucketDef[];
  extends?: FrameworkId;
  includedBuckets?: { id: string; weight: number }[];
};

export type RatingNotch = {
  rating: string;
  min: number;
  max: number;
  tier: string;
  color: "high" | "high-medium" | "medium" | "medium-low" | "low";
  verbalLabel: string;
};
export type ActionTier = {
  label: string;
  summary: string;
  recommendations: string[];
};
export type RatingScale = {
  id: string;
  name: string;
  notation: string;
  notches: RatingNotch[];
  actionTiers: Record<string, ActionTier>;
  confidenceTiers: { id: string; min: number; label: string; description: string }[];
};

export type SpendCategory = { category: string; department?: string; amount: number };

export type CommercialSupplier = {
  currentAP: number;          // ₹ INR — what we owe them now
  trailing12MonthSpend: number;
  paymentTermsDays: number;
  spendBreakdown: SpendCategory[];
};

export type CommercialCustomer = {
  currentAR: number;          // ₹ INR — what they owe us now
  creditLimit: number;        // ₹ INR — sanctioned limit
  creditUsed: number;         // ₹ INR — currently extended
  daysCreditOutstanding: number;
  paymentTermsDays: number;
};

export type Counterparty = {
  id: string;
  type: CounterpartyType;
  legalName: string;
  shortName?: string;
  pan?: string;
  gstin?: string;
  cin?: string;
  sector?: string;
  region?: string;
  relationshipStartDate?: string;
  invitedAt: string;
  invitedBy: string;
  status: "invited" | "data_pending" | "ready" | "evaluated";
  metadata: Record<string, unknown>;
  // Raw input data per sub-bucket id, used by scoring engine
  inputs: Record<string, number | string | null>;
  // Commercial relationship metrics (informational, not scored)
  commercialSupplier?: CommercialSupplier;
  commercialCustomer?: CommercialCustomer;
};

export type IntegrationStatus = "disconnected" | "connecting" | "connected";
export type IntegrationKind = "erp" | "crm";
export type IntegrationProvider = {
  id: string;
  kind: IntegrationKind;
  name: string;
  status: IntegrationStatus;
  connectedAt?: string;
  lastSyncAt?: string;
  appliesTo: ("supplier" | "customer")[];
};

export type SubBucketResult = {
  id: string;
  name: string;
  weight: number;
  unit: string;
  direction: Direction;
  rawValue: number | string | null;
  subScore: number | null;
  available: boolean;
  reason?: "missing_data" | "cold_start";
  rubricExplanation: string;
};

export type BucketResult = {
  id: string;
  name: string;
  weight: number;
  effectiveWeight: number;
  score: number | null;
  subBuckets: SubBucketResult[];
};

export type Driver = {
  subBucketId: string;
  subBucketName: string;
  bucketName: string;
  weight: number;
  subScore: number;
  contribution: number; // weight * (subScore - 50)
};

export type Evaluation = {
  id: string;
  counterpartyId: string;
  framework: FrameworkId;
  evaluatedAt: string;
  overallScore: number;
  rating: string;
  ratingColor: "high" | "high-medium" | "medium" | "medium-low" | "low";
  actionTier: string;
  actionTierLabel: string;
  coveragePct: number;
  confidenceTier: "high" | "partial" | "low" | "insufficient";
  coldStart: boolean;
  buckets: BucketResult[];
  drivers: { positive: Driver[]; negative: Driver[] };
  recommendations: string[];
  inputSnapshot: Record<string, number | string | null>;
};

export type Consent = {
  id: string;
  counterpartyId: string;
  scopes: string[];
  consentedAt: string;
  expiresAt: string;
  consentText: string;
  signatureName: string;
};

export type Invite = {
  token: string;
  counterpartyId: string;
  createdAt: string;
  expiresAt: string;
  status: "pending" | "consented" | "data_submitted" | "expired";
  usedAt?: string;
};

export type CounterpartyIndex = {
  id: string;
  legalName: string;
  type: CounterpartyType;
  sector?: string;
  region?: string;
  status: Counterparty["status"];
  rating?: string;
  ratingColor?: "high" | "high-medium" | "medium" | "medium-low" | "low";
  overallScore?: number;
  coveragePct?: number;
  confidenceTier?: "high" | "partial" | "low" | "insufficient";
  lastEvaluatedAt?: string;
  // Commercial summary (for Dashboard tables)
  currentAP?: number;
  currentAR?: number;
  creditLimit?: number;
  creditUsed?: number;
  utilizationPct?: number;
};
