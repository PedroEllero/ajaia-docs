import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const passwordHash = await bcrypt.hash("password123", 10);

  await prisma.share.deleteMany();
  await prisma.document.deleteMany();
  await prisma.auditEvent.deleteMany();
  await prisma.user.deleteMany();

  const alice = await prisma.user.create({
    data: { email: "alice@ajaia.dev", name: "Alice Owner", passwordHash },
  });
  const bob = await prisma.user.create({
    data: { email: "bob@ajaia.dev", name: "Bob Collaborator", passwordHash },
  });
  const cara = await prisma.user.create({
    data: { email: "cara@ajaia.dev", name: "Cara Viewer", passwordHash },
  });
  const diego = await prisma.user.create({
    data: { email: "diego@ajaia.dev", name: "Diego Design", passwordHash },
  });

  // Overlapping local-part prefixes so share autocomplete can return ≥3 hits
  // after 4 characters (`alex` → 4, `alan` → 3). Shorter prefixes never suggest.
  const alex = await prisma.user.create({
    data: { email: "alex@ajaia.dev", name: "Alex Rivera", passwordHash },
  });
  const alexa = await prisma.user.create({
    data: { email: "alexa@ajaia.dev", name: "Alexa Chen", passwordHash },
  });
  const alexander = await prisma.user.create({
    data: { email: "alexander@ajaia.dev", name: "Alexander Kim", passwordHash },
  });
  await prisma.user.create({
    data: { email: "alexis@ajaia.dev", name: "Alexis Patel", passwordHash },
  });
  const alicia = await prisma.user.create({
    data: { email: "alicia@ajaia.dev", name: "Alicia Grant", passwordHash },
  });
  await prisma.user.create({
    data: { email: "alina@ajaia.dev", name: "Alina Costa", passwordHash },
  });
  await prisma.user.create({
    data: { email: "alison@ajaia.dev", name: "Alison Ward", passwordHash },
  });
  await prisma.user.create({
    data: { email: "alfred@ajaia.dev", name: "Alfred Ng", passwordHash },
  });
  const alan = await prisma.user.create({
    data: { email: "alan@ajaia.dev", name: "Alan Brooks", passwordHash },
  });
  await prisma.user.create({
    data: { email: "alana@ajaia.dev", name: "Alana Ruiz", passwordHash },
  });
  await prisma.user.create({
    data: { email: "alanna@ajaia.dev", name: "Alanna Shaw", passwordHash },
  });
  const bobby = await prisma.user.create({
    data: { email: "bobby@ajaia.dev", name: "Bobby Hale", passwordHash },
  });
  await prisma.user.create({
    data: { email: "robert@ajaia.dev", name: "Robert Hale", passwordHash },
  });

  const welcome = await prisma.document.create({
    data: {
      title: "Welcome to Ajaia Docs",
      content: [
        "<h1>Welcome to Ajaia Docs</h1>",
        "<p>A lightweight collaborative editor for internal teams. This seed is built for a <strong>five-minute reviewer walkthrough</strong>.</p>",
        "<h2>Try these flows</h2>",
        "<ol>",
        "<li><p>Edit this doc as <strong>Alice</strong> (owner) or <em>Bob</em> (editor).</p></li>",
        "<li><p>Open <u>Team sync agenda</u> as Cara to see view-only mode.</p></li>",
        "<li><p>Import a .txt or .md file from the dashboard.</p></li>",
        "<li><p>Share <u>Private draft</u> with diego@ajaia.dev as viewer.</p></li>",
        "</ol>",
        "<h2>Formatting cheatsheet</h2>",
        "<ul>",
        "<li><p><strong>Bold</strong>, <em>italic</em>, and <u>underline</u></p></li>",
        "<li><p>Headings H1–H3 and bullet or numbered lists</p></li>",
        "<li><p>Owned vs Shared sections on the dashboard</p></li>",
        "</ul>",
        "<h3>What we intentionally skipped</h3>",
        "<p>Realtime cursors, comments, .docx import, and public share links — depth over breadth for the timebox.</p>",
      ].join(""),
      ownerId: alice.id,
    },
  });

  const sprintNotes = await prisma.document.create({
    data: {
      title: "Sprint planning notes",
      content: [
        "<h1>Sprint planning</h1>",
        "<p>Working notes for the docs MVP ship window.</p>",
        "<h2>Goals</h2>",
        "<ul>",
        "<li><p>Ship document sharing with owner / editor / viewer</p></li>",
        "<li><p>Harden auth, import validation, and HTML sanitize-on-write</p></li>",
        "<li><p>Record a 3–5 minute reviewer walkthrough</p></li>",
        "<li><p>Deploy a live URL reviewers can click</p></li>",
        "</ul>",
        "<h2>Owners</h2>",
        "<p><strong>Alice</strong> leads product cuts; <em>Bob</em> co-edits implementation notes.</p>",
        "<h2>Acceptance checklist</h2>",
        "<ol>",
        "<li><p>Confirm scope cuts (no realtime, no .docx)</p></li>",
        "<li><p>Verify viewer cannot PATCH content</p></li>",
        "<li><p>Credentials only in README — not on the login page</p></li>",
        "<li><p>Autosave shows Saved after edits</p></li>",
        "</ol>",
      ].join(""),
      ownerId: alice.id,
    },
  });

  const meetingAgenda = await prisma.document.create({
    data: {
      title: "Team sync agenda",
      content: [
        "<h1>Team sync</h1>",
        "<p>Read-only for Cara and Bob — use this to demo <u>viewer</u> access.</p>",
        "<h2>Agenda</h2>",
        "<ol>",
        "<li><p>Product judgment on scope</p></li>",
        "<li><p>Security notes (login credentials only in README)</p></li>",
        "<li><p>Demo import + typed-email share flow</p></li>",
        "<li><p>UI polish walkthrough (Ink and margin)</p></li>",
        "</ol>",
        "<h3>Parking lot</h3>",
        "<ul>",
        "<li><p>Realtime collab (deprioritized)</p></li>",
        "<li><p>Neon Postgres upgrade path</p></li>",
        "<li><p>SSO / org tenancy after the take-home</p></li>",
        "</ul>",
        "<h3>Decisions log</h3>",
        "<p>Prefer server ACL over client-only gates. Prefer last-write-wins over CRDT for this slice.</p>",
      ].join(""),
      ownerId: alice.id,
    },
  });

  const privateDraft = await prisma.document.create({
    data: {
      title: "Private draft — do not share yet",
      content: [
        "<h1>Private draft</h1>",
        "<p>Only <strong>Alice</strong> can see this until she shares it. Use it to show owned-only visibility on the dashboard.</p>",
        "<h2>Ideas backlog</h2>",
        "<ul>",
        "<li><p>Onboarding checklist for new consultants</p></li>",
        "<li><p>Internal pricing FAQ</p></li>",
        "<li><p>Runbook for demo environments</p></li>",
        "<li><p>Client kickoff template</p></li>",
        "</ul>",
        "<p>Tip: share with <em>diego@ajaia.dev</em> as viewer during the live demo.</p>",
      ].join(""),
      ownerId: alice.id,
    },
  });

  const productBrief = await prisma.document.create({
    data: {
      title: "Product brief — internal docs tool",
      content: [
        "<h1>Product brief</h1>",
        "<p>Problem: teams lose time bouncing between slides, chats, and half-finished Google Docs.</p>",
        "<h2>Audience</h2>",
        "<ul>",
        "<li><p>Operations consultants shipping AI workflows</p></li>",
        "<li><p>Small internal squads that need share + edit, not full Drive</p></li>",
        "</ul>",
        "<h2>MVP promise</h2>",
        "<ol>",
        "<li><p>Create and edit rich text quickly</p></li>",
        "<li><p>Share with clear roles</p></li>",
        "<li><p>Import plain text or Markdown drafts</p></li>",
        "</ol>",
        "<h3>Non-goals</h3>",
        "<p>Realtime multiplayer, comments, and enterprise SSO land after the take-home.</p>",
      ].join(""),
      ownerId: alice.id,
    },
  });

  const runbook = await prisma.document.create({
    data: {
      title: "Demo day runbook",
      content: [
        "<h1>Demo day runbook</h1>",
        "<h2>Before the call</h2>",
        "<ol>",
        "<li><p>Run <strong>npm run db:rebuild-demo</strong></p></li>",
        "<li><p>Start <em>npm run dev</em> and confirm login</p></li>",
        "<li><p>Have a sample .md file ready to import</p></li>",
        "</ol>",
        "<h2>Live script</h2>",
        "<ol>",
        "<li><p>Alice: open Welcome, toggle bold, wait for Saved</p></li>",
        "<li><p>Alice: Share dialog — typed email only</p></li>",
        "<li><p>Cara: open Team sync — view only banner</p></li>",
        "<li><p>Bob: edit Welcome as shared editor</p></li>",
        "</ol>",
        "<h3>Fallback</h3>",
        "<p>If deploy is cold, walk through localhost and point reviewers at README credentials.</p>",
      ].join(""),
      ownerId: alice.id,
    },
  });

  const bobNotes = await prisma.document.create({
    data: {
      title: "Bob's engineering checklist",
      content: [
        "<h1>Engineering checklist</h1>",
        "<ul>",
        "<li><p><strong>Auth</strong> — cookie session + seeded users</p></li>",
        "<li><p><strong>ACL</strong> — owner / editor / viewer on the server</p></li>",
        "<li><p><strong>Import</strong> — .txt and .md only, 512 KB max</p></li>",
        "<li><p><strong>Sanitize</strong> — HTML allowlist on write</p></li>",
        "<li><p><strong>Tests</strong> — vitest for import, permissions, sanitize, rate limit</p></li>",
        "<li><p><strong>Audit</strong> — login, create, share, import events</p></li>",
        "</ul>",
        "<p>Alice has <u>editor</u> access so you can demo cross-user editing on a Bob-owned doc.</p>",
        "<h2>Known limits</h2>",
        "<p>In-memory login rate limit does not share state across serverless instances.</p>",
      ].join(""),
      ownerId: bob.id,
    },
  });

  const bobRfc = await prisma.document.create({
    data: {
      title: "RFC — last-write-wins vs CRDT",
      content: [
        "<h1>RFC: conflict model</h1>",
        "<p><strong>Proposal:</strong> keep last-write-wins for the MVP.</p>",
        "<h2>Why</h2>",
        "<ul>",
        "<li><p>Fits a 4–6 hour delivery</p></li>",
        "<li><p>Avoids authz complexity on a sync channel</p></li>",
        "<li><p>Matches honest Paperclip-style editors</p></li>",
        "</ul>",
        "<h2>When to revisit</h2>",
        "<ol>",
        "<li><p>Org tenancy and audit log are stable</p></li>",
        "<li><p>We can authorize Yjs updates per role</p></li>",
        "</ol>",
        "<p>Diego is a <em>viewer</em> on this RFC for design awareness.</p>",
      ].join(""),
      ownerId: bob.id,
    },
  });

  const caraScratch = await prisma.document.create({
    data: {
      title: "Cara's reading list",
      content: [
        "<h1>Reading list</h1>",
        "<p>Personal notes owned by Cara. Alice can view; Bob cannot.</p>",
        "<h2>Must read</h2>",
        "<ul>",
        "<li><p>ARCHITECTURE.md — stack and tradeoffs</p></li>",
        "<li><p>AI_WORKFLOW.md — how AI was used</p></li>",
        "<li><p>SECURITY_NOTES.md — hardening list</p></li>",
        "<li><p>SUGGESTIONS.md — enterprise categories A–F</p></li>",
        "</ul>",
        "<h2>Questions for Alice</h2>",
        "<ol>",
        "<li><p>When do we flip SQLite to Neon?</p></li>",
        "<li><p>Is SSO required before first external pilot?</p></li>",
        "</ol>",
      ].join(""),
      ownerId: cara.id,
    },
  });

  const diegoNotes = await prisma.document.create({
    data: {
      title: "Design notes — Ink and margin",
      content: [
        "<h1>Design notes</h1>",
        "<p>Visual direction for the assessment UI.</p>",
        "<h2>Tokens</h2>",
        "<ul>",
        "<li><p><strong>Display:</strong> Bricolage Grotesque</p></li>",
        "<li><p><strong>UI / body:</strong> Instrument Sans</p></li>",
        "<li><p><strong>Accent:</strong> viridian on navy ink</p></li>",
        "</ul>",
        "<h2>Surfaces</h2>",
        "<ol>",
        "<li><p>Login — brand-first hero composition</p></li>",
        "<li><p>Dashboard — Owned vs Shared hierarchy</p></li>",
        "<li><p>Editor — quiet chrome, clear view-only state</p></li>",
        "</ol>",
        "<p>Shared with Alice as <u>editor</u> for copy tweaks.</p>",
      ].join(""),
      ownerId: diego.id,
    },
  });

  await prisma.share.createMany({
    data: [
      { documentId: welcome.id, userId: bob.id, role: "editor" },
      { documentId: welcome.id, userId: cara.id, role: "viewer" },
      { documentId: welcome.id, userId: diego.id, role: "viewer" },
      { documentId: sprintNotes.id, userId: bob.id, role: "editor" },
      { documentId: sprintNotes.id, userId: diego.id, role: "viewer" },
      { documentId: meetingAgenda.id, userId: cara.id, role: "viewer" },
      { documentId: meetingAgenda.id, userId: bob.id, role: "viewer" },
      { documentId: productBrief.id, userId: bob.id, role: "editor" },
      { documentId: productBrief.id, userId: cara.id, role: "viewer" },
      { documentId: productBrief.id, userId: diego.id, role: "editor" },
      { documentId: runbook.id, userId: bob.id, role: "editor" },
      { documentId: runbook.id, userId: cara.id, role: "viewer" },
      { documentId: bobNotes.id, userId: alice.id, role: "editor" },
      { documentId: bobRfc.id, userId: alice.id, role: "editor" },
      { documentId: bobRfc.id, userId: diego.id, role: "viewer" },
      { documentId: caraScratch.id, userId: alice.id, role: "viewer" },
      { documentId: diegoNotes.id, userId: alice.id, role: "editor" },
      { documentId: diegoNotes.id, userId: bob.id, role: "viewer" },
      // Light extra shares so collaborator ranking is visible on overlapping prefixes
      { documentId: welcome.id, userId: alex.id, role: "viewer" },
      { documentId: sprintNotes.id, userId: alexa.id, role: "viewer" },
      { documentId: productBrief.id, userId: alexander.id, role: "viewer" },
      { documentId: runbook.id, userId: alicia.id, role: "viewer" },
      { documentId: meetingAgenda.id, userId: alan.id, role: "viewer" },
      { documentId: bobNotes.id, userId: bobby.id, role: "viewer" },
    ],
  });

  // Sample audit trail so Prisma Studio / demos show activity
  await prisma.auditEvent.createMany({
    data: [
      {
        actorUserId: alice.id,
        action: "auth.login",
        targetType: "user",
        targetId: alice.id,
        metadata: JSON.stringify({ seed: true }),
      },
      {
        actorUserId: alice.id,
        action: "document.create",
        targetType: "document",
        targetId: welcome.id,
        metadata: JSON.stringify({ title: welcome.title, seed: true }),
      },
      {
        actorUserId: alice.id,
        action: "share.grant",
        targetType: "document",
        targetId: welcome.id,
        metadata: JSON.stringify({ to: "bob@ajaia.dev", role: "editor", seed: true }),
      },
      {
        actorUserId: bob.id,
        action: "auth.login",
        targetType: "user",
        targetId: bob.id,
        metadata: JSON.stringify({ seed: true }),
      },
    ],
  });

  // privateDraft referenced so TS/linters keep it if unused in shares
  void privateDraft;

  console.log("Seeded users (password for all: password123):");
  console.log("  Core: alice@ajaia.dev, bob@ajaia.dev, cara@ajaia.dev, diego@ajaia.dev");
  console.log(
    "  Suggest: alex@, alexa@, alexander@, alexis@, alicia@, alina@, alison@, alfred@, alan@, alana@, alanna@, bobby@, robert@ajaia.dev",
  );
  console.log("Seeded 10 documents with mixed owner/editor/viewer shares + sample audit events.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
