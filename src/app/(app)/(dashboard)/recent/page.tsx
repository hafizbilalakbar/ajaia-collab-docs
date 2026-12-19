import { getCurrentProfile, listDocuments } from "@/lib/actions/documents";
import { DashboardView } from "@/components/dashboard/dashboard-view";

export const dynamic = "force-dynamic";

export default async function RecentPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const sp = await searchParams;
  const profile = await getCurrentProfile();
  const documents = await listDocuments({ view: "recent", q: sp.q });
  return <DashboardView profile={profile} documents={documents} view="recent" query={sp.q} />;
}
