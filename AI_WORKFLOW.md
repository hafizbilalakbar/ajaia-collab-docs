# AI Workflow

## Tools Used

- **OpenCode (GPT-5.2-based coding agent)**: primary assistant for scaffolding, code generation, refactoring, and documentation drafting.
- **Node/npm toolchain**: used to install dependencies, run TypeScript checks, build, and run tests.
- **Vitest / Playwright**: used to validate logic and smoke flows.

## Where AI Accelerated Development

- **Project scaffolding**: generated the Next.js + Tailwind + TypeScript base and folder structure.
- **Schema drafting**: produced the initial Supabase SQL schema (tables, relations, triggers, RLS policies) which I then adjusted for app needs (trash flag, helper functions, share constraints).
- **UI composition**: accelerated creation of dashboard/editor layouts and reusable UI primitives.
- **Boilerplate reduction**: sped up server actions, form wiring, and Tiptap toolbar/editor integration.
- **Documentation**: drafted README/architecture/submission structure, then aligned to actual implemented behavior.

## AI Suggestions Modified or Rejected

- **Rejected â€œfake-completeâ€ shortcuts**: did not claim deployment or passing E2E flows that were not executed in a real Supabase/Vercel environment.
- **Adjusted install approach**: the scaffold command failed due to local npm script policy; I switched to `--ignore-scripts` and completed setup manually.
- **Fixed framework/config mismatch**: removed `dynamic = "force-dynamic"` usage conflicting with the generated Next.js config and disabled `cacheComponents` for this dynamic app.
- **Corrected auth-page prerender issue**: wrapped `useSearchParams()` in a Suspense boundary on the login page after build failure.
- **Fixed editor autosave bug**: replaced an incorrect `document` DOM reference (shadowed by prop name) with `window.document` and renamed prop usage to avoid type/runtime confusion.
- **Hardened validation/import logic**: kept upload/import checks server-side and explicit (type/size/extraction failure states) instead of optimistic UI-only handling.

## How Correctness Was Verified

- **Static/type verification**: `npx tsc --noEmit` (passed after fixes).
- **Production build**: `npm run build` (passed; routes compiled).
- **Unit tests (executed)**: `npm run test` (Vitest) â€” 12 tests passed covering validation, import conversion, and utilities.
- **Manual code inspection**: reviewed permission checks in server actions and RLS policies for owner/editor/viewer behavior.

## How UX and Reliability Were Considered

- Added loading skeletons, empty states, and error/success toasts.
- Added save-status indicator and debounced autosave with flush on hide/unload.
- Ensured viewer mode is read-only in editor UI and enforced on server/RLS.
- Kept UI responsive and consistent (spacing, color system, focus states).

## Human-Directed Decisions

- Chose a â€œcomplete coreâ€ scope over real-time co-editing cursors.
- Chose Supabase Auth + Postgres + RLS for real persistence and enforceable permissions.
- Chose text-first DOCX import for reliability within timebox.
- Chose to be transparent about unverified deployment/live E2E environment requirements.

## Notes on Honesty

- No secrets were committed.
- No deployment URL or walkthrough video URL was fabricated.
- Test results reported here were actually executed locally (TypeScript/build/Vitest). Playwright smoke tests are included but full authenticated E2E requires a configured Supabase environment.
