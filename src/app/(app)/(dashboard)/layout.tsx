import { createClient } from "@/lib/supabase/server";
import { AppShell } from "@/components/layout/app-shell";
import type { Profile } from "@/types";

export const dynamic = "force-dynamic";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  // middleware/layout guard ensures user exists
  const { data: profile } = await supabase
    .from("profiles")
    .select("id, email, full_name, avatar_url, created_at")
    .eq("id", user!.id)
    .maybeSingle();

  const safeProfile: Profile = profile ?? {
    id: user!.id,
    email: user!.email ?? "",
    full_name: (user!.user_metadata?.full_name as string) ?? null,
    avatar_url: null,
    created_at: new Date().toISOString(),
  };

  return <AppShell profile={safeProfile}>{children}</AppShell>;
}
