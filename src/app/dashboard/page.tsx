import { listCounterparties } from "@/lib/storage";
import { seedIfEmpty } from "@/lib/seed";
import DashboardClient from "./DashboardClient";

export const dynamic = "force-dynamic";

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ cp?: string; region?: string; status?: string }>;
}) {
  seedIfEmpty();
  const sp = await searchParams;
  const all = listCounterparties();
  return <DashboardClient initialCounterparties={all} initialSelectedId={sp.cp ?? null} initialFilters={{ region: sp.region ?? "all", status: sp.status ?? "all" }} />;
}
