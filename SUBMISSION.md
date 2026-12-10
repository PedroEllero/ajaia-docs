# Submission checklist

Google Drive folder should contain the items below.

## Materials

- [x] Source code (`ajaia-docs/`)
- [x] `README.md` — local setup and run
- [x] `ARCHITECTURE.md` — stack, data model, tradeoffs
- [x] `AI_WORKFLOW.md` — tools, accept/reject, verification
- [ ] Live product URL — **TBD** (fill after Vercel deploy)
- [ ] `WALKTHROUGH_URL.txt` — **TBD** (3–5 min unlisted Loom or YouTube)
- [ ] `LIVE_URL.txt` — **TBD** (production deploy link)
- [ ] Screenshots / GIF — optional if the video is clear
- [ ] This file, with live URL and walkthrough filled in

Omit `node_modules/`, `.env` (secrets), and the sibling `context/` workspace unless you want internal notes in the folder.

## Live URL

TBD — paste the Vercel URL here after deploy.

Until then, reviewers can run locally (see README).

## Walkthrough

TBD — replace the placeholder in `WALKTHROUGH_URL.txt` after recording.

Cover: main flow, what works end to end, intentional cuts, key implementation decisions, how AI was used.

## Reviewer credentials

Password for all: **`password123`** (README / this file only — not shown on `/login`). Login quick-fill stays the four walkthrough accounts.

| Email | Role in demo |
|-------|----------------|
| `alice@ajaia.dev` | Owner of Welcome, Sprint, Team sync, Private draft, Product brief, Runbook |
| `bob@ajaia.dev` | Editor on several Alice docs; owns checklist + RFC |
| `cara@ajaia.dev` | Viewer on Welcome / Team sync / runbook; owns reading list |
| `diego@ajaia.dev` | Design notes owner; mixed viewer/editor shares |
| `alex@ajaia.dev` | Extra — viewer on Welcome |
| `alexa@ajaia.dev` | Extra — viewer on Sprint notes |
| `alexander@ajaia.dev` | Extra — viewer on Product brief |
| `alexis@ajaia.dev` | Extra — unshared (`alex` prefix) |
| `alicia@ajaia.dev` | Extra — viewer on Demo runbook |
| `alina@ajaia.dev` | Extra |
| `alison@ajaia.dev` | Extra |
| `alfred@ajaia.dev` | Extra |
| `alan@ajaia.dev` | Extra — viewer on Team sync |
| `alana@ajaia.dev` | Extra (`alan` prefix) |
| `alanna@ajaia.dev` | Extra (`alan` prefix) |
| `bobby@ajaia.dev` | Extra — viewer on Bob's checklist |
| `robert@ajaia.dev` | Extra |

## Suggested 5-minute path

1. Log in as Alice. Open **Welcome to Ajaia Docs**, change formatting, wait for “Saved”, refresh.
2. Create a doc or import a `.md` / `.txt` file.
3. Share **Private draft** with `diego@ajaia.dev` as **viewer** (type the email — autocomplete after four local-part characters; unknown addresses get a generic error). Typing `alex` lists four; `alan` lists three. Role labels are **Can edit** / **View only**.
4. Log in as Cara, open **Team sync agenda**, confirm the **View only** banner (toolbar hidden; no save). Optional: ⋯ → **Export Markdown** or **Export PDF** (print / Save as PDF) as a viewer.
5. Log in as Bob, edit Welcome (shared editor).
6. Optional: Diego — **Design notes — Ink and margin**.

**Judgment to say out loud:** server ACL is the source of truth (UI gates are UX only); TipTap schema ≠ sanitizer (HTML allowlist on write); no Yjs/Clerk/Liveblocks in a 4–6h slice; leftover ~70m went to **MD export + PDF-via-print + share autocomplete**, not realtime / comments / version history. Cuts still include realtime, `.docx`, comments, Link/Image.
