import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { data: doc } = await supabase.from("documents").select("owner_id").eq("id", id).maybeSingle();
  if (!doc || doc.owner_id !== user.id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { data: shares, error } = await supabase
    .from("document_shares")
    .select("id, document_id, shared_with_user_id, permission, created_at, profile:profiles!document_shares_shared_with_user_id_fkey(id,email,full_name,avatar_url)")
    .eq("document_id", id)
    .order("created_at", { ascending: false });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ shares: shares ?? [] });
}
