import { Prisma } from "@prisma/client";
import { NextResponse } from "next/server";
import { z } from "zod";
import { logAudit } from "@/lib/audit";
import { getSessionUser } from "@/lib/auth";
import { canEdit, canRead, getDocumentAccess } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { documentDeleteRateLimiter } from "@/lib/rate-limit";
import { rejectIfDisallowedOrigin } from "@/lib/request-origin";
import { sanitizeDocumentHtml } from "@/lib/sanitize-document-html";

const MAX_CONTENT_CHARS = 1_048_576; // 1 MB — slightly above import 512 KB for HTML markup

const updateSchema = z.object({
  title: z.string().trim().min(1).max(200).optional(),
  content: z.string().max(MAX_CONTENT_CHARS).optional(),
});

type Params = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: Params) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const { level, document } = await getDocumentAccess(id, user.id);
  if (!document || !canRead(level)) {
    return NextResponse.json({ error: "Document not found." }, { status: 404 });
  }

  return NextResponse.json({
    document: {
      id: document.id,
      title: document.title,
      content: document.content,
      updatedAt: document.updatedAt,
      createdAt: document.createdAt,
      owner: document.owner,
      access: level,
    },
  });
}

export async function PATCH(request: Request, { params }: Params) {
  const originBlock = rejectIfDisallowedOrigin(request);
  if (originBlock) return originBlock;

  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;

  try {
    const json = await request.json();
    const parsed = updateSchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid update payload." }, { status: 400 });
    }

    // Distinguish missing row vs no ACL (getDocumentAccess hides unauthorized docs).
    const existing = await prisma.document.findUnique({ where: { id }, select: { id: true } });
    const { level, document } = await getDocumentAccess(id, user.id);

    const title = parsed.data.title?.trim() || document?.title || "Untitled document";
    const content =
      parsed.data.content !== undefined
        ? sanitizeDocumentHtml(parsed.data.content)
        : document?.content || "<p></p>";

    // On Vercel, each serverless function has its own /tmp SQLite copy. A doc
    // created on instance A is missing on B — recreate for the signed-in owner
    // so save still works in the demo deploy (not a substitute for Neon).
    if (!existing) {
      const created = await prisma.document.create({
        data: { id, title, content, ownerId: user.id },
      });
      return NextResponse.json({ document: created });
    }

    if (!document || !canRead(level)) {
      return NextResponse.json({ error: "Document not found." }, { status: 404 });
    }
    if (!canEdit(level)) {
      return NextResponse.json({ error: "You have view-only access." }, { status: 403 });
    }

    const updated = await prisma.document.update({
      where: { id },
      data: {
        ...(parsed.data.title !== undefined ? { title: parsed.data.title } : {}),
        ...(parsed.data.content !== undefined ? { content } : {}),
      },
    });

    return NextResponse.json({ document: updated });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Could not save document." }, { status: 500 });
  }
}

export async function DELETE(request: Request, { params }: Params) {
  const originBlock = rejectIfDisallowedOrigin(request);
  if (originBlock) return originBlock;

  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const limited = documentDeleteRateLimiter.check(user.id);
  if (!limited.ok) {
    return NextResponse.json(
      { error: "Too many requests. Try again later." },
      { status: 429, headers: { "Retry-After": String(limited.retryAfterSec) } },
    );
  }

  const { id } = await params;
  const { level, document } = await getDocumentAccess(id, user.id);
  if (!document || !canRead(level)) {
    return NextResponse.json({ error: "Document not found." }, { status: 404 });
  }
  if (level !== "owner") {
    return NextResponse.json({ error: "Only the owner can delete this document." }, { status: 403 });
  }

  try {
    await prisma.document.delete({ where: { id } });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
      return NextResponse.json({ error: "Document not found." }, { status: 404 });
    }
    console.error(error);
    return NextResponse.json({ error: "Could not delete document." }, { status: 500 });
  }

  await logAudit({
    actorUserId: user.id,
    action: "document.delete",
    targetType: "document",
    targetId: id,
    metadata: { title: document.title },
  });
  return NextResponse.json({ ok: true });
}
