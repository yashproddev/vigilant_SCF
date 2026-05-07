import { NextRequest, NextResponse } from "next/server";
import { saveCounterparty, saveInvite } from "@/lib/storage";
import { CURRENT_USER } from "@/lib/session";
import { Counterparty, Invite } from "@/lib/types";

function ulid() {
  return `cp_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}
function token() {
  return Array.from(crypto.getRandomValues(new Uint8Array(24)))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const id = ulid();
  const now = new Date().toISOString();
  const cp: Counterparty = {
    id,
    type: body.type,
    legalName: body.legalName,
    pan: body.pan || undefined,
    gstin: body.gstin || undefined,
    cin: body.cin || undefined,
    sector: body.sector || undefined,
    region: body.region || undefined,
    invitedAt: now,
    invitedBy: CURRENT_USER.id,
    status: "invited",
    metadata: {},
    inputs: {},
  };
  saveCounterparty(cp);

  const t = token();
  const expiresAt = new Date(Date.now() + 7 * 24 * 3600 * 1000).toISOString();
  const invite: Invite = {
    token: t,
    counterpartyId: id,
    createdAt: now,
    expiresAt,
    status: "pending",
  };
  saveInvite(invite);

  return NextResponse.json({ id, token: t });
}
