import { NextRequest, NextResponse } from "next/server";
import { getInvite, saveUpload, getCounterparty, saveCounterparty, saveInvite } from "@/lib/storage";

export async function POST(req: NextRequest) {
  const fd = await req.formData();
  const token = fd.get("token") as string;
  const scope = fd.get("scope") as string;
  const file = fd.get("file") as File | null;
  if (!token || !scope || !file) {
    return NextResponse.json({ error: "missing fields" }, { status: 400 });
  }
  const invite = getInvite(token);
  if (!invite) return NextResponse.json({ error: "invalid token" }, { status: 404 });

  const bytes = Buffer.from(await file.arrayBuffer());
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
  saveUpload(invite.counterpartyId, scope, `${Date.now()}_${safeName}`, bytes);

  invite.status = "data_submitted";
  saveInvite(invite);
  const cp = getCounterparty(invite.counterpartyId);
  if (cp && (cp.status === "invited" || cp.status === "data_pending")) {
    cp.status = "ready";
    saveCounterparty(cp);
  }

  return NextResponse.json({ ok: true });
}
