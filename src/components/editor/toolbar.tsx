"use client";

import { type Editor } from "@tiptap/react";
import {
  Bold,
  Italic,
  Underline as UnderlineIcon,
  Heading1,
  Heading2,
  Heading3,
  Pilcrow,
  List,
  ListOrdered,
  AlignLeft,
  AlignCenter,
  AlignRight,
  Link as LinkIcon,
  Undo2,
  Redo2,
  RemoveFormatting,
  Unlink,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useCallback, useState } from "react";

function ToolButton({
  onClick,
  active,
  disabled,
  label,
  children,
}: {
  onClick: () => void;
  active?: boolean;
  disabled?: boolean;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      title={label}
      className={cn(
        "inline-flex h-8 w-8 items-center justify-center rounded-md text-stone-600 transition-colors hover:bg-stone-100 hover:text-stone-900 disabled:opacity-40 disabled:pointer-events-none",
        active && "bg-stone-100 text-stone-900"
      )}
    >
      {children}
    </button>
  );
}

function Divider() {
  return <div className="mx-1 h-5 w-px bg-stone-200" aria-hidden="true" />;
}

export function EditorToolbar({ editor, disabled }: { editor: Editor | null; disabled?: boolean }) {
  const [linkOpen, setLinkOpen] = useState(false);
  const [linkUrl, setLinkUrl] = useState("");

  const setLink = useCallback(() => {
    if (!editor) return;
    const previousUrl = editor.getAttributes("link").href as string | undefined;
    setLinkUrl(previousUrl || "");
    setLinkOpen(true);
  }, [editor]);

  const applyLink = useCallback(() => {
    if (!editor) return;
    const url = linkUrl.trim();
    if (url === "") {
      editor.chain().focus().extendMarkRange("link").unsetLink().run();
    } else {
      const href = /^(https?:\/\/|mailto:)/i.test(url) ? url : `https://${url}`;
      editor.chain().focus().extendMarkRange("link").setLink({ href }).run();
    }
    setLinkOpen(false);
    setLinkUrl("");
  }, [editor, linkUrl]);

  if (!editor) return null;

  const off = !!disabled;

  return (
    <div className="sticky top-0 z-10 border-b border-stone-200 bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/85">
      <div className="mx-auto flex max-w-[900px] flex-wrap items-center gap-0.5 px-4 py-2 sm:px-6">
        <ToolButton label="Undo" onClick={() => editor.chain().focus().undo().run()} disabled={off || !editor.can().undo()}>
          <Undo2 className="h-4 w-4" />
        </ToolButton>
        <ToolButton label="Redo" onClick={() => editor.chain().focus().redo().run()} disabled={off || !editor.can().redo()}>
          <Redo2 className="h-4 w-4" />
        </ToolButton>
        <Divider />
        <ToolButton label="Paragraph" onClick={() => editor.chain().focus().setParagraph().run()} active={editor.isActive("paragraph")} disabled={off}>
          <Pilcrow className="h-4 w-4" />
        </ToolButton>
        <ToolButton label="Heading 1" onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()} active={editor.isActive("heading", { level: 1 })} disabled={off}>
          <Heading1 className="h-4 w-4" />
        </ToolButton>
        <ToolButton label="Heading 2" onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()} active={editor.isActive("heading", { level: 2 })} disabled={off}>
          <Heading2 className="h-4 w-4" />
        </ToolButton>
        <ToolButton label="Heading 3" onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()} active={editor.isActive("heading", { level: 3 })} disabled={off}>
          <Heading3 className="h-4 w-4" />
        </ToolButton>
        <Divider />
        <ToolButton label="Bold" onClick={() => editor.chain().focus().toggleBold().run()} active={editor.isActive("bold")} disabled={off}>
          <Bold className="h-4 w-4" />
        </ToolButton>
        <ToolButton label="Italic" onClick={() => editor.chain().focus().toggleItalic().run()} active={editor.isActive("italic")} disabled={off}>
          <Italic className="h-4 w-4" />
        </ToolButton>
        <ToolButton label="Underline" onClick={() => editor.chain().focus().toggleUnderline().run()} active={editor.isActive("underline")} disabled={off}>
          <UnderlineIcon className="h-4 w-4" />
        </ToolButton>
        <Divider />
        <ToolButton label="Bullet list" onClick={() => editor.chain().focus().toggleBulletList().run()} active={editor.isActive("bulletList")} disabled={off}>
          <List className="h-4 w-4" />
        </ToolButton>
        <ToolButton label="Numbered list" onClick={() => editor.chain().focus().toggleOrderedList().run()} active={editor.isActive("orderedList")} disabled={off}>
          <ListOrdered className="h-4 w-4" />
        </ToolButton>
        <Divider />
        <ToolButton label="Align left" onClick={() => editor.chain().focus().setTextAlign("left").run()} active={editor.isActive({ textAlign: "left" })} disabled={off}>
          <AlignLeft className="h-4 w-4" />
        </ToolButton>
        <ToolButton label="Align center" onClick={() => editor.chain().focus().setTextAlign("center").run()} active={editor.isActive({ textAlign: "center" })} disabled={off}>
          <AlignCenter className="h-4 w-4" />
        </ToolButton>
        <ToolButton label="Align right" onClick={() => editor.chain().focus().setTextAlign("right").run()} active={editor.isActive({ textAlign: "right" })} disabled={off}>
          <AlignRight className="h-4 w-4" />
        </ToolButton>
        <Divider />
        <ToolButton label="Add link" onClick={setLink} active={editor.isActive("link")} disabled={off}>
          <LinkIcon className="h-4 w-4" />
        </ToolButton>
        <ToolButton label="Remove link" onClick={() => editor.chain().focus().unsetLink().run()} disabled={off || !editor.isActive("link")}>
          <Unlink className="h-4 w-4" />
        </ToolButton>
        <ToolButton
          label="Clear formatting"
          onClick={() => editor.chain().focus().unsetAllMarks().clearNodes().run()}
          disabled={off}
        >
          <RemoveFormatting className="h-4 w-4" />
        </ToolButton>
      </div>

      {linkOpen && (
        <div className="border-t border-stone-100 bg-stone-50/70 px-4 py-2.5 sm:px-6">
          <div className="mx-auto flex max-w-[900px] items-center gap-2">
            <input
              type="url"
              value={linkUrl}
              onChange={(e) => setLinkUrl(e.target.value)}
              placeholder="https://example.com"
              className="h-9 flex-1 rounded-lg border border-stone-200 bg-white px-3 text-sm text-stone-900 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-brand/20"
              onKeyDown={(e) => {
                if (e.key === "Enter") { e.preventDefault(); applyLink(); }
                if (e.key === "Escape") { setLinkOpen(false); }
              }}
              autoFocus
            />
            <button onClick={applyLink} className="h-9 rounded-lg bg-brand px-3 text-sm font-medium text-white hover:bg-brand-hover">
              Apply
            </button>
            <button onClick={() => { setLinkOpen(false); setLinkUrl(""); }} className="h-9 rounded-lg px-3 text-sm text-stone-600 hover:bg-stone-100">
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
