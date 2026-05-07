import { NextRequest, NextResponse } from "next/server";
import { getLatestEvaluation } from "@/lib/storage";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const ev = getLatestEvaluation(id);
  if (!ev) return NextResponse.json({ error: "no evaluation" }, { status: 404 });
  return NextResponse.json(ev);
}
