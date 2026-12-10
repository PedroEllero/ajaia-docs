# Architecture

Ajaia Docs is a scoped Next.js App Router app: one process for UI and API, SQLite for local/demo persistence, TipTap for rich text.

## Priorities (timebox)

1. **A coherent editor** — create, format, autosave, reopen with HTML intact.
2. **Sharing you can demo** — owner grants viewer/editor; dashboard separates owned vs shared.
3. **Product-relevant import** — `.txt` / `.md` become documents, not generic file storage.
4. **Runnable everywhere** — local SQLite + optional Vercel `/tmp` demo; Neon later if needed.

Everything else (realtime, comments, `.docx`, TipTap Link/Image, OAuth) was cut so these four hold up under review.

## Stack

| Layer | Choice | Why |
|-------|--------|-----|
| App | Next.js App Router + TypeScript | Matches AJAIA skills; pages + API in one repo |
| Editor | TipTap (`starter-kit` + underline) | Toolbar-ready HTML editor without a custom ProseMirror |
| DB | Prisma + SQLite | No Docker/psql locally; schema is Neon-shaped if upgraded |
| Auth | httpOnly cookie + JWT (`jose`) | Enough for three seeded users; no Clerk/NextAuth overhead |
| Validation | Zod on auth/share bodies | Fail closed on bad input |
| Tests | Vitest on pure helpers | Fast, no DB required |

## Data model

```
User 1 ──owns── * Document
User 1 ──shares── * Share * ──belongs── 1 Document
AuditEvent  (append-only; actorUserId is a string, no FK)
```

**User** — `email` (unique), `name`, `passwordHash`. Seeded only; no public registration.

**Document** — `title`, `content` (HTML string), `ownerId`. Content is TipTap’s `getHTML()` so formatting round-trips on reload.

**Share** — `(documentId, userId)` unique, `role` = `"viewer"` | `"editor"`. Cascade delete with document or user.

**AuditEvent** — `actorUserId`, `action`, `targetType`, `targetId`, `metadata` (JSON string). Written on login success, document create, share grant/revoke, and import. Failures in `logAudit()` are swallowed so the user-facing request still succeeds.

Access is derived, not stored on the document:

| Level | Read | Edit / save | Manage shares |
|-------|------|-------------|---------------|
| owner | yes | yes | yes |
| editor | yes | yes | no |
| viewer | yes | no (read-only TipTap) | no |
| none | 404 / 403 | — | — |

API routes call `getDocumentAccess` then `canRead` / `canEdit` / `canShare`. Middleware only checks that a JWT cookie exists for `/dashboard` and `/documents`; **authorization stays in the route handlers**. Hiding the Share button and setting TipTap `editable: false` are UX only — a patched client still cannot save or share without the ACL.

## Auth

1. Login compares bcrypt hash, then `jose` signs an HS256 JWT (`sub`, `email`, `name`, 7-day expiry).
2. Token is stored in `ajaia_session`: **httpOnly**, **SameSite=lax**, **Secure** in production.
3. `getSessionUser()` verifies the JWT; invalid/missing tokens are treated as logged out.

Mutating cookie routes (login, document POST/PATCH, share POST/DELETE, import) also check `Origin` / `Referer`: same-origin is allowed, plus localhost ↔ 127.0.0.1 when the request itself is local. Login is rate-limited in-memory (10 / 15 min / IP) — **not shared across serverless instances**.

No refresh tokens. JWT sessions cannot be revoked server-side yet (see `context/ENTERPRISE_C_STUBS.md`). Reviewer credentials live in README and SUBMISSION only — not on `/login`.

## Persistence of the editor

- TipTap holds the live document; updates debounce (~700ms) then `PATCH /api/documents/:id` with `{ title, content }`.
- Save status is visible (saving / saved / error). Viewers never schedule saves.
- Import converts file bytes to the same HTML subset (`fileToHtml`), then creates a document the owner can keep editing.

Storing HTML (not Markdown or JSON) keeps the editor and DB in one format. The cost is TipTap-specific markup in the database — acceptable for an MVP.

**TipTap’s document schema is not a sanitizer.** Create, PATCH, and import run `sanitizeDocumentHtml` (toolbar allowlist: headings, lists, bold/italic/underline, paragraphs). That write-time allowlist is the stored-XSS boundary; Link/Image marks were not added so we do not take on `javascript:` URL sinks.

## Sharing UX

- Owner opens Share, **types an email**, assigns viewer or editor. Failures use a generic message (no user enumeration). There is no `GET /api/users` directory.
- Dashboard lists **Owned** vs **Shared with me**.
- Seed covers the three demo paths: Alice owns several docs; Bob is **editor** on Welcome + Sprint notes and **viewer** on Team sync; Cara is **viewer** on Welcome + Team sync. Private draft starts unshared.

## Deploy tradeoffs

**SQLite + `/tmp` on Vercel** — copy bundled `prisma/seed.db` into `/tmp/ajaia-docs.db` because the deployment FS is not writable. Reviewers can log in without Neon. Data is ephemeral per instance.

**Neon Postgres** — documented migration only (README + schema comments + `.env.example`). The committed `provider` stays `sqlite` so clone-and-run and Vercel `/tmp` do not break. Switch when you need durable multi-instance storage: pooled Neon URL, `provider = "postgresql"`, skip the `/tmp` copy in `src/lib/prisma.ts`.

**No realtime** — last write wins. Two people editing the same doc will overwrite each other. Honest for a 4–6h take-home; Yjs + Clerk + Liveblocks would consume the entire timebox without proving ACL.

**Cookie JWT vs NextAuth / Clerk** — three known users and sharing demos do not need OAuth providers.

**Custom markdown subset vs `marked`/`mammoth`** — import is a small, escaped converter. Rejecting `.docx` and heavy parsers kept the attack surface and deps small.
