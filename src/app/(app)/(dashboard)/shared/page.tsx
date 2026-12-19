import { getCurrentProfile, listDocuments } from "@/lib/actions/documents";
import { DashboardView } from "@/components/dashboard/dashboard-view";

export const dynamic = "force-dynamic";

export default async function SharedPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const sp = await searchParams;
  const profile = await getCurrentProfile();
  const documents = await listDocuments({ view: "shared", q: sp.q });
  return <DashboardView profile={profile} documents={documents} view="shared" query={sp.q} />;
}
