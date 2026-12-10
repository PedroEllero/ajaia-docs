# Ajaia Docs

Lightweight collaborative document editor (Google Docs–inspired). Built as a 4–6 hour take-home: **depth on editing, persistence, and sharing** rather than a full Docs clone.

## Requirements

- Node.js 20+ (developed on Node 24)
- npm (only package manager used)

## Local setup

```bash
cd ajaia-docs
cp .env.example .env
npm install
npx prisma db push
npm run db:seed
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). You will be redirected to login.

`.env.example`:

```
DATABASE_URL="file:./dev.db"
SESSION_SECRET="replace-with-a-long-random-string"
```

Prisma uses a local SQLite file (`prisma/dev.db`). No Docker or Postgres required for local work. The committed Prisma `provider` stays `sqlite` so the Vercel `/tmp` demo path keeps working. A commented Postgres `DATABASE_URL` lives in `.env.example` for the Neon migration path (do not point SQLite at it).

### Seeded accounts

Password for **all** seeded users: `password123` (listed here and in `SUBMISSION.md` only — the login page does **not** list demo accounts or passwords; it points reviewers to this README). Extra emails below are for share autocomplete demos (`alex` / `alan` prefixes).

| Email | Persona / seed |
|-------|----------------|
| `alice@ajaia.dev` | Owner — Welcome, Sprint, Team sync, Private draft, Product brief, Demo runbook |
| `bob@ajaia.dev` | Editor on several Alice docs; owns engineering checklist + RFC (Alice can edit) |
| `cara@ajaia.dev` | Viewer on Welcome / Team sync / runbook; owns reading list |
| `diego@ajaia.dev` | Design — owns Ink and margin notes; viewer/editor on select shared docs |
| `alex@ajaia.dev` | Extra — viewer on Welcome (collaborator rank for `alex`) |
| `alexa@ajaia.dev` | Extra — viewer on Sprint notes |
| `alexander@ajaia.dev` | Extra — viewer on Product brief |
| `alexis@ajaia.dev` | Extra — no shares (same `alex` prefix, ranks after collaborators) |
| `alicia@ajaia.dev` | Extra — viewer on Demo runbook (`alic` → alice + alicia) |
| `alina@ajaia.dev` | Extra — prefix `alin` |
| `alison@ajaia.dev` | Extra — prefix `alis` |
| `alfred@ajaia.dev` | Extra — prefix `alfr` |
| `alan@ajaia.dev` | Extra — viewer on Team sync (`alan` cluster) |
| `alana@ajaia.dev` | Extra — prefix `alan` |
| `alanna@ajaia.dev` | Extra — prefix `alan` |
| `bobby@ajaia.dev` | Extra — viewer on Bob's checklist (`bobb`; `bob` is only 3 chars so no suggest) |
| `robert@ajaia.dev` | Extra — prefix `robe` |

Suggested demo (owner / editor / viewer):

1. Alice — open **Welcome to Ajaia Docs**, format, wait for Saved, refresh.
2. Bob — edit Welcome (shared **editor**).
3. Cara — open **Team sync agenda** and confirm the **View only** banner.
4. Alice — share **Private draft** with `diego@ajaia.dev` by typing the email (suggest after four characters of the local-part; no user directory). Typing `alex` lists four people; `alan` lists three.
5. Diego — open **Design notes — Ink and margin**; Alice can co-edit.
6. Optional: open a doc ⋯ menu → **Export Markdown** or **Export PDF** (print dialog).

### Useful scripts

| Command | Purpose |
|---------|---------|
| `npm run dev` | Next.js dev server |
| `npm run test` | Vitest (import, permissions, rate limit, origin) |
| `npm run build` | `prisma generate` + production build |
| `npm run db:push` | Apply schema to SQLite |
| `npm run db:seed` | Reset and seed users/docs |
| `npm run db:rebuild-demo` | Seed + copy `prisma/dev.db` → `prisma/seed.db` for Vercel demo |

## What works

- Create, rename, and edit documents
- Rich text: **bold**, *italic*, underline, headings, bulleted/numbered lists
- Debounced autosave with visible save status; content survives refresh
- Dashboard splits **Owned** vs **Shared with me**
- Share by **typed email** as **viewer** (read-only) or **editor** (generic errors; no `/api/users` directory). After **four characters** of the email local-part, owners get a **suggest** list (`GET /api/users/suggest`, rate-limited) — not a full user dump. Role labels: **Can edit** / **View only**.
- Export **Markdown** (download) or **PDF** (browser print / Save as PDF) from the document ⋯ menu — anyone who can open the doc (`viewer` included)
- Import **`.txt` and `.md` only** (max 512 KB) into a new editable document
- Cookie + JWT sessions; **server ACL is the source of truth** (`canRead` / `canEdit` / `canShare`). Hiding Share and `editable: false` are UX only.
- Audit events (login, document create, share grant/revoke, import) in `AuditEvent`
- Login rate limit (10 attempts / 15 min / IP, in-memory)
- Same-origin checks on cookie-authenticated mutations (login, document POST/PATCH, share, import)

## File import

Accepted extensions: **`.txt`**, **`.md`**. Other types (including `.docx`) are rejected in the UI and API.

- `.txt` → paragraphs / line breaks
- `.md` → headings (`#` / `##` / `###`), bullets, numbered lists (HTML is escaped)

