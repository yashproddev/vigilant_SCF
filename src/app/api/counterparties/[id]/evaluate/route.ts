import { NextRequest, NextResponse } from "next/server";
import { getCounterparty, saveEvaluation } from "@/lib/storage";
import { frameworkForCounterparty, loadRatingScale } from "@/lib/framework";
import { evaluate } from "@/lib/scoring";

export async function POST(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const cp = getCounterparty(id);
  if (!cp) return NextResponse.json({ error: "not found" }, { status: 404 });
  const fw = frameworkForCounterparty(cp.type, "recurrent");
  const scale = loadRatingScale();
  const ev = evaluate(cp, fw, scale);
  saveEvaluation(ev);
  return NextResponse.json({ id: ev.id, rating: ev.rating, score: ev.overallScore });
}
