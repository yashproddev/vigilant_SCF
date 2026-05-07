import { NextRequest, NextResponse } from "next/server";
import { listIntegrations, setIntegrationStatus } from "@/lib/storage";

export async function GET() {
  return NextResponse.json(listIntegrations());
}

export async function POST(req: NextRequest) {
  const { id, status } = await req.json() as { id: string; status: "connected" | "disconnected" };
  const updated = setIntegrationStatus(id, status);
  if (!updated) return NextResponse.json({ error: "not found" }, { status: 404 });
  return NextResponse.json(updated);
}
