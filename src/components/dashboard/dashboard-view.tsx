"use client";

import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Plus, Upload, FileText, FolderOpen } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "@/components/ui/sonner";
import { DocumentCard } from "./document-card";
import type { DocumentListItem, Profile } from "@/types";
import { createDocumentAction, importDocumentAction, shareDocumentAction, revokeShareAction, listDocuments } from "@/lib/actions/documents";
import { cn } from "@/lib/utils";
import { Avatar } from "@/components/ui/avatar";
import { formatRelativeTime } from "@/lib/utils";

export function DashboardView({
  profile,
  documents,
  view,
  query,
}: {
  profile: Profile;
  documents: DocumentListItem[];
  view: "home" | "mine" | "shared" | "recent" | "starred" | "trash";
  query?: string;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [uploadOpen, setUploadOpen] = React.useState(false);
  const [shareDoc, setShareDoc] = React.useState<DocumentListItem | null>(null);
  const [shareEmail, setShareEmail] = React.useState("");
  const [sharePermission, setSharePermission] = React.useState<"editor" | "viewer">("viewer");
  const [shareBusy, setShareBusy] = React.useState(false);
  const [importBusy, setImportBusy] = React.useState(false);
  const [shares, setShares] = React.useState<any[]>([]);
  const [sharesLoading, setSharesLoading] = React.useState(false);
  const fileRef = React.useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    if (searchParams.get("upload") === "1") setUploadOpen(true);
  }, [searchParams]);

  const handleNew = async () => {
    await createDocumentAction(new FormData());
  };

  const handleImport = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const file = fileRef.current?.files?.[0];
    if (!file) { toast.error("Choose a file to import."); return; }
    setImportBusy(true);
    const fd = new FormData();
    fd.append("file", file);
    const res = await importDocumentAction(fd);
    setImportBusy(false);
    if (!res.ok) { toast.error(res.error); return; }
    toast.success("Document imported");
    setUploadOpen(false);
    router.push(`/documents/${res.data.id}`);
    router.refresh();
  };

  const openShare = async (doc: DocumentListItem) => {
    setShareDoc(doc);
    setShareEmail("");
    setSharePermission("viewer");
    setShares([]);
    setSharesLoading(true);
    // Load shares via a lightweight fetch to a route? Simpler: use server action through an API route.
    try {
      const res = await fetch(`/api/documents/${doc.id}/shares`, { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setShares(data.shares || []);
      }
    } finally {
      setSharesLoading(false);
    }
  };

  const handleShare = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!shareDoc) return;
    setShareBusy(true);
    const res = await shareDocumentAction({ documentId: shareDoc.id, email: shareEmail, permission: sharePermission });
    setShareBusy(false);
    if (!res.ok) { toast.error(res.error); return; }
    toast.success("Access granted");
    setShareEmail("");
    // refresh shares
    const r = await fetch(`/api/documents/${shareDoc.id}/shares`, { cache: "no-store" });
    if (r.ok) { const d = await r.json(); setShares(d.shares || []); }
    router.refresh();
  };

  const handleRevoke = async (shareId: string) => {
    if (!shareDoc) return;
    const res = await revokeShareAction({ documentId: shareDoc.id, shareId });
    if (!res.ok) { toast.error(res.error); return; }
    toast.success("Access removed");
    setShares((prev) => prev.filter((s) => s.id !== shareId));
    router.refresh();
  };

  const heading =
    view === "mine" ? "My documents"
    : view === "shared" ? "Shared with me"
    : view === "recent" ? "Recent"
    : view === "starred" ? "Starred"
    : view === "trash" ? "Trash"
    : `Welcome back${profile.full_name ? `, ${profile.full_name.split(" ")[0]}` : ""}`;

  const subheading =
    view === "home" ? "Create, organize, and collaborate on documents."
    : view === "shared" ? "Documents others have shared with you."
    : view === "trash" ? "Documents you've moved to trash."
    : view === "starred" ? "Documents you've marked as important."
    : view === "recent" ? "Documents you've worked on recently."
    : "Documents you own.";

  const ownedDocs = documents.filter((d) => d.permission === "owner");
  const sharedDocs = documents.filter((d) => d.permission !== "owner");
  const showSections = view === "home" && !query;

  return (
    <div className="mx-auto max-w-7xl space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-medium text-brand mb-1.5">Ajaia Docs</p>
          <h1 className="text-3xl font-semibold tracking-tight text-stone-900">{heading}</h1>
          <p className="mt-2 text-sm text-stone-500">{subheading}</p>
        </div>
        {view !== "trash" && (
          <div className="flex items-center gap-2">
            <Button variant="secondary" onClick={() => setUploadOpen(true)}>
              <Upload className="h-4 w-4" /> Upload
            </Button>
            <Button onClick={handleNew}>
              <Plus className="h-4 w-4" /> New document
            </Button>
          </div>
        )}
      </div>

      {query && (
        <p className="text-sm text-stone-500">
          Showing results for <span className="font-medium text-stone-800">“{query}”</span>
        </p>
      )}

      {documents.length === 0 ? (
        <EmptyState view={view} query={query} onNew={handleNew} onUpload={() => setUploadOpen(true)} />
      ) : showSections ? (
        <div className="space-y-10">
          {ownedDocs.length > 0 && (
            <section>
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-sm font-semibold text-stone-900">My documents</h2>
                <span className="text-xs text-stone-500">{ownedDocs.length} {ownedDocs.length === 1 ? "document" : "documents"}</span>
              </div>
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {ownedDocs.map((doc) => (
                  <DocumentCard key={doc.id} doc={doc} currentUserId={profile.id} onShare={openShare} />
                ))}
              </div>
            </section>
          )}
          {sharedDocs.length > 0 && (
            <section>
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-sm font-semibold text-stone-900">Shared with me</h2>
                <span className="text-xs text-stone-500">{sharedDocs.length} {sharedDocs.length === 1 ? "document" : "documents"}</span>
              </div>
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {sharedDocs.map((doc) => (
                  <DocumentCard key={doc.id} doc={doc} currentUserId={profile.id} />
                ))}
              </div>
            </section>
          )}
          {ownedDocs.length === 0 && sharedDocs.length === 0 && (
            <EmptyState view={view} query={query} onNew={handleNew} onUpload={() => setUploadOpen(true)} />
          )}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {documents.map((doc) => (
            <DocumentCard
              key={doc.id}
              doc={doc}
              currentUserId={profile.id}
              onShare={doc.permission === "owner" ? openShare : undefined}
              showRestore={view === "trash"}
            />
          ))}
        </div>
      )}

      {/* Upload dialog */}
      <Dialog open={uploadOpen} onOpenChange={setUploadOpen} title="Import a document" description="Create a new document from a .txt, .md, or .docx file (max 5 MB).">
        <form onSubmit={handleImport} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="file-upload">File</Label>
            <Input id="file-upload" ref={fileRef} type="file" accept=".txt,.md,.docx,text/plain,text/markdown,application/vnd.openxmlformats-officedocument.wordprocessingml.document" />
            <p className="text-xs text-stone-500">Supported: .txt, .md, .docx. Content will be converted into an editable document.</p>
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setUploadOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={importBusy}>{importBusy ? "Importing..." : "Import document"}</Button>
          </div>
        </form>
      </Dialog>

      {/* Share dialog */}
      <Dialog open={!!shareDoc} onOpenChange={(o) => { if (!o) setShareDoc(null); }} title="Share document" description={shareDoc ? `Manage who can access “${shareDoc.title}”.` : undefined}>
        {shareDoc && (
          <div className="space-y-5">
            <form onSubmit={handleShare} className="space-y-3">
              <div className="space-y-1.5">
                <Label htmlFor="share-email">Invite by email</Label>
                <div className="flex gap-2">
                  <Input id="share-email" type="email" placeholder="teammate@example.com" value={shareEmail} onChange={(e) => setShareEmail(e.target.value)} className="flex-1" required />
                  <select
                    value={sharePermission}
                    onChange={(e) => setSharePermission(e.target.value as "editor" | "viewer")}
                    className="h-10 rounded-[10px] border border-stone-200 bg-white px-3 text-sm text-stone-800 focus:outline-none focus:ring-2 focus:ring-brand/25"
                    aria-label="Permission"
                  >
                    <option value="viewer">Can view</option>
                    <option value="editor">Can edit</option>
                  </select>
                </div>
                <p className="text-xs text-stone-500">The person must already have an Ajaia Docs account.</p>
              </div>
              <div className="flex justify-end">
                <Button type="submit" disabled={shareBusy || !shareEmail.trim()}>{shareBusy ? "Sharing..." : "Share"}</Button>
              </div>
            </form>

            <div className="border-t border-stone-100 pt-4">
              <p className="text-sm font-medium text-stone-800 mb-3">People with access</p>
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-3 rounded-lg px-2 py-2">
                  <div className="flex items-center gap-3 min-w-0">
                    <Avatar name={profile.full_name} email={profile.email} size="sm" />
                    <div className="min-w-0">
                      <p className="text-sm text-stone-900 truncate">{profile.full_name || profile.email} <span className="text-stone-400">(you)</span></p>
                      <p className="text-xs text-stone-500 truncate">{profile.email}</p>
                    </div>
                  </div>
                  <span className="text-xs font-medium text-stone-500">Owner</span>
                </div>
                {sharesLoading ? (
                  <p className="text-sm text-stone-500 px-2 py-2">Loading...</p>
                ) : shares.length === 0 ? (
                  <p className="text-sm text-stone-500 px-2 py-2">Not shared with anyone yet.</p>
                ) : (
                  shares.map((s: any) => (
                    <div key={s.id} className="flex items-center justify-between gap-3 rounded-lg px-2 py-2">
                      <div className="flex items-center gap-3 min-w-0">
                        <Avatar name={s.profile?.full_name} email={s.profile?.email} size="sm" />
                        <div className="min-w-0">
                          <p className="text-sm text-stone-900 truncate">{s.profile?.full_name || s.profile?.email || "User"}</p>
                          <p className="text-xs text-stone-500 truncate">{s.profile?.email}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className={cn("text-xs font-medium", s.permission === "editor" ? "text-emerald-700" : "text-stone-500")}>
                          {s.permission === "editor" ? "Can edit" : "Can view"}
                        </span>
                        <button onClick={() => handleRevoke(s.id)} className="text-xs text-stone-400 hover:text-red-600 px-1.5 py-1 rounded">Remove</button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}
      </Dialog>
    </div>
  );
}

function EmptyState({ view, query, onNew, onUpload }: { view: string; query?: string; onNew: () => void; onUpload: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-stone-300 bg-white/60 px-6 py-16 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-stone-100 text-stone-500 mb-4">
        {view === "shared" ? <UsersIcon /> : <FolderOpen className="h-7 w-7" />}
      </div>
      <h2 className="text-lg font-semibold text-stone-900">
        {query ? "No documents found" : view === "shared" ? "Nothing shared with you yet" : view === "trash" ? "Trash is empty" : "No documents yet"}
      </h2>
      <p className="mt-2 max-w-sm text-sm text-stone-500">
        {query
          ? "Try a different search term, or create a new document."
          : view === "shared"
            ? "When someone shares a document with you, it will appear here."
            : view === "trash"
              ? "Documents you delete will show up here before being permanently removed."
              : "Create a new document or import an existing file to get started."}
      </p>
      {!query && view !== "shared" && view !== "trash" && (
        <div className="mt-6 flex items-center gap-3">
          <Button variant="secondary" onClick={onUpload}><Upload className="h-4 w-4" /> Upload file</Button>
          <Button onClick={onNew}><Plus className="h-4 w-4" /> New document</Button>
        </div>
      )}
    </div>
  );
}

function UsersIcon() {
  return (
    <svg className="h-7 w-7" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M22 21v-2a4 4 0 0 0-3-3.87" /><path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </svg>
  );
}
