import { z } from "zod";

export const emailSchema = z.string().trim().email("Enter a valid email address");

export const passwordSchema = z
  .string()
  .min(8, "Password must be at least 8 characters");

export const signUpSchema = z.object({
  fullName: z.string().trim().min(2, "Name must be at least 2 characters").max(80),
  email: emailSchema,
  password: passwordSchema,
});

export const signInSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Password is required"),
});

export const createDocumentSchema = z.object({
  title: z.string().trim().min(1).max(200).optional(),
  content_json: z.unknown().optional(),
});

export const renameDocumentSchema = z.object({
  id: z.string().uuid(),
  title: z.string().trim().min(1, "Title is required").max(200, "Title is too long"),
});

export const updateDocumentSchema = z.object({
  id: z.string().uuid(),
  title: z.string().trim().min(1).max(200).optional(),
  content_json: z.unknown().optional(),
  is_starred: z.boolean().optional(),
  is_trashed: z.boolean().optional(),
});

export const shareDocumentSchema = z.object({
  documentId: z.string().uuid(),
  email: emailSchema,
  permission: z.enum(["editor", "viewer"]),
});

export const revokeShareSchema = z.object({
  documentId: z.string().uuid(),
  shareId: z.string().uuid(),
});

export const ALLOWED_UPLOAD_EXTENSIONS = [".txt", ".md", ".docx"] as const;
export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5MB

export function isAllowedFilename(name: string): boolean {
  const lower = name.toLowerCase();
  return ALLOWED_UPLOAD_EXTENSIONS.some((ext) => lower.endsWith(ext));
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
