# Ajaia Docs

**Create, organize, and collaborate on documents.**

Ajaia Docs is a lightweight collaborative document editor built for the Ajaia Full Stack Product Engineer assessment. It provides a focused writing workspace with real authentication, persistent Supabase storage, rich-text editing, document import, and owner-managed sharing with editor/viewer permissions.

## Features

- **Authentication**: Email/password sign up, sign in, sign out, session persistence, protected routes (Supabase Auth).
- **Document management**: Create, open, rename, star/unstar, move to trash, restore, delete permanently, search, and filtered views (Home, My Documents, Shared With Me, Recent, Starred, Trash).
- **Rich-text editor**: Tiptap editor with bold, italic, underline, H1/H2/H3, paragraphs, bullet/numbered lists, text alignment, links, undo/redo, and clear formatting.
- **Autosave**: Debounced saves (900ms) with save-status indicator (Saving/Saved/Error), last-saved time, and flush on page hide/unload. Manual save with Ctrl/Cmd+S.
- **File import**: Upload `.txt`, `.md`, or `.docx` (max 5 MB) to create an editable document. DOCX text is extracted with `mammoth`.
- **Sharing & permissions**: Owners share by registered user email with **Editor** or **Viewer** access, can view collaborators, and revoke access. Permissions are enforced in server actions and Supabase RLS.
- **Persistence**: Documents, profiles, shares, and attachment metadata are stored in Supabase Postgres.
- **UI/UX**: Responsive dashboard/editor, sidebar navigation, dialogs, toasts, skeleton loading, empty/error states, and accessible focus styles.

## Tech Stack

- **Frontend**: Next.js (App Router), React, TypeScript, Tailwind CSS v4, Lucide icons, Tiptap, Sonner
- **Backend**: Next.js Server Actions + Route Handlers
- **Data/Auth/Storage**: Supabase (PostgreSQL, Auth, Storage bucket/policies, RLS)
- **Validation**: Zod
- **Testing**: Vitest + Testing Library (unit), Playwright (E2E smoke)
- **Deployment target**: Vercel + Supabase (free tier)

## Screenshots

Screenshots of the live app are in the `screenshots/` folder:
- `screenshots/dashboard.png` - Dashboard
- `screenshots/editor.png` - Editor
- `screenshots/sharing.png` - Share dialog / permissions

## Prerequisites

- Node.js 20+ (tested on Node 26)
- npm
- A Supabase project (free tier)

## Local Setup

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Configure environment**
   ```bash
   cp .env.example .env.local
   ```
   Fill in:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `NEXT_PUBLIC_APP_URL` (e.g. `http://localhost:3000`)

3. **Set up Supabase database**
   - Create a Supabase project.
   - In Supabase SQL Editor, run `supabase/migrations/0001_init.sql`.
   - This creates tables (`profiles`, `documents`, `document_shares`, `document_attachments`), triggers, RLS policies, helper functions, and the `document-uploads` storage bucket/policies.

4. **Configure Supabase Auth**
   - Enable Email provider in Supabase Auth.
   - For local testing you may disable email confirmation, or confirm via the emailed link.
   - Add redirect URL: `http://localhost:3000/auth/callback` (and your production URL when deployed).

5. **Run the app**
   ```bash
   npm run dev
   ```
   Open http://localhost:3000.

## Test Accounts (for sharing demo)

Supabase Auth passwords cannot be seeded via SQL. Create two accounts through the app Sign Up page:

- **Owner**: `owner@ajaia.test` / `Password123!` (example)
- **Collaborator**: `editor@ajaia.test` / `Password123!` (example)

Then sign in as owner, create/share a document with the collaborator email, and sign in as collaborator to verify Shared With Me + permissions.

## Running Tests

### Unit tests (Vitest)
```bash
npm run test
```
Covers validation rules, upload filename/size checks, import conversion, and utility behavior.

### E2E smoke tests (Playwright)
```bash
npm run test:e2e
```
Notes:
- Included Playwright tests are smoke tests for auth screens/redirect behavior.
- Full authenticated E2E flows (create/edit/share/permission enforcement) require a configured Supabase project and test users. Set `PLAYWRIGHT_BASE_URL` to a running configured environment.

## Build

```bash
npm run build
npm run start
```

## Deployment (Vercel + Supabase)

1. Push this repo to GitHub.
2. Import the project in Vercel.
3. Add Vercel environment variables:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `NEXT_PUBLIC_APP_URL` (your Vercel URL)
4. In Supabase Auth, add production redirect URL:
   - `https://your-app.vercel.app/auth/callback`
5. Apply `supabase/migrations/0001_init.sql` to the production Supabase project.
6. Deploy and verify: sign up, create/edit/save document, import file, share with second user, confirm viewer/editor permissions.

> **Deployment status:** Not deployed from this environment (no Vercel/Supabase credentials). The project is build-ready; follow the steps above to deploy.

## Supported Upload Formats

| Format | Extension | Notes |
|---|---|---|
| Plain text | `.txt` | Imported into editable paragraphs |
| Markdown (basic) | `.md` | Basic headings/lists/paragraphs converted to Tiptap content |
| Word document | `.docx` | Text extracted via `mammoth`; complex formatting simplified |

Limits: max **5 MB**. Invalid type/size returns a clear error.

## Known Limitations

- No real-time collaborative cursors/presence (sharing/permissions are implemented). Concurrent edits use last-save-wins.
- DOCX import extracts text conservatively; complex layouts/images/styles may not fully round-trip.
- Full authenticated E2E permission tests require a live Supabase test environment (not included).
- Profile editing UI is minimal (name comes from signup metadata).
- Trash is owner-only soft-delete (no auto-purge schedule).

## Project Structure

See [ARCHITECTURE.md](./ARCHITECTURE.md).

