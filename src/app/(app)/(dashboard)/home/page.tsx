import { getCurrentProfile, listDocuments } from "@/lib/actions/documents";
import { DashboardView } from "@/components/dashboard/dashboard-view";

export const dynamic = "force-dynamic";

export default async function HomeRoute({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; upload?: string }>;
}) {
  const sp = await searchParams;
  const profile = await getCurrentProfile();
  const documents = await listDocuments({ view: "home", q: sp.q });
  return <DashboardView profile={profile} documents={documents} view="home" query={sp.q} />;
}
