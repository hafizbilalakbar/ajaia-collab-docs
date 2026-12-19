# Ajaia â€” Full Stack Product Engineer Assignment

## 1. Project Overview
Ajaia Docs is a lightweight collaborative document editor that lets users create, edit, organize, import, and share documents with role-based access. It is built as a real full-stack Next.js + Supabase application with persistent storage, authentication, autosave, and server-enforced permissions.

## 2. Live Application URL
`https://ajaia-collab-docs-psi.vercel.app/login`

## 3. Source Code Repository
`https://github.com/hafizbilalakbar/ajaia-collab-docs.git`

## 4. Core Features
- Email/password authentication (sign up, sign in, sign out, protected routes)
- Document dashboard (My Documents, Shared With Me, Recent, Starred, Trash)
- Create, open, rename, star, trash/restore/delete documents
- Rich-text editor (Tiptap): bold, italic, underline, H1-H3, lists, alignment, links, undo/redo, clear formatting
- Autosave with status indicator and last-saved time
- Import `.txt`, `.md`, `.docx` into editable documents (5 MB limit)
- Sharing by registered user email with Editor/Viewer permissions
- Owner can revoke access; shared users see documents in Shared With Me
- Server-side authorization + Supabase RLS policies

## 5. Technology Stack
- **Frontend**: Next.js (App Router), React, TypeScript, Tailwind CSS v4, Tiptap, Lucide, Sonner
- **Backend**: Next.js Server Actions / Route Handlers
- **Database/Auth/Storage**: Supabase PostgreSQL, Supabase Auth, Supabase Storage (bucket/policies)
- **Validation**: Zod
- **Testing**: Vitest, Testing Library, Playwright (smoke)
- **Deployment**: Vercel + Supabase (target)

## 6. Test Accounts and Credentials
Create these accounts in the deployed/local app (passwords cannot be seeded via SQL):
- **Owner**: `owner@ajaia.test` / `Password123!` (example)
- **Editor/Viewer collaborator**: `editor@ajaia.test` / `Password123!` (example)

> Replace with actual test credentials used in the deployed demo environment if different.

## 7. Local Setup Instructions
1. `npm install`
2. Copy `.env.example` to `.env.local` and set Supabase values
3. Run `supabase/migrations/0001_init.sql` in Supabase SQL Editor
4. Configure Supabase Auth email provider + redirect URL (`http://localhost:3000/auth/callback`)
5. `npm run dev` and open `http://localhost:3000`

Detailed steps: see `README.md`.

## 8. Automated Testing
**Executed locally:**
- `npx tsc --noEmit` âœ… passed
- `npm run build` âœ… passed
- `npm run test` (Vitest) âœ… passed (12 tests)

**Test coverage (unit):**
- Validation schemas (auth/share/rename)
- Upload filename/size rules
- TXT/MD import conversion to Tiptap JSON
- Utility helpers (title formatting, initials, relative time)

**E2E (Playwright):**
- Smoke tests included for login/signup render and auth redirect (`tests/e2e/auth.spec.ts`).
- Full authenticated sharing/permission E2E requires a configured Supabase environment and test users.

## 9. Architecture and Engineering Decisions
- **App Router + Server Actions** for simple, type-safe mutations and server-side enforcement.
- **Supabase RLS + server checks** for defense-in-depth authorization (not UI-only).
- **Tiptap JSON in Postgres** for structured rich-text persistence.
- **Debounced autosave** to balance reliability and DB write volume.
- **DOCX text-first import** for dependable editable output within scope.
- **Soft-delete (trash)** for safer document deletion.

See `ARCHITECTURE.md`.

## 10. AI Workflow
AI (OpenCode) was used to accelerate scaffolding, schema/UI drafting, and documentation. I validated by running typecheck/build/unit tests, fixing build/runtime issues (Suspense for login search params, config mismatch, editor save flush bug), and keeping permissions enforced server-side + RLS. Full details in `AI_WORKFLOW.md`.

## 11. Known Limitations
- No real-time multi-cursor collaboration (last-save-wins for concurrent edits)
- DOCX import is text-structure focused (complex formatting may simplify)
- No live deployment URL/credentials in this environment
- Full authenticated E2E flows depend on a configured Supabase test project

## 12. What I Would Build Next
- Real-time presence/collaboration (Supabase Realtime/Yjs)
- Version history and restore points
- Comments and suggestions mode
- Full-fidelity DOCX import/export
- Workspace/team folders and granular link sharing

## 13. Walkthrough Video URL
`https://ajaia-collab-docs-psi.vercel.app/walkthrough-video.mp4` (3:30 narrated walkthrough; also see `walkthrough-video.txt`)

## 14. Deliverables Included
- `screenshots/` folder (dashboard.png, editor.png, sharing.png)
- Source code (Next.js app)
- `README.md`
- `ARCHITECTURE.md`
- `AI_WORKFLOW.md`
- `SUBMISSION.md`
- `.env.example`
- `walkthrough-video.txt`
- `supabase/migrations/0001_init.sql`
- Automated tests (`tests/unit`, `tests/e2e`) and test config (`vitest.config.ts`, `playwright.config.ts`)

