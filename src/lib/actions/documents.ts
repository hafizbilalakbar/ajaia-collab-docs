"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import {
  createDocumentSchema,
  renameDocumentSchema,
  shareDocumentSchema,
  revokeShareSchema,
  isAllowedFilename,
  MAX_UPLOAD_BYTES,
} from "@/lib/validation";
import { EMPTY_DOC } from "@/lib/documents/utils";
import { plainTextToTiptap } from "@/lib/documents/import";
import { titleFromFilename } from "@/lib/utils";
import type { DocumentWithMeta, DocumentListItem, ShareWithProfile } from "@/types";

export type ActionResult<T = undefined> =
  | { ok: true; data: T }
  | { ok: false; error: string };

async function requireUser() {
  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();
  if (error || !user) {
    throw new Error("Unauthorized");
  }
  return { supabase, user };
}

export async function getCurrentProfile() {
  const { supabase, user } = await requireUser();
  const { data } = await supabase
    .from("profiles")
    .select("id, email, full_name, avatar_url, created_at")
    .eq("id", user.id)
    .maybeSingle();

  return (
    data ?? {
      id: user.id,
      email: user.email ?? "",
      full_name: (user.user_metadata?.full_name as string) ?? null,
      avatar_url: null,
      created_at: new Date().toISOString(),
    }
  );
}

export async function listDocuments(options?: {
  view?: "home" | "mine" | "shared" | "recent" | "starred" | "trash";
  q?: string;
}): Promise<DocumentListItem[]> {
  const { supabase, user } = await requireUser();
  const view = options?.view ?? "home";
  const q = options?.q?.trim().toLowerCase();

  let owned: DocumentListItem[] = [];
  if (view !== "shared") {
    let query = supabase
      .from("documents")
      .select("id,title,content_json,owner_id,is_starred,is_trashed,created_at,updated_at")
      .order("updated_at", { ascending: false });

    if (view === "trash") {
      query = query.eq("owner_id", user.id).eq("is_trashed", true);
    } else {
      query = query.eq("owner_id", user.id).eq("is_trashed", false);
      if (view === "starred") query = query.eq("is_starred", true);
    }

    const { data, error } = await query;
    if (error) throw new Error(error.message);
    owned = (data ?? []).map((d) => ({ ...d, permission: "owner" as const }));
  }

  let shared: DocumentListItem[] = [];
  if (view === "home" || view === "shared" || view === "recent" || view === "starred") {
    const { data: shareRows, error: shareErr } = await supabase
      .from("document_shares")
      .select("permission, document:documents(id,title,content_json,owner_id,is_starred,is_trashed,created_at,updated_at,owner:profiles!documents_owner_id_fkey(id,email,full_name))")
      .eq("shared_with_user_id", user.id);

    if (shareErr) throw new Error(shareErr.message);

    shared = (shareRows ?? [])
      .map((row: any) => {
        const doc = row.document;
        if (!doc || doc.is_trashed) return null;
        if (view === "starred" && !doc.is_starred) return null;
        return {
          id: doc.id,
          title: doc.title,
          content_json: doc.content_json,
          owner_id: doc.owner_id,
          is_starred: doc.is_starred,
          is_trashed: doc.is_trashed,
          created_at: doc.created_at,
          updated_at: doc.updated_at,
          owner: doc.owner ?? null,
          permission: row.permission as "editor" | "viewer",
        } satisfies DocumentListItem;
      })
      .filter(Boolean) as DocumentListItem[];
  }

  let combined = view === "shared" ? shared : view === "mine" || view === "trash" ? owned : [...owned, ...shared];

  const seen = new Set<string>();
  combined = combined.filter((d) => {
    if (seen.has(d.id)) return false;
    seen.add(d.id);
    return true;
  });

  if (q) {
    combined = combined.filter((d) => d.title.toLowerCase().includes(q));
  }

  combined.sort((a, b) => +new Date(b.updated_at) - +new Date(a.updated_at));

  if (view === "recent") {
    combined = combined.slice(0, 20);
  }

  if (view !== "shared" && owned.length > 0) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("id,email,full_name")
      .eq("id", user.id)
      .maybeSingle();
    combined = combined.map((d) =>
      d.owner_id === user.id ? { ...d, owner: profile ?? d.owner ?? null } : d
    );
  }

  const ownedIds = combined.filter((d) => d.permission === "owner").map((d) => d.id);
  if (ownedIds.length > 0) {
    const { data: shareCounts } = await supabase
      .from("document_shares")
      .select("document_id")
      .in("document_id", ownedIds);
    const counts = new Map<string, number>();
    for (const row of shareCounts ?? []) {
      counts.set(row.document_id, (counts.get(row.document_id) ?? 0) + 1);
    }
    combined = combined.map((d) => ({ ...d, shared_count: counts.get(d.id) ?? 0 }));
  }

  return combined;
}

