# AI workflow

This take-home was built in **Cursor** (Composer / agent chat, including scoped parallel agents). Evaluation target: **judgment about what to accept**, not volume of generated code.

## Tools

- **Cursor Composer / agents** — scaffold Next.js app, Prisma schema, API routes, TipTap editor, share UI, Vitest, and these docs.
- **`context/` folder** (not part of the Drive submission by default) — assignment summary, stack decisions, env check. Kept prompts short and consistent.
- **No in-product LLM** — the brief does not ask for it; AI stays in the *build* workflow.

## Where AI sped work

- Boilerplate that is easy to review: Next App Router pages, Prisma models, Zod request parsing, cookie JWT with `jose`.
- TipTap wiring (StarterKit + underline + placeholder + debounced PATCH) instead of a hand-rolled contenteditable.
- Permission matrix (`owner` / `editor` / `viewer`) applied the same way in API routes and the editor `readOnly` flag.
- Import helper + tests (`.txt` paragraphs, `.md` headings/lists, reject `.docx`, HTML escape).
- Vercel SQLite demo path (`seed.db` → `/tmp`) after env check showed Docker/psql were missing.

Parallel agents were used for tests/security notes vs. product UI vs. submission docs, with a hard rule: **do not expand product scope**.

## What was changed or rejected

AI defaults toward a “full Google Docs.” Those suggestions were cut:

| Suggestion | Decision |
|------------|----------|
| Yjs / Liveblocks / Clerk “full collab” in 4–6h | **Rejected** — explicit non-goal; last-write-wins + cookie JWT is honest |
| Passwords printed on `/login` | **Rejected** — credentials stay in README / SUBMISSION |
| `GET /api/users` share picker | **Rejected** — typed email + generic share errors |
| TipTap schema as the XSS control | **Rejected** — schema ≠ sanitizer; HTML allowlist on write |
| TipTap Link / Image | **Rejected** — URL sinks; not in the toolbar |
| `.docx` via `mammoth` | **Rejected** — extra native/binary dep; `.txt`/`.md` meet the upload requirement |
| NextAuth, Clerk, Lucia | **Rejected** — seeded cookie+JWT is the sharing demo |
| `marked` / unified / turndown | **Rejected** — small custom converter, HTML escaped |
| Comments, version history, folders, presence | **Rejected** — breadth that would starve the editor |
| pnpm / yarn / Docker Postgres | **Rejected** — not installed; npm + SQLite unblocks immediately |
| In-app AI writing features | **Rejected** — not in the brief |

Generated code was also edited down: keep share **owner-only**, cap import at 512 KB and document HTML at ~1 MB, persist TipTap HTML rather than inventing a second document format, and keep Prisma on SQLite until a Neon URL exists. **Server ACL** (`getDocumentAccess`) is the source of truth; UI `readOnly` / hidden Share are UX only.

## How it was verified

1. **`npx prisma db push` + `npm run db:seed`** — schema and Alice/Bob/Cara accounts.
2. **`npm run test`** — import + permission helpers (must stay green).
3. **`npm run build`** — `prisma generate` + Next production build.
4. **Manual flows** (intended reviewer path — expanded seed):
   - Alice: create / rename / format / refresh (formatting persists).
   - Alice: import a `.md` file; reject a non-txt/md type.
   - Bob: edit Welcome (editor); Cara: open Team sync, confirm **View only** (no save).
   - Alice: share Private draft by typing `cara@ajaia.dev` (generic error if the email is unknown).
   - Logged-out visit to `/dashboard` redirects to `/login`.

AI drafted the paths; humans (and this checklist) decide they are actually demoable.
