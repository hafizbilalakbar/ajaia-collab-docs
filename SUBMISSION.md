
# Ajaia — Full Stack Product Engineer Assignment

**Candidate:** Bilal Akbar  
**Email:** hafizbilalakbar.dev@gmail.com  
**Role:** Full Stack Product Engineer

---

## 1. Project Overview

Ajaia Docs is a lightweight collaborative document editor that allows users to create, edit, organize, import, and share documents with role-based access.
The application is built as a full-stack Next.js + Supabase application with persistent storage, authentication, autosave, and server-enforced permissions.

## 2. Google Drive Submission Folder

**Complete Assignment & Deliverables:**

[Open Google Drive Submission Folder](https://drive.google.com/drive/folders/1ACG5Lpu7DKm2VoOTX1DM49cY32zUZQR5?usp=drive_link)

The Google Drive folder contains the project source code, documentation, architecture notes, AI workflow report, screenshots, and submission materials.

## 3. Live Application URL

**Live Application:**

https://ajaia-collab-docs-psi.vercel.app/login

## 4. Source Code Repository

**GitHub Repository:**

https://github.com/hafizbilalakbar/ajaia-collab-docs.git

## 5. Core Features

- Email/password authentication (sign up, sign in, sign out, protected routes).
- Document dashboard (My Documents, Shared With Me, Recent, Starred, Trash).
- Create, open, rename, star, trash, restore, and delete documents.
- Rich-text editor powered by Tiptap.
- Bold, italic, underline, headings (H1–H3), lists, alignment, links, undo/redo, and clear formatting.
- Autosave with status indicator and last-saved time.
- Import `.txt`, `.md`, and `.docx` files into editable documents (5 MB limit).
- Share documents with registered users by email.
- Editor and Viewer permissions.
- Document owners can revoke access.
- Shared documents appear in the Shared With Me section.
- Server-side authorization and Supabase Row Level Security (RLS) policies.

## 6. Technology Stack

- **Frontend:** Next.js (App Router), React, TypeScript, Tailwind CSS v4, Tiptap, Lucide, Sonner.
- **Backend:** Next.js Server Actions and Route Handlers.
- **Database:** Supabase PostgreSQL.
- **Authentication:** Supabase Auth.
- **Storage:** Supabase Storage.
- **Validation:** Zod.
- **Testing:** Vitest, Testing Library, Playwright.
- **Deployment:** Vercel + Supabase.

## 7. Test Accounts and Credentials

The application supports email/password authentication.

Example test accounts:

- **Owner:** `owner@ajaia.test`
- **Editor/Viewer:** `editor@ajaia.test`
- **Example Password:** `Password123!`

**Note:** These are example credentials. Actual working test accounts must be configured in the deployed Supabase environment before reviewer access.

## 8. Local Setup Instructions

### Prerequisites

- Node.js
- npm
- Supabase project

### Installation

1. Clone the repository:

   ```bash
   git clone https://github.com/hafizbilalakbar/ajaia-collab-docs.git
   ```

2. Navigate into the project:

   ```bash
   cd ajaia-collab-docs
   ```

3. Install dependencies:

   ```bash
   npm install
   ```

4. Copy `.env.example` to `.env.local` and configure the required Supabase environment variables.

5. Run the database migration:

   Execute `supabase/migrations/0001_init.sql` in the Supabase SQL Editor.

6. Configure the Supabase Auth email provider and redirect URL:

   ```text
   http://localhost:3000/auth/callback
   ```

7. Start the development server:

   ```bash
   npm run dev
   ```

8. Open the application:

   ```text
   http://localhost:3000
   ```

For additional configuration details, see `README.md`.

## 9. Automated Testing

### Executed Locally

| Command | Result |
|---|---|
| `npx tsc --noEmit` | Passed |
| `npm run build` | Passed |
| `npm run test` | Passed (12 tests) |

### Unit Test Coverage

- Authentication, sharing, and rename validation schemas.
- Upload filename and file-size validation.
- TXT/MD import conversion to Tiptap JSON.
- Title formatting utilities.
- User initials generation.
- Relative time formatting.

### End-to-End Testing

Playwright smoke tests are included for:

- Login and signup page rendering.
- Authentication redirect behavior.

Full authenticated sharing and permission E2E testing requires a configured Supabase environment and test users.

## 10. Architecture and Engineering Decisions

- **Next.js App Router + Server Actions:** Used for structured application routing and server-side mutations.
- **Supabase RLS + Server Checks:** Used for defense-in-depth authorization rather than relying only on frontend restrictions.
- **Tiptap JSON in PostgreSQL:** Preserves structured rich-text document content.
- **Debounced Autosave:** Reduces unnecessary database writes while maintaining document persistence.
- **DOCX Text-First Import:** Provides editable document content within the assignment scope.
- **Soft Delete:** Allows safer document deletion through the Trash workflow.

See `ARCHITECTURE.md` for additional details.

## 11. AI-Native Workflow

OpenCode was used to accelerate development, including:

- Project scaffolding and component implementation.
- Database schema and UI development assistance.
- Documentation and test drafting.
- Debugging and implementation improvements.

AI-generated output was reviewed and modified where necessary.

Validation included:

- TypeScript checks.
- Production build verification.
- Unit testing.
- Fixing implementation issues involving Suspense, configuration, and editor save behavior.
- Reviewing server-side permission enforcement and Supabase RLS policies.

See `AI_WORKFLOW.md` for the complete AI workflow explanation.

## 12. Known Limitations

- Real-time multi-cursor collaboration is not implemented.
- Concurrent edits currently follow a last-save-wins approach.
- Complex DOCX formatting may be simplified during import.
- Full authenticated E2E testing depends on a configured Supabase test project.

## 13. Future Improvements

With an additional 2–4 hours, I would prioritize:

- Real-time collaboration and presence using Supabase Realtime or Yjs.
- Document version history and restore points.
- Comments and suggestion mode.
- Full-fidelity DOCX import/export.
- Workspace folders and more granular sharing permissions.

## 14. Walkthrough Video

**Walkthrough Video URL:**

https://ajaia-collab-docs-psi.vercel.app/walkthrough-video.mp4

The walkthrough is intended to demonstrate the main user flow, working features, implementation decisions, prioritization, and AI-assisted development workflow.

## 15. Deliverables Included

The Google Drive submission folder includes:

- Complete Next.js application source code.
- `README.md` — Setup and run instructions.
- `ARCHITECTURE.md` — Architecture and engineering decisions.
- `AI_WORKFLOW.md` — AI tools and development workflow.
- `SUBMISSION.md` — Assignment submission overview.
- `.env.example` — Environment variable template.
- `walkthrough-video.txt` — Walkthrough video reference.
- `supabase/migrations/0001_init.sql` — Database migration.
- `tests/unit/` — Unit tests.
- `tests/e2e/` — Playwright smoke tests.
- `vitest.config.ts` — Vitest configuration.
- `playwright.config.ts` — Playwright configuration.
- `Screenshots/` — Application screenshots.

---

## Final Submission Links

| Resource | Link |
|---|---|
| Google Drive Folder | [Open Submission Folder](https://drive.google.com/drive/folders/1ACG5Lpu7DKm2VoOTX1DM49cY32zUZQR5?usp=drive_link) |
| Live Application | [Open Ajaia Docs](https://ajaia-collab-docs-psi.vercel.app/login) |
| GitHub Repository | [View Source Code](https://github.com/hafizbilalakbar/ajaia-collab-docs.git) |
| Walkthrough Video | [View Walkthrough](https://ajaia-collab-docs-psi.vercel.app/walkthrough-video.mp4) |

---

**Submitted by:** Bilal Akbar  
**Position:** Full Stack Product Engineer  
**Email:** hafizbilalakbar.dev@gmail.com
