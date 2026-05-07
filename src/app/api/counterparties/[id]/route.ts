import { NextRequest, NextResponse } from "next/server";
import { deleteCounterparty, getCounterparty, saveCounterparty } from "@/lib/storage";

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const cp = getCounterparty(id);
  if (!cp) return NextResponse.json({ error: "not found" }, { status: 404 });
  deleteCounterparty(id);
  return NextResponse.json({ ok: true });
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const cp = getCounterparty(id);
  if (!cp) return NextResponse.json({ error: "not found" }, { status: 404 });
  const body = await req.json() as {
    inputs?: Record<string, number | string | null>;
    commercialSupplier?: typeof cp.commercialSupplier;
    commercialCustomer?: typeof cp.commercialCustomer;
  };
  if (body.inputs) cp.inputs = { ...cp.inputs, ...body.inputs };
  if (body.commercialSupplier && cp.type === "supplier") cp.commercialSupplier = body.commercialSupplier;
  if (body.commercialCustomer && cp.type === "customer") cp.commercialCustomer = body.commercialCustomer;
  saveCounterparty(cp);
  return NextResponse.json({ ok: true });
}
