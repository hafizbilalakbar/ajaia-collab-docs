import { getCurrentProfile, listDocuments } from "@/lib/actions/documents";
import { DashboardView } from "@/components/dashboard/dashboard-view";

export const dynamic = "force-dynamic";

export default async function StarredPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const sp = await searchParams;
  const profile = await getCurrentProfile();
  const documents = await listDocuments({ view: "starred", q: sp.q });
  return <DashboardView profile={profile} documents={documents} view="starred" query={sp.q} />;
}
