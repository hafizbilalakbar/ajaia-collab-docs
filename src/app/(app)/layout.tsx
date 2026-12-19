import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = (process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY);

  if (!url || !key) {
    return (
      <div className="min-h-screen bg-[#fafaf9] flex items-center justify-center p-6">
        <div className="max-w-lg w-full rounded-2xl border border-stone-200 bg-white p-8 shadow-sm">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#1a5c4c] text-white mb-4">
            <span className="font-semibold">A</span>
          </div>
          <h1 className="text-xl font-semibold text-stone-900">Connect Supabase to continue</h1>
          <p className="mt-2 text-sm text-stone-600 leading-6">
            Ajaia Docs needs Supabase environment variables to run. Copy <code className="rounded bg-stone-100 px-1.5 py-0.5 text-[13px]">.env.example</code> to{" "}
            <code className="rounded bg-stone-100 px-1.5 py-0.5 text-[13px]">.env.local</code>, add your Supabase project URL and anon key, then restart the dev server.
          </p>
          <div className="mt-5 rounded-xl bg-stone-50 border border-stone-200 p-4 text-sm text-stone-700 space-y-1.5">
            <p><span className="font-medium">1.</span> Create a Supabase project.</p>
            <p><span className="font-medium">2.</span> Run <code className="text-[13px]">supabase/migrations/0001_init.sql</code> in the SQL editor.</p>
            <p><span className="font-medium">3.</span> Set the env vars and restart.</p>
          </div>
        </div>
      </div>
    );
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  return <>{children}</>;
}