## Deploy

### Vercel + SQLite demo (current path)

Vercel’s filesystem is read-only except `/tmp`. On first request in a serverless instance, the app copies a bundled `prisma/seed.db` into `/tmp/ajaia-docs.db` and uses that as SQLite.

1. Run `npm run db:rebuild-demo` so `prisma/seed.db` exists and is seeded.
2. Deploy with Vercel (`npx vercel` or Git integration).
3. Set `SESSION_SECRET` in the Vercel project env (do not use the example value in production).
4. `DATABASE_URL` can stay as `file:./dev.db`; on Vercel it is overridden to `/tmp`.

**Caveats:** `/tmp` is ephemeral per instance. Writes may not persist across cold starts or instances. Fine for a reviewer demo with seeded accounts; not a durable production store.

### Optional: Neon Postgres (durable) — documented, not the default

SQLite stays the committed provider so **local clone-and-run and the Vercel `/tmp` demo keep working**. Switching `provider` to `postgresql` in `prisma/schema.prisma` without a Neon URL (and without dropping the `/tmp` copy logic) **breaks** that path. Do not flip the provider for the assignment deploy.

When you want durable multi-instance storage (enterprise C1):

1. Create a Neon project. Copy the **pooled** connection string (`-pooler` host, or add PgBouncer) for serverless; keep a direct URL for migrations if Neon gives you both.
2. Set `DATABASE_URL` in `.env` / Vercel to that Postgres URL. Leave the SQLite `file:./dev.db` value in `.env.example` as the local default.
3. Change only your working copy of `prisma/schema.prisma`: `provider = "postgresql"`. SQLite-specific notes in that file call this out.
4. Stop using the Vercel `/tmp` SQLite copy in `src/lib/prisma.ts` (gate it so it never runs when `DATABASE_URL` is `postgresql://`).
5. `npx prisma db push` (or `prisma migrate dev`) against Neon, then `npm run db:seed`.
6. Deploy with `DATABASE_URL` + `SESSION_SECRET` on Vercel. Do not ship `prisma/seed.db` as the source of truth.

`AuditEvent.metadata` is a **JSON string** (`String`), not Prisma `Json`, so the same schema works on SQLite today and Postgres later.

See `context/ENTERPRISE_ROADMAP.md` and `context/ENTERPRISE_C_STUBS.md` for SSO, org tenancy, and session revoke (next steps, not in this MVP).

## Intentional cuts

Out of scope for the timebox (assignment non-goals). Depth over a 4–6h Yjs + Clerk + Liveblocks stack — last-write-wins is honest. Leftover ~70m went to **Markdown export, PDF-via-print, and share email autocomplete** — not the items below.

- Realtime collaboration (OT/CRDT / Yjs, presence, conflict merge)
- Comments, version history, folders
- `.docx` import; TipTap Link / Image (URL sinks) — not added
- In-app LLM features
- OAuth / SSO (optional self-register exists for demo; production would use SSO)

**XSS boundary:** TipTap’s schema is not a sanitizer. Document HTML is allowlisted on write (`sanitizeDocumentHtml`); the editor never uses `dangerouslySetInnerHTML`.

## Tests

```bash
npm run test
```

Covers import filename/HTML conversion (including rejecting `.docx`), share-role helpers (`canRead` / `canEdit` / `canShare`), login rate-limit buckets, and mutating-request origin checks.

### Enterprise foundations (demo vs stub)

| You can demo now | Stubbed / documented only |
|------------------|---------------------------|
| Login, create, share, import still work on SQLite | Neon/Postgres switch (C1) — README steps above; provider stays sqlite |
| `AuditEvent` rows after login / create / share / import (`npx prisma studio`) | SSO / OIDC (C2) |
| 11th login from the same IP in 15 min → `429` | Org tenancy (C3) |
| Cross-origin `Origin` on those POSTs → `403` | DB session revoke (C5) |
| | At-rest encryption / backups (C8) |
