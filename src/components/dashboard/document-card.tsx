"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  FileText,
  MoreHorizontal,
  Star,
  Pencil,
  Trash2,
  Share2,
  Users,
  RotateCcw,
  XCircle,
} from "lucide-react";
import { cn, formatRelativeTime } from "@/lib/utils";
import type { DocumentListItem } from "@/types";
import { Dropdown, DropdownItem, DropdownSeparator } from "@/components/ui/dropdown";
import { Avatar } from "@/components/ui/avatar";
import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "@/components/ui/sonner";
import {
  renameDocumentAction,
  toggleStarAction,
  trashDocumentAction,
  restoreDocumentAction,
  deleteDocumentPermanentlyAction,
} from "@/lib/actions/documents";

export function DocumentCard({
  doc,
  currentUserId,
  onShare,
  showRestore,
}: {
  doc: DocumentListItem;
  currentUserId: string;
  onShare?: (doc: DocumentListItem) => void;
  showRestore?: boolean;
}) {
  const router = useRouter();
  const [renameOpen, setRenameOpen] = React.useState(false);
  const [deleteOpen, setDeleteOpen] = React.useState(false);
  const [title, setTitle] = React.useState(doc.title);
  const [busy, setBusy] = React.useState(false);

  const isOwner = doc.permission === "owner";
  const canEdit = doc.permission === "owner" || doc.permission === "editor";

  const handleRename = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const res = await renameDocumentAction({ id: doc.id, title });
    setBusy(false);
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    toast.success("Document renamed");
    setRenameOpen(false);
    router.refresh();
  };

  const handleStar = async () => {
    const res = await toggleStarAction({ id: doc.id, isStarred: !doc.is_starred });
    if (!res.ok) { toast.error(res.error); return; }
    router.refresh();
  };

  const handleTrash = async () => {
    setBusy(true);
    const res = await trashDocumentAction({ id: doc.id });
    setBusy(false);
    if (!res.ok) { toast.error(res.error); return; }
    toast.success("Moved to trash");
    setDeleteOpen(false);
    router.refresh();
  };

  const handleRestore = async () => {
    const res = await restoreDocumentAction({ id: doc.id });
    if (!res.ok) { toast.error(res.error); return; }
    toast.success("Document restored");
    router.refresh();
  };

  const handleDeleteForever = async () => {
    const res = await deleteDocumentPermanentlyAction({ id: doc.id });
    if (!res.ok) { toast.error(res.error); return; }
    toast.success("Document deleted permanently");
    router.refresh();
  };

  return (
    <>
      <div className="group relative flex flex-col rounded-2xl border border-stone-200 bg-white p-4 transition-all duration-150 hover:border-stone-300 hover:shadow-[0_2px_12px_rgba(0,0,0,0.04)]">
        <div className="flex items-start justify-between gap-3">
          <Link href={`/documents/${doc.id}`} className="flex items-start gap-3 min-w-0 flex-1">
            <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-brand">
              <FileText className="h-4.5 w-4.5" />
            </div>
            <div className="min-w-0">
              <h3 className="truncate text-[15px] font-medium text-stone-900 group-hover:text-brand transition-colors">
                {doc.title || "Untitled document"}
              </h3>
              <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-stone-500">
                <span>{isOwner ? "Owned by you" : `Shared by ${doc.owner?.full_name || doc.owner?.email || "someone"}`}</span>
                <span className="text-stone-300">&middot;</span>
                <span>{formatRelativeTime(doc.updated_at)}</span>
              </div>
            </div>
          </Link>

          <div className="flex items-center gap-1">
            {!doc.is_trashed && (
              <button
                onClick={handleStar}
                className={cn(
                  "inline-flex h-8 w-8 items-center justify-center rounded-md transition-colors",
                  doc.is_starred ? "text-amber-500 hover:bg-amber-50" : "text-stone-300 hover:bg-stone-100 hover:text-stone-500"
                )}
                aria-label={doc.is_starred ? "Unstar" : "Star"}
                title={doc.is_starred ? "Unstar" : "Star"}
              >
                <Star className={cn("h-4 w-4", doc.is_starred && "fill-current")} />
              </button>
            )}
            <Dropdown
              align="right"
              trigger={
                <button
                  className="inline-flex h-8 w-8 items-center justify-center rounded-md text-stone-400 hover:bg-stone-100 hover:text-stone-700 transition-colors"
                  aria-label="More actions"
                >
                  <MoreHorizontal className="h-4 w-4" />
                </button>
              }
            >
              <DropdownItem onClick={() => router.push(`/documents/${doc.id}`)}>
                <FileText className="h-4 w-4" /> Open
              </DropdownItem>
              {canEdit && !doc.is_trashed && (
                <DropdownItem onClick={() => { setTitle(doc.title); setRenameOpen(true); }}>
                  <Pencil className="h-4 w-4" /> Rename
                </DropdownItem>
              )}
              {isOwner && !doc.is_trashed && onShare && (
                <DropdownItem onClick={() => onShare(doc)}>
                  <Share2 className="h-4 w-4" /> Share
                </DropdownItem>
              )}
              {!doc.is_trashed && (
                <DropdownItem onClick={handleStar}>
                  <Star className="h-4 w-4" /> {doc.is_starred ? "Unstar" : "Star"}
                </DropdownItem>
              )}
              {showRestore && isOwner && (
                <>
                  <DropdownSeparator />
                  <DropdownItem onClick={handleRestore}>
                    <RotateCcw className="h-4 w-4" /> Restore
                  </DropdownItem>
                  <DropdownItem destructive onClick={handleDeleteForever}>
                    <XCircle className="h-4 w-4" /> Delete permanently
                  </DropdownItem>
                </>
              )}
              {isOwner && !doc.is_trashed && (
                <>
                  <DropdownSeparator />
                  <DropdownItem destructive onClick={() => setDeleteOpen(true)}>
                    <Trash2 className="h-4 w-4" /> Move to trash
                  </DropdownItem>
                </>
              )}
            </Dropdown>
          </div>
        </div>

        <div className="mt-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span
              className={cn(
                "inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium",
                isOwner
                  ? "bg-stone-100 text-stone-600"
                  : doc.permission === "editor"
                    ? "bg-emerald-50 text-emerald-700"
                    : "bg-sky-50 text-sky-700"
              )}
            >
              {isOwner ? "Owner" : doc.permission === "editor" ? "Can edit" : "Can view"}
            </span>
            {isOwner && (doc.shared_count ?? 0) > 0 && (
              <span className="inline-flex items-center gap-1 text-[11px] text-stone-500">
                <Users className="h-3 w-3" />
                Shared
              </span>
            )}
          </div>
          {!isOwner && doc.owner && (
            <Avatar name={doc.owner.full_name} email={doc.owner.email} size="sm" />
          )}
        </div>
      </div>

      <Dialog open={renameOpen} onOpenChange={setRenameOpen} title="Rename document" description="Give this document a clear name.">
        <form onSubmit={handleRename} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor={`rename-${doc.id}`}>Document name</Label>
            <Input id={`rename-${doc.id}`} value={title} onChange={(e) => setTitle(e.target.value)} maxLength={200} required autoFocus />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setRenameOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={busy || !title.trim()}>{busy ? "Saving..." : "Save"}</Button>
          </div>
        </form>
      </Dialog>

      <Dialog open={deleteOpen} onOpenChange={setDeleteOpen} title="Move to trash?" description="You can restore this document from Trash later. Only you can do this.">
        <div className="flex justify-end gap-2">
          <Button type="button" variant="secondary" onClick={() => setDeleteOpen(false)}>Cancel</Button>
          <Button type="button" variant="danger" onClick={handleTrash} disabled={busy}>{busy ? "Moving..." : "Move to trash"}</Button>
        </div>
      </Dialog>
    </>
  );
}