export async function getDocument(id: string): Promise<DocumentWithMeta | null> {
  const { supabase, user } = await requireUser();

  const { data: doc, error } = await supabase
    .from("documents")
    .select("id,title,content_json,owner_id,is_starred,is_trashed,created_at,updated_at,owner:profiles!documents_owner_id_fkey(id,email,full_name)")
    .eq("id", id)
    .maybeSingle();

  if (error) throw new Error(error.message);
  if (!doc) return null;

  let permission: "owner" | "editor" | "viewer" = "viewer";
  if (doc.owner_id === user.id) {
    permission = "owner";
  } else {
    const { data: share } = await supabase
      .from("document_shares")
      .select("permission")
      .eq("document_id", id)
      .eq("shared_with_user_id", user.id)
      .maybeSingle();
    if (!share) return null;
    permission = share.permission as "editor" | "viewer";
  }

  let shares: ShareWithProfile[] = [];
  if (permission === "owner") {
    const { data: shareRows } = await supabase
      .from("document_shares")
      .select("id,document_id,shared_with_user_id,permission,created_at,profile:profiles!document_shares_shared_with_user_id_fkey(id,email,full_name,avatar_url)")
      .eq("document_id", id)
      .order("created_at", { ascending: false });
    shares = (shareRows as any as ShareWithProfile[]) ?? [];
  }

  const owner = Array.isArray((doc as any).owner) ? (doc as any).owner[0] : (doc as any).owner;
  return {
    ...(doc as any),
    owner: owner ?? null,
    permission,
    shares,
  } as DocumentWithMeta;
}

export async function createDocumentAction(formData?: FormData): Promise<void> {
  const { supabase, user } = await requireUser();
  const rawTitle = (formData?.get("title") as string | null) ?? null;
  const parsed = createDocumentSchema.safeParse({
    title: rawTitle || undefined,
  });
  const title = parsed.success && parsed.data.title ? parsed.data.title : "Untitled document";

  const { data, error } = await supabase
    .from("documents")
    .insert({
      title,
      owner_id: user.id,
      content_json: EMPTY_DOC,
    })
    .select("id")
    .single();

  if (error || !data) {
    throw new Error(error?.message || "Failed to create document.");
  }

  revalidatePath("/");
  redirect(`/documents/${data.id}`);
}

export async function createDocumentFromContentAction(input: {
  title: string;
  content_json: unknown;
}): Promise<ActionResult<{ id: string }>> {
  try {
    const { supabase, user } = await requireUser();
    const title = input.title?.trim() || "Untitled document";
    const { data, error } = await supabase
      .from("documents")
      .insert({
        title: title.slice(0, 200),
        owner_id: user.id,
        content_json: (input.content_json as any) ?? EMPTY_DOC,
      })
      .select("id")
      .single();
    if (error || !data) return { ok: false, error: error?.message || "Could not create document." };
    revalidatePath("/");
    return { ok: true, data: { id: data.id } };
  } catch (e: any) {
    return { ok: false, error: e?.message || "Could not create document." };
  }
}

export async function renameDocumentAction(input: {
  id: string;
  title: string;
}): Promise<ActionResult> {
  try {
    const parsed = renameDocumentSchema.safeParse(input);
    if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message || "Invalid input." };
    const { supabase } = await requireUser();
    const doc = await getDocument(parsed.data.id);
    if (!doc) return { ok: false, error: "Document not found." };
    if (doc.permission === "viewer") return { ok: false, error: "You do not have permission to rename this document." };

    const { error } = await supabase
      .from("documents")
      .update({ title: parsed.data.title })
      .eq("id", parsed.data.id);
    if (error) return { ok: false, error: error.message };
    revalidatePath("/");
    revalidatePath(`/documents/${parsed.data.id}`);
    return { ok: true, data: undefined };
  } catch (e: any) {
    return { ok: false, error: e?.message || "Could not rename document." };
  }
}

