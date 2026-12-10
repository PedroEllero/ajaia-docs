import { NextResponse } from "next/server";
import { z } from "zod";
import { logAudit } from "@/lib/audit";
import { getSessionUser } from "@/lib/auth";
import { canShare, getDocumentAccess } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { shareCreateRateLimiter } from "@/lib/rate-limit";
import { rejectIfDisallowedOrigin } from "@/lib/request-origin";

const shareSchema = z.object({
  email: z.string().email(),
  role: z.enum(["viewer", "editor"]),
});

type Params = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: Params) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const { level, document } = await getDocumentAccess(id, user.id);
  if (!document || !canShare(level)) {
    return NextResponse.json({ error: "Only the owner can manage sharing." }, { status: 403 });
  }

  const shares = await prisma.share.findMany({
    where: { documentId: id },
    include: { user: { select: { id: true, name: true, email: true } } },
    orderBy: { createdAt: "asc" },
  });

  return NextResponse.json({ shares });
}

export async function POST(request: Request, { params }: Params) {
  const originBlock = rejectIfDisallowedOrigin(request);
  if (originBlock) return originBlock;

  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const limited = shareCreateRateLimiter.check(user.id);
  if (!limited.ok) {
    return NextResponse.json(
      { error: "Too many share attempts. Try again later." },
      { status: 429, headers: { "Retry-After": String(limited.retryAfterSec) } },
    );
  }

  const { id } = await params;
  const { level, document } = await getDocumentAccess(id, user.id);
  if (!document || !canShare(level)) {
    return NextResponse.json({ error: "Only the owner can share this document." }, { status: 403 });
  }

  try {
    const json = await request.json();
    const parsed = shareSchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json({ error: "Provide a valid email and role." }, { status: 400 });
    }

    const target = await prisma.user.findUnique({
      where: { email: parsed.data.email.toLowerCase() },
    });
    if (!target) {
      return NextResponse.json({ error: "Could not share with that email." }, { status: 400 });
    }
    if (target.id === user.id) {
      return NextResponse.json({ error: "You already own this document." }, { status: 400 });
    }

    const share = await prisma.share.upsert({
      where: {
        documentId_userId: { documentId: id, userId: target.id },
      },
      create: {
        documentId: id,
        userId: target.id,
        role: parsed.data.role,
      },
      update: { role: parsed.data.role },
      include: { user: { select: { id: true, name: true, email: true } } },
    });

    await logAudit({
      actorUserId: user.id,
      action: "share.create",
      targetType: "share",
      targetId: share.id,
      metadata: { documentId: id, userId: target.id, role: parsed.data.role },
    });

    return NextResponse.json({ share }, { status: 201 });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Could not share document." }, { status: 500 });
  }
}

export async function DELETE(request: Request, { params }: Params) {
  const originBlock = rejectIfDisallowedOrigin(request);
  if (originBlock) return originBlock;

  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const { level, document } = await getDocumentAccess(id, user.id);
  if (!document || !canShare(level)) {
    return NextResponse.json({ error: "Only the owner can manage sharing." }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const userId = searchParams.get("userId");
  if (!userId) {
    return NextResponse.json({ error: "userId is required." }, { status: 400 });
  }

  await prisma.share.deleteMany({ where: { documentId: id, userId } });
  await logAudit({
    actorUserId: user.id,
    action: "share.revoke",
    targetType: "share",
    targetId: userId,
    metadata: { documentId: id, userId },
  });
  return NextResponse.json({ ok: true });
}
