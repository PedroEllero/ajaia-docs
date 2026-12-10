import { NextResponse } from "next/server";
import { z } from "zod";
import { logAudit } from "@/lib/audit";
import { getSessionUser } from "@/lib/auth";
import { listDocumentsForUser, parseDocumentListParams } from "@/lib/list-documents";
import { prisma } from "@/lib/prisma";
import { documentCreateRateLimiter, documentListRateLimiter } from "@/lib/rate-limit";
import { rejectIfDisallowedOrigin } from "@/lib/request-origin";
import { sanitizeDocumentHtml } from "@/lib/sanitize-document-html";

const MAX_CONTENT_CHARS = 1_048_576; // 1 MB — slightly above import 512 KB for HTML markup

const createSchema = z.object({
  title: z.string().trim().min(1).max(200).optional(),
  content: z.string().max(MAX_CONTENT_CHARS).optional(),
});

export async function GET(request: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const limited = documentListRateLimiter.check(user.id);
  if (!limited.ok) {
    return NextResponse.json(
      { error: "Too many requests. Try again later." },
      { status: 429, headers: { "Retry-After": String(limited.retryAfterSec) } },
    );
  }

  const params = parseDocumentListParams(new URL(request.url).searchParams);
  const list = await listDocumentsForUser(user.id, params);
  return NextResponse.json(list);
}

export async function POST(request: Request) {
  const originBlock = rejectIfDisallowedOrigin(request);
  if (originBlock) return originBlock;

  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const limited = documentCreateRateLimiter.check(user.id);
  if (!limited.ok) {
    return NextResponse.json(
      { error: "Too many requests. Try again later." },
      { status: 429, headers: { "Retry-After": String(limited.retryAfterSec) } },
    );
  }

  try {
    const json = await request.json().catch(() => ({}));
    const parsed = createSchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid document payload." }, { status: 400 });
    }

    const document = await prisma.document.create({
      data: {
        title: parsed.data.title || "Untitled document",
        content: sanitizeDocumentHtml(parsed.data.content || "<p></p>"),
        ownerId: user.id,
      },
    });

    await logAudit({
      actorUserId: user.id,
      action: "document.create",
      targetType: "document",
      targetId: document.id,
      metadata: { title: document.title },
    });

    return NextResponse.json({ document }, { status: 201 });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Could not create document." }, { status: 500 });
  }
}