export async function toggleStarAction(input: {
  id: string;
  isStarred: boolean;
}): Promise<ActionResult> {
  try {
    const { supabase } = await requireUser();
    const { error } = await supabase
      .from("documents")
      .update({ is_starred: input.isStarred })
      .eq("id", input.id);
    if (error) return { ok: false, error: error.message };
    revalidatePath("/");
    return { ok: true, data: undefined };
  } catch (e: any) {
    return { ok: false, error: e?.message || "Could not update document." };
  }
}

export async function trashDocumentAction(input: { id: string }): Promise<ActionResult> {
  try {
    const { supabase, user } = await requireUser();
    const { data: doc } = await supabase
      .from("documents")
      .select("owner_id")
      .eq("id", input.id)
      .maybeSingle();
    if (!doc || doc.owner_id !== user.id) return { ok: false, error: "Only the owner can delete this document." };

    const { error } = await supabase
      .from("documents")
      .update({ is_trashed: true })
      .eq("id", input.id);
    if (error) return { ok: false, error: error.message };
    revalidatePath("/");
    return { ok: true, data: undefined };
  } catch (e: any) {
    return { ok: false, error: e?.message || "Could not delete document." };
  }
}

export async function restoreDocumentAction(input: { id: string }): Promise<ActionResult> {
  try {
    const { supabase, user } = await requireUser();
    const { data: doc } = await supabase.from("documents").select("owner_id").eq("id", input.id).maybeSingle();
    if (!doc || doc.owner_id !== user.id) return { ok: false, error: "Only the owner can restore this document." };
    const { error } = await supabase.from("documents").update({ is_trashed: false }).eq("id", input.id);
    if (error) return { ok: false, error: error.message };
    revalidatePath("/");
    return { ok: true, data: undefined };
  } catch (e: any) {
    return { ok: false, error: e?.message || "Could not restore document." };
  }
}

export async function deleteDocumentPermanentlyAction(input: { id: string }): Promise<ActionResult> {
  try {
    const { supabase, user } = await requireUser();
    const { data: doc } = await supabase.from("documents").select("owner_id").eq("id", input.id).maybeSingle();
    if (!doc || doc.owner_id !== user.id) return { ok: false, error: "Only the owner can delete this document." };
    const { error } = await supabase.from("documents").delete().eq("id", input.id);
    if (error) return { ok: false, error: error.message };
    revalidatePath("/");
    return { ok: true, data: undefined };
  } catch (e: any) {
    return { ok: false, error: e?.message || "Could not delete document." };
  }
}

export async function saveDocumentContentAction(input: {
  id: string;
  content_json: unknown;
  title?: string;
}): Promise<ActionResult<{ updated_at: string }>> {
  try {
    const { supabase } = await requireUser();
    const doc = await getDocument(input.id);
    if (!doc) return { ok: false, error: "Document not found." };
    if (doc.permission === "viewer") return { ok: false, error: "You have view-only access to this document." };

    const payload: Record<string, unknown> = {
      content_json: input.content_json,
    };
    if (typeof input.title === "string") {
      const t = input.title.trim();
      if (t.length > 0 && t.length <= 200) payload.title = t;
    }

    const { data, error } = await supabase
      .from("documents")
      .update(payload)
      .eq("id", input.id)
      .select("updated_at")
      .single();

    if (error) return { ok: false, error: error.message };
    return { ok: true, data: { updated_at: data.updated_at } };
  } catch (e: any) {
    return { ok: false, error: e?.message || "Could not save document." };
  }
}

