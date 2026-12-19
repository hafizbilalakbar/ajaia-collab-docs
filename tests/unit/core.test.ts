import { describe, it, expect } from "vitest";
import {
  signInSchema,
  signUpSchema,
  renameDocumentSchema,
  shareDocumentSchema,
  isAllowedFilename,
  MAX_UPLOAD_BYTES,
} from "@/lib/validation";
import { plainTextToTiptap } from "@/lib/documents/import";
import { titleFromFilename, formatRelativeTime, getInitials } from "@/lib/utils";

describe("validation", () => {
  it("accepts valid sign-in input", () => {
    const res = signInSchema.safeParse({ email: "a@b.com", password: "secret" });
    expect(res.success).toBe(true);
  });

  it("rejects invalid sign-in email", () => {
    const res = signInSchema.safeParse({ email: "nope", password: "secret" });
    expect(res.success).toBe(false);
  });

  it("enforces sign-up password length", () => {
    const res = signUpSchema.safeParse({ fullName: "A", email: "a@b.com", password: "short" });
    expect(res.success).toBe(false);
  });

  it("requires a non-empty document title for rename", () => {
    const bad = renameDocumentSchema.safeParse({ id: "550e8400-e29b-41d4-a716-446655440000", title: "   " });
    expect(bad.success).toBe(false);
    const good = renameDocumentSchema.safeParse({ id: "550e8400-e29b-41d4-a716-446655440000", title: "My Doc" });
    expect(good.success).toBe(true);
  });

  it("validates share permissions and email", () => {
    const ok = shareDocumentSchema.safeParse({
      documentId: "550e8400-e29b-41d4-a716-446655440000",
      email: "person@example.com",
      permission: "editor",
    });
    expect(ok.success).toBe(true);

    const badPerm = shareDocumentSchema.safeParse({
      documentId: "550e8400-e29b-41d4-a716-446655440000",
      email: "person@example.com",
      permission: "owner",
    });
    expect(badPerm.success).toBe(false);

    const badEmail = shareDocumentSchema.safeParse({
      documentId: "550e8400-e29b-41d4-a716-446655440000",
      email: "not-an-email",
      permission: "viewer",
    });
    expect(badEmail.success).toBe(false);
  });

  it("validates upload file extensions and size limit constant", () => {
    expect(isAllowedFilename("notes.txt")).toBe(true);
    expect(isAllowedFilename("notes.MD")).toBe(true);
    expect(isAllowedFilename("report.docx")).toBe(true);
    expect(isAllowedFilename("image.png")).toBe(false);
    expect(isAllowedFilename("script.exe")).toBe(false);
    expect(MAX_UPLOAD_BYTES).toBe(5 * 1024 * 1024);
  });
});

describe("document import", () => {
  it("converts plain text into tiptap doc", () => {
    const doc = plainTextToTiptap("Hello world\n\nSecond paragraph");
    expect(doc.type).toBe("doc");
    expect(Array.isArray(doc.content)).toBe(true);
    expect((doc.content as any[]).length).toBeGreaterThan(0);
  });

  it("parses markdown-ish headings and lists", () => {
    const doc = plainTextToTiptap("# Title\n\n- one\n- two\n\n1. first\n2. second");
    const types = (doc.content as any[]).map((n) => n.type);
    expect(types).toContain("heading");
    expect(types).toContain("bulletList");
    expect(types).toContain("orderedList");
  });

  it("returns an empty paragraph for empty input", () => {
    const doc = plainTextToTiptap("   ");
    expect(doc).toEqual({ type: "doc", content: [{ type: "paragraph" }] });
  });
});

describe("utils", () => {
  it("derives titles from filenames", () => {
    expect(titleFromFilename("project-plan_v2.docx")).toBe("Project Plan V2");
    expect(titleFromFilename("notes.txt")).toBe("Notes");
  });

  it("computes initials", () => {
    expect(getInitials("Jane Doe", null)).toBe("JD");
    expect(getInitials(null, "jane@example.com")).toBe("JA");
  });

  it("formats recent times", () => {
    const now = new Date();
    expect(formatRelativeTime(new Date(now.getTime() - 30 * 1000).toISOString())).toBe("Just now");
    expect(formatRelativeTime(new Date(now.getTime() - 5 * 60 * 1000).toISOString())).toBe("5 min ago");
  });
});
