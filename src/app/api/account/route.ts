import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { accountUpdateSchema, firstIssueMessage } from "@/lib/account-validation";
import { logAudit } from "@/lib/audit";
import { createSession, getSessionUser, hashPassword, verifyPassword } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { accountProfileRateLimiter, accountSensitiveRateLimiter } from "@/lib/rate-limit";
import { rejectIfDisallowedOrigin } from "@/lib/request-origin";

const NO_STORE = { "Cache-Control": "no-store" };

/** Fields that are safe to return. Never select or return passwordHash. */
const publicUserSelect = { id: true, email: true, name: true } as const;

function json(body: unknown, status = 200, headers: Record<string, string> = {}) {
  return NextResponse.json(body, { status, headers: { ...NO_STORE, ...headers } });
}

function tooMany(retryAfterSec: number) {
  return json({ error: "Too many attempts. Try again later." }, 429, {
    "Retry-After": String(retryAfterSec),
  });
}

export async function GET() {
  const session = await getSessionUser();
  if (!session) return json({ error: "Unauthorized" }, 401);

  const limited = accountProfileRateLimiter.check(session.id);
  if (!limited.ok) return tooMany(limited.retryAfterSec);

  const user = await prisma.user.findUnique({
    where: { id: session.id },
    select: publicUserSelect,
  });
  if (!user) return json({ error: "Unauthorized" }, 401);
  return json({ user });
}

export async function PATCH(request: Request) {
  const originBlock = rejectIfDisallowedOrigin(request);
  if (originBlock) return originBlock;

  const session = await getSessionUser();
  if (!session) return json({ error: "Unauthorized" }, 401);

  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return json({ error: "Invalid request." }, 400);
  }

  const parsed = accountUpdateSchema.safeParse(raw);
  if (!parsed.success) {
    return json({ error: firstIssueMessage(parsed.error) }, 400);
  }
  const update = parsed.data;

  // Email/password changes verify the current password, so they get the strict budget.
  const limiter = update.type === "name" ? accountProfileRateLimiter : accountSensitiveRateLimiter;
  const limited = limiter.check(session.id);
  if (!limited.ok) return tooMany(limited.retryAfterSec);

  try {
    // Re-read from the DB: the JWT may be stale, and we need the password hash.
    const current = await prisma.user.findUnique({ where: { id: session.id } });
    if (!current) return json({ error: "Unauthorized" }, 401);

    if (update.type === "name") {
      const user = await prisma.user.update({
        where: { id: current.id },
        data: { name: update.name },
        select: publicUserSelect,
      });
      await createSession(user);
      await logAudit({
        actorUserId: user.id,
        action: "account.name_update",
        targetType: "user",
        targetId: user.id,
      });
      return json({ user });
    }

    const passwordOk = await verifyPassword(update.currentPassword, current.passwordHash);
    if (!passwordOk) {
      return json({ error: "Current password is incorrect." }, 403);
    }

    if (update.type === "email") {
      if (update.email === current.email.toLowerCase()) {
        return json({ error: "That is already your email address." }, 400);
      }
      // Generic message for conflicts: do not reveal which addresses have accounts.
      const conflictResponse = () =>
        json({ error: "That email address can't be used. Try a different one." }, 409);

      const existing = await prisma.user.findUnique({
        where: { email: update.email },
        select: { id: true },
      });
      if (existing) return conflictResponse();

      let user;
      try {
        user = await prisma.user.update({
          where: { id: current.id },
          data: { email: update.email },
          select: publicUserSelect,
        });
      } catch (error) {
        if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
          return conflictResponse();
        }
        throw error;
      }
      await createSession(user);
      await logAudit({
        actorUserId: user.id,
        action: "account.email_update",
        targetType: "user",
        targetId: user.id,
      });
      return json({ user });
    }

    // update.type === "password"
    if (update.newPassword === update.currentPassword) {
      return json({ error: "New password must be different from the current one." }, 400);
    }
    const passwordHash = await hashPassword(update.newPassword);
    const user = await prisma.user.update({
      where: { id: current.id },
      data: { passwordHash },
      select: publicUserSelect,
    });
    // Re-issue the session cookie (fresh iat/exp) so this device stays signed in.
    await createSession(user);
    await logAudit({
      actorUserId: user.id,
      action: "account.password_update",
      targetType: "user",
      targetId: user.id,
    });
    return json({ user });
  } catch (error) {
    console.error("account update failed", error);
    return json({ error: "Unable to update your account." }, 500);
  }
}