export async function shareDocumentAction(input: {
  documentId: string;
  email: string;
  permission: "editor" | "viewer";
}): Promise<ActionResult> {
  try {
    const parsed = shareDocumentSchema.safeParse(input);
    if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message || "Invalid input." };

    const { supabase, user } = await requireUser();

    const { data: doc } = await supabase
      .from("documents")
      .select("id, owner_id")
      .eq("id", parsed.data.documentId)
      .maybeSingle();
    if (!doc || doc.owner_id !== user.id) {
      return { ok: false, error: "Only the document owner can manage sharing." };
    }

    const { data: targetProfile } = await supabase
      .from("profiles")
      .select("id, email")
      .ilike("email", parsed.data.email)
      .maybeSingle();

    if (!targetProfile) {
      return { ok: false, error: "No user found with that email. Ask them to sign up first." };
    }
    if (targetProfile.id === user.id) {
      return { ok: false, error: "You already own this document." };
    }

    const { error } = await supabase.from("document_shares").upsert(
      {
        document_id: parsed.data.documentId,
        shared_with_user_id: targetProfile.id,
        permission: parsed.data.permission,
      },
      { onConflict: "document_id,shared_with_user_id" }
    );

    if (error) return { ok: false, error: error.message };
    revalidatePath("/");
    revalidatePath(`/documents/${parsed.data.documentId}`);
    return { ok: true, data: undefined };
  } catch (e: any) {
    return { ok: false, error: e?.message || "Could not share document." };
  }
}

export async function revokeShareAction(input: {
  documentId: string;
  shareId: string;
}): Promise<ActionResult> {
  try {
    const parsed = revokeShareSchema.safeParse(input);
    if (!parsed.success) return { ok: false, error: "Invalid request." };
    const { supabase, user } = await requireUser();
    const { data: doc } = await supabase
      .from("documents")
      .select("id, owner_id")
      .eq("id", parsed.data.documentId)
      .maybeSingle();
    if (!doc || doc.owner_id !== user.id) {
      return { ok: false, error: "Only the document owner can manage sharing." };
    }
    const { error } = await supabase
      .from("document_shares")
      .delete()
      .eq("id", parsed.data.shareId)
      .eq("document_id", parsed.data.documentId);
    if (error) return { ok: false, error: error.message };
    revalidatePath("/");
    revalidatePath(`/documents/${parsed.data.documentId}`);
    return { ok: true, data: undefined };
  } catch (e: any) {
    return { ok: false, error: e?.message || "Could not revoke access." };
  }
}

export async function importDocumentAction(formData: FormData): Promise<ActionResult<{ id: string }>> {
  try {
    const { supabase, user } = await requireUser();
    const file = formData.get("file");
    if (!(file instanceof File)) return { ok: false, error: "No file provided." };
    if (!file.name || !isAllowedFilename(file.name)) {
      return { ok: false, error: "Unsupported file type. Upload a .txt, .md, or .docx file." };
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      return { ok: false, error: "File is too large. Maximum size is 5 MB." };
    }

    const ext = file.name.toLowerCase().split(".").pop();
    let contentJson: unknown;

    if (ext === "txt" || ext === "md") {
      const text = await file.text();
      contentJson = plainTextToTiptap(text);
    } else if (ext === "docx") {
      const mammoth = await import("mammoth");
      const arrayBuffer = await file.arrayBuffer();
      const result = await mammoth.extractRawText({ arrayBuffer });
      const text = (result.value || "").trim();
      if (!text) {
        return { ok: false, error: "Could not extract text from this DOCX file. The file may be empty or contain unsupported content." };
      }
      contentJson = plainTextToTiptap(text);
    } else {
      return { ok: false, error: "Unsupported file type." };
    }

    const title = titleFromFilename(file.name);
    const { data, error } = await supabase
      .from("documents")
      .insert({
        title: title.slice(0, 200),
        owner_id: user.id,
        content_json: contentJson as any,
      })
      .select("id")
      .single();

    if (error || !data) return { ok: false, error: error?.message || "Failed to create document from file." };

    // Best-effort: record attachment metadata (file itself not stored to keep it simple/reliable)
    await supabase.from("document_attachments").insert({
      document_id: data.id,
      uploaded_by: user.id,
      filename: file.name,
      storage_path: `imports/${user.id}/${data.id}/${file.name}`,
      file_size: file.size,
      mime_type: file.type || "application/octet-stream",
    });

    revalidatePath("/");
    return { ok: true, data: { id: data.id } };
  } catch (e: any) {
    return { ok: false, error: e?.message || "Could not import file." };
  }
}

