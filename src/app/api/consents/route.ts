import { NextRequest, NextResponse } from "next/server";
import { saveConsent, getInvite, saveInvite, getCounterparty, saveCounterparty } from "@/lib/storage";
import { Consent } from "@/lib/types";

export async function POST(req: NextRequest) {
  const body = await req.json() as { token: string; scopes: string[]; signatureName: string; consentText: string };
  const invite = getInvite(body.token);
  if (!invite) return NextResponse.json({ error: "Invalid token" }, { status: 404 });

  const consent: Consent = {
    id: `cn_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`,
    counterpartyId: invite.counterpartyId,
    scopes: body.scopes,
    consentedAt: new Date().toISOString(),
    expiresAt: new Date(Date.now() + 365 * 24 * 3600 * 1000).toISOString(),
    consentText: body.consentText,
    signatureName: body.signatureName,
  };
  saveConsent(consent);

  invite.status = "consented";
  saveInvite(invite);

  const cp = getCounterparty(invite.counterpartyId);
  if (cp && cp.status === "invited") {
    cp.status = "data_pending";
    saveCounterparty(cp);
  }

  return NextResponse.json({ id: consent.id });
}
