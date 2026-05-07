import { getCounterparty } from "@/lib/storage";
import { frameworkForCounterparty } from "@/lib/framework";
import { notFound } from "next/navigation";
import EditInputsClient from "./EditInputsClient";
import AppShell from "@/components/AppShell";

export const dynamic = "force-dynamic";

export default async function EditPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const cp = getCounterparty(id);
  if (!cp) notFound();
  const fw = frameworkForCounterparty(cp.type, "recurrent");
  return (
    <AppShell>
      <EditInputsClient counterparty={cp} framework={fw} />
    </AppShell>
  );
}
