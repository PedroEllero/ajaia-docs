# Walkthrough video — speaking script + submission checklist

Record **unlisted** Loom or YouTube, **3–5 minutes**. Paste the link into `WALKTHROUGH_URL.txt` and `SUBMISSION.md` when done.

Speak naturally; use this as a cue card, not a word-for-word teleprompter. Target ~4 minutes.

---

## Suggested on-screen path (before you hit Record)

1. Open the **live Vercel URL** (not localhost if the deploy is ready).
2. Have these ready: `alice@ajaia.dev` / `password123`, then Cara, optionally Bob.
3. Optional props: a small `.md` file to import; Share dialog ready to type `alex` / `diego@ajaia.dev`.

---

## Script (~4 minutes)

### 0:00–0:20 — Intro

> Hi — I’m Pedro. This is **Ajaia Docs**, a scoped Google Docs–style editor for the AJAIA take-home.  
> Stack is Next.js App Router, TipTap, Prisma with SQLite for the demo, and cookie JWT auth.  
> I’ll show the main flow, what works end to end, what I cut on purpose, key decisions, how AI helped, and what I’d do next.

### 0:20–1:40 — Main user flow (Alice)

> Logging in as **Alice**. No demo passwords on the login screen — credentials are only in the README for reviewers.  
> Dashboard splits **Owned** vs **Shared with me**. Opening **Welcome to Ajaia Docs**.  
> Formatting: bold, italic, underline, heading, lists. Autosave shows Saving → Saved.  
> Refresh — content and formatting are still there. That’s persistence end to end.  
> *(Optional, ~20s)* New doc or **Import** a `.md` / `.txt` — other types like `.docx` are rejected.  
> Share **Private draft**: type an email — after **four characters** of the local-part you get suggest (`alex` shows several). Grant Diego **View only**. Role labels are Can edit / View only. Unknown emails get a generic error — no user directory dump.

### 1:40–2:20 — Permissions end to end (Cara / Bob)

> Log out. Log in as **Cara**. Open a shared doc — **View only** banner, toolbar hidden, no save.  
> *(Optional)* Document menu → **Export Markdown** or **Export PDF** via the browser print dialog — viewers can export.  
> *(Optional, ~15s)* Bob can **edit** Welcome as a shared editor.  
> Point to underline: **server ACL is the source of truth**. Hiding Share or making TipTap read-only is UX only — the API still enforces `canRead` / `canEdit` / `canShare`.

### 2:20–3:10 — What works / what I deprioritized

> **What works end to end:** create, rename, edit, autosave, reopen; share by typed email with viewer/editor; dashboard owned vs shared; `.txt`/`.md` import; Markdown + PDF export; audit events; login rate limit and same-origin checks on mutations; Vitest on import, permissions, rate limit, origin.  
> **Intentionally cut:** realtime / Yjs / presence, comments, version history, folders, `.docx`, TipTap Link and Image, OAuth/SSO, in-app LLM.  
> Leftover time after the core path went to **export + share autocomplete**, not a half-built collab stack. Last-write-wins is honest for a 4–6 hour slice.

### 3:10–3:50 — Key decisions + AI workflow

> **Decisions:** TipTap HTML in the DB so format round-trips; **sanitize on write** — TipTap’s schema is not a sanitizer; typed email share instead of `GET /api/users`; SQLite + bundled `seed.db` → `/tmp` on Vercel so reviewers can demo without Neon; Neon documented but not the default so clone-and-run stays intact; cookie JWT over Clerk for three seeded personas.  
> **AI:** Cursor agents for scaffold, APIs, TipTap wiring, tests, docs. I rejected “full Google Docs” defaults — Yjs, passwords on login, Link/Image URL sinks, mammoth `.docx`. AI drafted; I owned accept/reject and verification with seed, `npm test`, build, and this manual path.

### 3:50–4:20 — Next 2–4 hours

> With another **2–4 hours** I’d prioritize durable **Neon Postgres** (drop `/tmp` SQLite for real multi-instance data), then either **basic presence / “someone else is editing”** without full CRDT, or **session revoke / stronger auth** toward the enterprise stubs — not comments and folders yet.

### Close (~10s)

> Repo, README, Architecture, and AI workflow are in the Drive folder with the live URL and this walkthrough. Thanks for watching.

---

## Timing cheat sheet

| Block | Time | Must say / show |
|-------|------|-----------------|
| Intro | ~20s | Product + stack in one breath |
| Alice edit + save + refresh | ~60s | Formatting persists |
| Share / suggest | ~30s | Typed email, ACL labels |
| Cara viewer | ~30s | View only is real |
| Cuts + decisions | ~50s | Realtime cut; sanitize-on-write; SQLite demo |
| AI + next | ~40s | Accept/reject; Neon or presence next |

If you are over 5 minutes: drop import, Bob, and PDF — keep Alice save/refresh, share, Cara viewer, cuts, AI, next.

---

## Assignment checklist (you still need to finish)

Use this as the human todo list. Repo items that are already done are marked done.

### A. Deploy (do this first)

- [ ] Finish Vercel project create (Git Scope **PedroEllero**, or **Import** existing `PedroEllero/ajaia-docs` if Clone duplicates the repo)
- [ ] In Vercel → Project → Settings → Environment Variables, set **`SESSION_SECRET`** to a long random string (not the `.env.example` placeholder)
- [ ] Deploy / wait for build success
- [ ] Open the live URL, log in as `alice@ajaia.dev` / `password123`, confirm dashboard + one doc save
- [ ] Paste the URL into `LIVE_URL.txt` and the Live URL section of `SUBMISSION.md`
- [ ] Commit + push those URL updates to GitHub

### B. Walkthrough video

- [ ] Record 3–5 min unlisted Loom or YouTube (use the script above)
- [ ] Cover all required beats: main flow, E2E functionality, intentional cuts, key decisions, AI workflow, **and** what you’d build in another 2–4 hours
- [ ] Paste the link into `WALKTHROUGH_URL.txt` and `SUBMISSION.md`
- [ ] Commit + push

### C. Google Drive folder (assignment delivery)

Put in one Drive folder (share with reviewers as required by the brief):

- [ ] Link or zip of source — or clear pointer to https://github.com/PedroEllero/ajaia-docs
- [ ] `README.md` (setup + seeded accounts)
- [ ] `ARCHITECTURE.md`
- [ ] `AI_WORKFLOW.md`
- [ ] Live product URL (`LIVE_URL.txt` / SUBMISSION)
- [ ] Walkthrough URL (`WALKTHROUGH_URL.txt` / SUBMISSION)
- [ ] `SUBMISSION.md` (credentials + checklist)
- [ ] Optional: screenshots/GIF if the video alone feels thin
- [ ] Do **not** upload `.env`, `node_modules/`, or real secrets
- [ ] Optional: omit sibling `context/` unless you want internal notes included

### D. Final sanity before submit

- [ ] Live site: Alice edit → Saved → refresh OK
- [ ] Cara: View only on a shared doc
- [ ] Share suggest: type `alex` as Alice on Private draft
- [ ] `npm run test` still green locally (optional but good)
- [ ] README / SUBMISSION passwords match what you say in the video
- [ ] Drive folder permissions: reviewers can open links

### Already done (no action unless something broke)

- [x] App MVP (editor, share, import, export, suggest, ACL, audit, rate limit, origin checks)
- [x] Tests + architecture / AI workflow docs
- [x] GitHub repo: https://github.com/PedroEllero/ajaia-docs (`main`)
- [x] `prisma/seed.db` bundled for Vercel `/tmp` demo
- [x] `.env` gitignored (no real secrets in the repo)
