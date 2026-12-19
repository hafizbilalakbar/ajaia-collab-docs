"use client";

import * as React from "react";
import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Underline from "@tiptap/extension-underline";
import Link from "@tiptap/extension-link";
import Placeholder from "@tiptap/extension-placeholder";
import TextAlign from "@tiptap/extension-text-align";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Star,
  Share2,
  MoreHorizontal,
  Cloud,
  CloudOff,
  CheckCircle2,
  Loader2,
  Eye,
  Pencil,
  Trash2,
} from "lucide-react";
import { EditorToolbar } from "./toolbar";
import { Button } from "@/components/ui/button";
import { Dropdown, DropdownItem, DropdownSeparator } from "@/components/ui/dropdown";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Avatar } from "@/components/ui/avatar";
import { toast } from "@/components/ui/sonner";
import { cn, formatRelativeTime } from "@/lib/utils";
import type { DocumentWithMeta, Profile } from "@/types";
import {
  saveDocumentContentAction,
  renameDocumentAction,
  toggleStarAction,
  trashDocumentAction,
  shareDocumentAction,
  revokeShareAction,
} from "@/lib/actions/documents";

type SaveState = "idle" | "saving" | "saved" | "error";

export function DocumentEditor({
  document: doc,
  profile,
}: {
  document: DocumentWithMeta;
  profile: Profile;
}) {
  const router = useRouter();
  const [title, setTitle] = React.useState(doc.title);
  const [saveState, setSaveState] = React.useState<SaveState>("idle");
  const [lastSavedAt, setLastSavedAt] = React.useState<string>(doc.updated_at);
  const [isStarred, setIsStarred] = React.useState(doc.is_starred);
  const [shareOpen, setShareOpen] = React.useState(false);
  const [renameOpen, setRenameOpen] = React.useState(false);
  const [deleteOpen, setDeleteOpen] = React.useState(false);
  const [shareEmail, setShareEmail] = React.useState("");
  const [sharePermission, setSharePermission] = React.useState<"editor" | "viewer">("viewer");
  const [shareBusy, setShareBusy] = React.useState(false);
  const [shares, setShares] = React.useState(doc.shares || []);
  const [sharesLoading, setSharesLoading] = React.useState(false);

  const canEdit = doc.permission === "owner" || doc.permission === "editor";
  const isOwner = doc.permission === "owner";

  const saveTimer = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingSave = React.useRef<{ json: unknown; title: string } | null>(null);
  const lastSavedPayload = React.useRef<string>(JSON.stringify({ title: doc.title, content: doc.content_json }));
  const savingRef = React.useRef(false);

  const persist = React.useCallback(async (payload: { json: unknown; title: string }) => {
    const serialized = JSON.stringify({ title: payload.title, content: payload.json });
    if (serialized === lastSavedPayload.current) {
      setSaveState((s) => (s === "saving" ? "saved" : s));
      return;
    }
    if (savingRef.current) {
      pendingSave.current = payload;
      return;
    }
    savingRef.current = true;
    setSaveState("saving");
    const res = await saveDocumentContentAction({
      id: doc.id,
      content_json: payload.json,
      title: payload.title,
    });
    savingRef.current = false;
    if (!res.ok) {
      setSaveState("error");
      // keep pending payload so we can retry on next change/manual action
      pendingSave.current = payload;
      return;
    }
    lastSavedPayload.current = serialized;
    setLastSavedAt(res.data.updated_at);
    setSaveState("saved");
    const next = pendingSave.current;
    pendingSave.current = null;
    if (next) {
      const nextSerialized = JSON.stringify({ title: next.title, content: next.json });
      if (nextSerialized !== lastSavedPayload.current) {
        void persist(next);
      }
    }
  }, [doc.id]);

  const scheduleSave = React.useCallback((payload: { json: unknown; title: string }) => {
    if (!canEdit) return;
    pendingSave.current = payload;
    setSaveState("saving");
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      const next = pendingSave.current;
      if (next) void persist(next);
    }, 900);
  }, [canEdit, persist]);

  // Flush on unmount / page hide
  React.useEffect(() => {
    const flush = () => {
      if (saveTimer.current) {
        clearTimeout(saveTimer.current);
        saveTimer.current = null;
      }
      const next = pendingSave.current;
      if (next) {
        // Best-effort: fire and forget (uses sendBeacon-like behavior not available; rely on server action)
        void persist(next);
      }
    };
    const onVis = () => { if (window.window.document.visibilityState === "hidden") flush(); };
    window.addEventListener("beforeunload", flush);
    document.addEventListener("visibilitychange", onVis);
    return () => {
      window.removeEventListener("beforeunload", flush);
      document.removeEventListener("visibilitychange", onVis);
      flush();
    };
  }, [persist]);

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2, 3] },
      }),
      Underline,
      Link.configure({
        openOnClick: false,
        autolink: true,
        defaultProtocol: "https",
        HTMLAttributes: { rel: "noopener noreferrer nofollow", target: "_blank" },
      }),
      Placeholder.configure({
        placeholder: "Start writing...",
      }),
      TextAlign.configure({
        types: ["heading", "paragraph"],
      }),
    ],
    content: (doc.content_json as any) || { type: "doc", content: [{ type: "paragraph" }] },
    editable: canEdit,
    editorProps: {
      attributes: {
        class: "prose-editor",
        "aria-label": "Document content",
      },
    },
    onUpdate: ({ editor }) => {
      scheduleSave({ json: editor.getJSON(), title: titleRef.current });
    },
  });

  const titleRef = React.useRef(title);
  React.useEffect(() => { titleRef.current = title; }, [title]);

  const handleTitleChange = (value: string) => {
    setTitle(value);
    titleRef.current = value;
    if (editor) {
      scheduleSave({ json: editor.getJSON(), title: value });
    }
  };

  const handleTitleBlur = async () => {
    const trimmed = title.trim() || "Untitled document";
    if (trimmed !== title) setTitle(trimmed);
    if (trimmed !== doc.title) {
      // ensure it's persisted via the normal save path too
      if (editor) scheduleSave({ json: editor.getJSON(), title: trimmed });
    }
  };

  const handleRenameSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) return;
    const res = await renameDocumentAction({ id: doc.id, title: trimmed });
    if (!res.ok) { toast.error(res.error); return; }
    toast.success("Document renamed");
    setRenameOpen(false);
  };

  const handleStar = async () => {
    const next = !isStarred;
    setIsStarred(next);
    const res = await toggleStarAction({ id: doc.id, isStarred: next });
    if (!res.ok) {
      setIsStarred(!next);
      toast.error(res.error);
      return;
    }
  };

  const handleDelete = async () => {
    const res = await trashDocumentAction({ id: doc.id });
    if (!res.ok) { toast.error(res.error); return; }
    toast.success("Moved to trash");
    router.push("/home");
    router.refresh();
  };

  const openShare = async () => {
    setShareOpen(true);
    setSharesLoading(true);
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
    setShareBusy(true);
    const res = await shareDocumentAction({ documentId: doc.id, email: shareEmail, permission: sharePermission });
    setShareBusy(false);
    if (!res.ok) { toast.error(res.error); return; }
    toast.success("Access granted");
    setShareEmail("");
    const r = await fetch(`/api/documents/${doc.id}/shares`, { cache: "no-store" });
    if (r.ok) { const d = await r.json(); setShares(d.shares || []); }
  };

  const handleRevoke = async (shareId: string) => {
    const res = await revokeShareAction({ documentId: doc.id, shareId });
    if (!res.ok) { toast.error(res.error); return; }
    setShares((prev) => prev.filter((s: any) => s.id !== shareId));
    toast.success("Access removed");
  };

  const manualSave = async () => {
    if (!editor || !canEdit) return;
    if (saveTimer.current) { clearTimeout(saveTimer.current); saveTimer.current = null; }
    await persist({ json: editor.getJSON(), title: titleRef.current });
  };

  // Ctrl/Cmd+S
  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        void manualSave();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  return (
    <div className="min-h-screen bg-[#f7f7f5]">
      {/* Top bar */}
      <header className="sticky top-0 z-20 border-b border-stone-200 bg-white/90 backdrop-blur-sm">
        <div className="mx-auto flex h-14 max-w-[1400px] items-center gap-3 px-4 sm:px-6">
          <button
            onClick={() => router.push("/home")}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-stone-600 hover:bg-stone-100 hover:text-stone-900"
            aria-label="Back to documents"
            title="Back to documents"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>

          <div className="flex items-center gap-2 min-w-0 flex-1">
            <div className="hidden sm:flex h-8 w-8 items-center justify-center rounded-lg bg-brand-soft text-brand">
              <span className="text-xs font-semibold">A</span>
            </div>
            <div className="min-w-0 flex-1">
              <input
                value={title}
                onChange={(e) => handleTitleChange(e.target.value)}
                onBlur={handleTitleBlur}
                disabled={!canEdit}
                className="w-full max-w-md truncate bg-transparent text-[15px] font-semibold text-stone-900 outline-none placeholder:text-stone-400 disabled:cursor-default"
                placeholder="Untitled document"
                aria-label="Document title"
              />
              <div className="flex items-center gap-2 text-[11px] text-stone-500">
                <span className="inline-flex items-center gap-1">
                  {doc.permission === "owner" ? (
                    <><Pencil className="h-3 w-3" /> Owner</>
                  ) : doc.permission === "editor" ? (
                    <><Pencil className="h-3 w-3" /> Can edit</>
                  ) : (
                    <><Eye className="h-3 w-3" /> View only</>
                  )}
                </span>
                <span className="text-stone-300">&middot;</span>
                <SaveIndicator state={saveState} lastSavedAt={lastSavedAt} canEdit={canEdit} />
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1 sm:gap-2">
            <button
              onClick={handleStar}
              className={cn(
                "inline-flex h-9 w-9 items-center justify-center rounded-lg transition-colors",
                isStarred ? "text-amber-500 hover:bg-amber-50" : "text-stone-400 hover:bg-stone-100 hover:text-stone-700"
              )}
              aria-label={isStarred ? "Unstar" : "Star"}
              title={isStarred ? "Unstar" : "Star"}
            >
              <Star className={cn("h-4 w-4", isStarred && "fill-current")} />
            </button>

            {isOwner && (
              <Button variant="secondary" size="sm" onClick={openShare} className="hidden sm:inline-flex">
                <Share2 className="h-4 w-4" />
                Share
              </Button>
            )}
            {isOwner && (
              <button
                onClick={openShare}
                className="sm:hidden inline-flex h-9 w-9 items-center justify-center rounded-lg text-stone-600 hover:bg-stone-100"
                aria-label="Share"
              >
                <Share2 className="h-4 w-4" />
              </button>
            )}

            <Dropdown
              align="right"
              trigger={
                <button className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-stone-600 hover:bg-stone-100" aria-label="More actions">
                  <MoreHorizontal className="h-4 w-4" />
                </button>
              }
            >
              {canEdit && <DropdownItem onClick={() => { setRenameOpen(true); }}><Pencil className="h-4 w-4" /> Rename</DropdownItem>}
              {isOwner && <DropdownItem onClick={openShare}><Share2 className="h-4 w-4" /> Share</DropdownItem>}
              {canEdit && <DropdownItem onClick={manualSave}><Cloud className="h-4 w-4" /> Save now</DropdownItem>}
              {isOwner && (
                <>
                  <DropdownSeparator />
                  <DropdownItem destructive onClick={() => setDeleteOpen(true)}><Trash2 className="h-4 w-4" /> Move to trash</DropdownItem>
                </>
              )}
            </Dropdown>
          </div>
        </div>
      </header>

      {/* Editor */}
      <div className="mx-auto max-w-[1100px] px-4 py-6 sm:px-6 sm:py-8">
        <div className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-[0_1px_2px_rgba(0,0,0,0.04)] min-h-[calc(100vh-140px)]">
          {canEdit ? (
            <EditorToolbar editor={editor} />
          ) : (
            <div className="border-b border-stone-200 bg-stone-50 px-4 py-2.5 text-sm text-stone-600 flex items-center gap-2">
              <Eye className="h-4 w-4" />
              You have view-only access to this document.
            </div>
          )}
          <div className="mx-auto max-w-[860px] px-6 sm:px-10 md:px-14">
            <EditorContent editor={editor} />
          </div>
        </div>
        <div className="mt-3 flex items-center justify-between px-1 text-xs text-stone-400">
          <span>{canEdit ? "Changes are saved automatically." : "Ask the owner for edit access to make changes."}</span>
          <span>{canEdit ? "Tip: Ctrl/Cmd + S to save now" : ""}</span>
        </div>
      </div>

      {/* Rename dialog */}
      <Dialog open={renameOpen} onOpenChange={setRenameOpen} title="Rename document">
        <form onSubmit={handleRenameSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="rename-title">Document name</Label>
            <Input id="rename-title" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={200} required autoFocus />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setRenameOpen(false)}>Cancel</Button>
            <Button type="submit">Save</Button>
          </div>
        </form>
      </Dialog>

      {/* Delete dialog */}
      <Dialog open={deleteOpen} onOpenChange={setDeleteOpen} title="Move to trash?" description="You can restore this document from Trash later.">
        <div className="flex justify-end gap-2">
          <Button type="button" variant="secondary" onClick={() => setDeleteOpen(false)}>Cancel</Button>
          <Button type="button" variant="danger" onClick={handleDelete}>Move to trash</Button>
        </div>
      </Dialog>

      {/* Share dialog */}
      <Dialog open={shareOpen} onOpenChange={setShareOpen} title="Share document" description={`Manage who can access “${doc.title}”.`}>
        <div className="space-y-5">
          <form onSubmit={handleShare} className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="share-email-doc">Invite by email</Label>
              <div className="flex gap-2">
                <Input id="share-email-doc" type="email" placeholder="teammate@example.com" value={shareEmail} onChange={(e) => setShareEmail(e.target.value)} className="flex-1" required />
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
                  <Avatar name={doc.owner?.full_name} email={doc.owner?.email} size="sm" />
                  <div className="min-w-0">
                    <p className="text-sm text-stone-900 truncate">{doc.owner?.full_name || doc.owner?.email} {isOwner && <span className="text-stone-400">(you)</span>}</p>
                    <p className="text-xs text-stone-500 truncate">{doc.owner?.email}</p>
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
                      {isOwner && <button onClick={() => handleRevoke(s.id)} className="text-xs text-stone-400 hover:text-red-600 px-1.5 py-1 rounded">Remove</button>}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </Dialog>
    </div>
  );
}

function SaveIndicator({ state, lastSavedAt, canEdit }: { state: SaveState; lastSavedAt: string; canEdit: boolean }) {
  if (!canEdit) return <span>Read only</span>;
  if (state === "saving") {
    return <span className="inline-flex items-center gap-1 text-stone-500"><Loader2 className="h-3 w-3 animate-spin" /> Saving...</span>;
  }
  if (state === "error") {
    return <span className="inline-flex items-center gap-1 text-red-600"><CloudOff className="h-3 w-3" /> Couldn&apos;t save</span>;
  }
  if (state === "saved") {
    return <span className="inline-flex items-center gap-1 text-emerald-700"><CheckCircle2 className="h-3 w-3" /> Saved</span>;
  }
  return <span className="inline-flex items-center gap-1 text-stone-500"><Cloud className="h-3 w-3" /> Saved {formatRelativeTime(lastSavedAt)}</span>;
}





