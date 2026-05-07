import fs from "fs";
import path from "path";
import {
  Counterparty,
  CounterpartyIndex,
  Evaluation,
  Consent,
  Invite,
  IntegrationProvider,
  IntegrationStatus,
} from "./types";

const ROOT = path.resolve(process.cwd(), "data");

function ensureDir(p: string) {
  if (!fs.existsSync(p)) fs.mkdirSync(p, { recursive: true });
}

function readJSON<T>(p: string): T | null {
  try {
    if (!fs.existsSync(p)) return null;
    return JSON.parse(fs.readFileSync(p, "utf-8")) as T;
  } catch {
    return null;
  }
}

function writeJSON(p: string, data: unknown) {
  ensureDir(path.dirname(p));
  const tmp = `${p}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2), "utf-8");
  fs.renameSync(tmp, p);
}

export const paths = {
  root: ROOT,
  counterpartiesDir: path.join(ROOT, "counterparties"),
  counterpartyIndex: path.join(ROOT, "counterparties", "index.json"),
  counterparty: (id: string) => path.join(ROOT, "counterparties", `${id}.json`),
  evaluationsDir: (cpId: string) => path.join(ROOT, "evaluations", cpId),
  evaluationLatest: (cpId: string) => path.join(ROOT, "evaluations", cpId, "latest.json"),
  consentsDir: path.join(ROOT, "consents"),
  consent: (id: string) => path.join(ROOT, "consents", `${id}.json`),
  invitesDir: path.join(ROOT, "invites"),
  invite: (token: string) => path.join(ROOT, "invites", `${token}.json`),
  uploadsDir: (cpId: string) => path.join(ROOT, "uploads", cpId),
};

// ---------- Counterparties ----------
export function listCounterparties(): CounterpartyIndex[] {
  return readJSON<CounterpartyIndex[]>(paths.counterpartyIndex) ?? [];
}

export function getCounterparty(id: string): Counterparty | null {
  return readJSON<Counterparty>(paths.counterparty(id));
}

export function saveCounterparty(cp: Counterparty) {
  writeJSON(paths.counterparty(cp.id), cp);
  // Update index
  const index = listCounterparties();
  const latest = getLatestEvaluation(cp.id);
  const utilization =
    cp.commercialCustomer && cp.commercialCustomer.creditLimit > 0
      ? cp.commercialCustomer.creditUsed / cp.commercialCustomer.creditLimit
      : undefined;
  const summary: CounterpartyIndex = {
    id: cp.id,
    legalName: cp.legalName,
    type: cp.type,
    sector: cp.sector,
    region: cp.region,
    status: cp.status,
    rating: latest?.rating,
    ratingColor: latest?.ratingColor,
    overallScore: latest?.overallScore,
    coveragePct: latest?.coveragePct,
    confidenceTier: latest?.confidenceTier,
    lastEvaluatedAt: latest?.evaluatedAt,
    currentAP: cp.commercialSupplier?.currentAP,
    currentAR: cp.commercialCustomer?.currentAR,
    creditLimit: cp.commercialCustomer?.creditLimit,
    creditUsed: cp.commercialCustomer?.creditUsed,
    utilizationPct: utilization,
  };
  const idx = index.findIndex((c) => c.id === cp.id);
  if (idx >= 0) index[idx] = summary;
  else index.push(summary);
  writeJSON(paths.counterpartyIndex, index);
}

// ---------- Integrations (mocked ERP/CRM connections) ----------
const INTEGRATION_DEFAULTS: IntegrationProvider[] = [
  { id: "sap", kind: "erp", name: "SAP S/4HANA", status: "disconnected", appliesTo: ["supplier", "customer"] },
  { id: "netsuite", kind: "erp", name: "Oracle NetSuite", status: "disconnected", appliesTo: ["supplier", "customer"] },
  { id: "tally", kind: "erp", name: "Tally Prime", status: "disconnected", appliesTo: ["supplier", "customer"] },
  { id: "zoho_books", kind: "erp", name: "Zoho Books", status: "disconnected", appliesTo: ["supplier", "customer"] },
  { id: "dynamics_erp", kind: "erp", name: "Microsoft Dynamics 365", status: "disconnected", appliesTo: ["supplier", "customer"] },
  { id: "busy", kind: "erp", name: "Busy", status: "disconnected", appliesTo: ["supplier", "customer"] },
  { id: "salesforce", kind: "crm", name: "Salesforce", status: "disconnected", appliesTo: ["customer"] },
  { id: "hubspot", kind: "crm", name: "HubSpot", status: "disconnected", appliesTo: ["customer"] },
  { id: "zoho_crm", kind: "crm", name: "Zoho CRM", status: "disconnected", appliesTo: ["customer"] },
  { id: "dynamics_crm", kind: "crm", name: "Microsoft Dynamics CRM", status: "disconnected", appliesTo: ["customer"] },
  { id: "pipedrive", kind: "crm", name: "Pipedrive", status: "disconnected", appliesTo: ["customer"] },
  { id: "freshsales", kind: "crm", name: "Freshsales", status: "disconnected", appliesTo: ["customer"] },
];

const integrationsPath = path.join(ROOT, "integrations.json");

export function listIntegrations(): IntegrationProvider[] {
  const stored = readJSON<IntegrationProvider[]>(integrationsPath);
  if (stored && stored.length === INTEGRATION_DEFAULTS.length) return stored;
  // Initialize with defaults
  writeJSON(integrationsPath, INTEGRATION_DEFAULTS);
  return INTEGRATION_DEFAULTS;
}

export function setIntegrationStatus(id: string, status: IntegrationStatus) {
  const list = listIntegrations();
  const found = list.find((p) => p.id === id);
  if (!found) return null;
  found.status = status;
  if (status === "connected") {
    found.connectedAt = new Date().toISOString();
    found.lastSyncAt = new Date().toISOString();
  } else if (status === "disconnected") {
    found.connectedAt = undefined;
    found.lastSyncAt = undefined;
  }
  writeJSON(integrationsPath, list);
  return found;
}

// ---------- Evaluations ----------
export function saveEvaluation(ev: Evaluation) {
  const dir = paths.evaluationsDir(ev.counterpartyId);
  ensureDir(dir);
  writeJSON(path.join(dir, `${ev.evaluatedAt.replace(/[:.]/g, "-")}.json`), ev);
  writeJSON(paths.evaluationLatest(ev.counterpartyId), ev);
  // Reflect into counterparty index
  const cp = getCounterparty(ev.counterpartyId);
  if (cp) {
    cp.status = "evaluated";
    saveCounterparty(cp);
  }
}

export function getLatestEvaluation(cpId: string): Evaluation | null {
  return readJSON<Evaluation>(paths.evaluationLatest(cpId));
}

// ---------- Consents ----------
export function saveConsent(c: Consent) {
  writeJSON(paths.consent(c.id), c);
}
export function listConsentsFor(cpId: string): Consent[] {
  ensureDir(paths.consentsDir);
  const files = fs.readdirSync(paths.consentsDir).filter((f) => f.endsWith(".json"));
  return files
    .map((f) => readJSON<Consent>(path.join(paths.consentsDir, f)))
    .filter((c): c is Consent => !!c && c.counterpartyId === cpId)
    .sort((a, b) => b.consentedAt.localeCompare(a.consentedAt));
}

// ---------- Invites ----------
export function saveInvite(i: Invite) {
  writeJSON(paths.invite(i.token), i);
}
export function getInvite(token: string): Invite | null {
  return readJSON<Invite>(paths.invite(token));
}

// ---------- Uploads (filename-only registry; bytes on disk) ----------
export function listUploads(cpId: string): { scope: string; filename: string; size: number; uploadedAt: string }[] {
  const dir = paths.uploadsDir(cpId);
  if (!fs.existsSync(dir)) return [];
  const result: { scope: string; filename: string; size: number; uploadedAt: string }[] = [];
  for (const scope of fs.readdirSync(dir)) {
    const sd = path.join(dir, scope);
    if (!fs.statSync(sd).isDirectory()) continue;
    for (const fn of fs.readdirSync(sd)) {
      const fp = path.join(sd, fn);
      const st = fs.statSync(fp);
      result.push({ scope, filename: fn, size: st.size, uploadedAt: st.mtime.toISOString() });
    }
  }
  return result;
}

export function saveUpload(cpId: string, scope: string, filename: string, bytes: Buffer) {
  const dir = path.join(paths.uploadsDir(cpId), scope);
  ensureDir(dir);
  fs.writeFileSync(path.join(dir, filename), bytes);
}

// ---------- Delete ----------
export function deleteCounterparty(id: string) {
  const cpFile = paths.counterparty(id);
  if (fs.existsSync(cpFile)) fs.unlinkSync(cpFile);
  const evDir = paths.evaluationsDir(id);
  if (fs.existsSync(evDir)) fs.rmSync(evDir, { recursive: true, force: true });
  const upDir = paths.uploadsDir(id);
  if (fs.existsSync(upDir)) fs.rmSync(upDir, { recursive: true, force: true });
  // Drop consents tied to this counterparty
  if (fs.existsSync(paths.consentsDir)) {
    for (const f of fs.readdirSync(paths.consentsDir)) {
      const c = readJSON<Consent>(path.join(paths.consentsDir, f));
      if (c?.counterpartyId === id) fs.unlinkSync(path.join(paths.consentsDir, f));
    }
  }
  // Update index
  const idx = listCounterparties().filter((c) => c.id !== id);
  writeJSON(paths.counterpartyIndex, idx);
}
