# Architecture — Ajaia Docs

## Overview

Ajaia Docs is a full-stack Next.js App Router application using Supabase for authentication, Postgres persistence, and storage/RLS. The app is server-first for data loading and mutations (Server Actions / Route Handlers), with client components for interactive UI (dashboard actions, Tiptap editor).

## System Architecture

```text
Browser (React UI)
  ├─ Auth pages (/login, /signup)
  ├─ Dashboard (server-rendered lists + client interactions)
  └─ Editor (client Tiptap + autosave)
        │
        ▼
Next.js App Router
  ├─ Middleware (session refresh + route protection)
  ├─ Server Components (data fetch)
  ├─ Server Actions (mutations, validation, authorization)
  └─ Route Handlers (/auth/callback, /api/documents/[id]/shares)
        │
        ▼
Supabase
  ├─ Auth (users/sessions)
  ├─ Postgres (profiles, documents, shares, attachments)
  ├─ RLS policies (row-level access control)
  └─ Storage bucket (document-uploads; policies)
```

## Frontend Structure

- `src/app/(auth)/*` — sign-in/sign-up UI and auth layout.
- `src/app/(app)/layout.tsx` — authenticated app gate; shows setup screen if env vars are missing.
- `src/app/(app)/(dashboard)/*` — dashboard shell + views (home/mine/shared/recent/starred/trash).
- `src/app/(app)/documents/[id]/page.tsx` — document editor page (server fetch + permission-aware render).
- `src/components/layout/*` — sidebar and app shell.
- `src/components/dashboard/*` — document cards/grid, upload/share dialogs.
- `src/components/editor/*` — Tiptap editor and toolbar.
- `src/components/ui/*` — small reusable UI primitives (button/input/dialog/dropdown/avatar/skeleton/sonner).

## Backend Structure

- `src/lib/supabase/*` — Supabase client helpers (browser/server/middleware).
- `src/lib/actions/auth.ts` — sign in/up/out server actions (Zod validated).
- `src/lib/actions/documents.ts` — document CRUD, sharing, import, and save actions.
- `src/app/api/documents/[id]/shares/route.ts` — owner-only share list endpoint used by share dialog.
- `src/app/auth/callback/route.ts` — Supabase auth code exchange.

## Database Schema

Migration: `supabase/migrations/0001_init.sql`

### `profiles`
- `id uuid` PK, references `auth.users(id)`
- `email text` unique
- `full_name text`, `avatar_url text`
- `created_at timestamptz`

Created/updated via `handle_new_user()` trigger on `auth.users` insert.

### `documents`
- `id uuid` PK
- `title text`
- `content_json jsonb` (Tiptap JSON)
- `owner_id uuid` FK -> `profiles.id`
- `is_starred boolean`, `is_trashed boolean`
- `created_at`, `updated_at` (auto-updated trigger)

### `document_shares`
- `id uuid` PK
- `document_id uuid` FK -> `documents.id`
- `shared_with_user_id uuid` FK -> `profiles.id`
- `permission enum('editor','viewer')`
- unique `(document_id, shared_with_user_id)`

### `document_attachments`
- `id uuid` PK
- `document_id uuid`, `uploaded_by uuid`
- `filename`, `storage_path`, `file_size`, `mime_type`, `created_at`

## Authentication

- Supabase email/password auth.
- `middleware.ts` refreshes sessions via `@supabase/ssr` and protects non-auth routes.
- Server actions/pages call `supabase.auth.getUser()` to enforce authenticated access.
- Auth callback route exchanges OAuth/email codes for a session.

## Authorization & Sharing

Permissions are enforced in two layers:

1. **Server-side checks (actions/routes)**
   - Owner-only: share/revoke, trash/restore/delete permanently, share list API.
   - Owner/editor: rename, save content.
   - Viewer: read-only.
   - Share action resolves target by email in `profiles` and blocks sharing with self/non-existent users.

2. **Supabase RLS (database)**
   - `documents` select: owner or shared user.
   - `documents` insert: owner must be `auth.uid()`.
   - `documents` update: owner or editor share (`can_edit_document`).
   - `documents` delete: owner only.
   - `document_shares` select/insert/update/delete restricted to owner (or recipient for select).
   - Helper functions: `is_document_owner`, `has_document_access`, `can_edit_document`.

This ensures hiding UI controls is not the only protection.

## Autosave Design

- Editor is a client component (`DocumentEditor`) using Tiptap.
- On content/title changes, a debounced save (900ms) is scheduled.
- Save state UI: `Saving...`, `Saved`, `Couldn't save`, plus last-saved timestamp.
- Last-saved payload is tracked to avoid redundant writes.
- In-flight saves queue the latest pending payload.
- Flush on `beforeunload` and when tab becomes hidden; manual save via Ctrl/Cmd+S.
- Saves go through `saveDocumentContentAction` (server-side auth + permission check + Zod-shaped payload handling).

## File Upload / Import Workflow

1. User selects `.txt`, `.md`, or `.docx` (max 5 MB) in Upload dialog.
2. Client submits file to `importDocumentAction` server action.
3. Server validates extension and size.
4. Extraction:
   - `.txt/.md`: read text and convert to Tiptap JSON (`plainTextToTiptap`).
   - `.docx`: extract raw text with `mammoth`, then convert to Tiptap JSON.
5. New document is created in `documents` with imported content.
6. Attachment metadata is recorded in `document_attachments` (best-effort).
7. User is redirected to the new editable document.

## Security Decisions

- No service-role key used in app runtime; anon key only on client/server.
- Secrets only via environment variables (`.env.example` provided).
- Zod validation for auth/document/share inputs.
- File type/size validation before import.
- Protected routes via middleware + server-side user checks.
- RLS policies enforce DB-level access.
- Share API checks ownership before returning collaborator data.
- Error messages are user-safe; sensitive internals not exposed.

## Performance & UX Notes

- Server components fetch dashboard/document data.
- Autosave debounced to reduce DB writes.
- Skeleton loading state for dashboard route.
- Responsive layouts for mobile/desktop.
- Minimal, consistent visual system (stone + deep green accent).

## Tradeoffs

- **No realtime collaboration**: kept scope reliable; implemented robust sharing/permissions instead.
- **DOCX import is text-first**: preserves editable content reliably but not full fidelity layout.
- **Attachment metadata stored, source file not required for editing**: simplifies import and avoids storage coupling.
- **Playwright full auth flows not fully automated**: requires live Supabase test environment; smoke coverage included plus unit tests for core rules.