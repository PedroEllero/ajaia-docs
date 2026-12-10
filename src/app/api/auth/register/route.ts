import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { logAudit } from "@/lib/audit";
import { AuthConfigError, createSession, hashPassword } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { createMemoryRateLimiter, getClientIp } from "@/lib/rate-limit";
import { rejectIfDisallowedOrigin } from "@/lib/request-origin";
import { firstRegisterError, registerSchema } from "@/lib/register-validation";

/**
 * 5 sign-ups / hour / IP (in-memory).
 *
 * Serverless caveat (same as loginRateLimiter): buckets live in one process.
 * Parallel Vercel/lambda instances and cold starts do not share counts, so this
 * only slows down casual abuse. Use Redis / Upstash / gateway limits in production.
 */
const registerRateLimiter = createMemoryRateLimiter({
  windowMs: 60 * 60 * 1000,
  maxAttempts: 5,
});

/** Same wording for "email already taken" and any unexpected create failure. */
const GENERIC_FAILURE = "We couldn't create that account. Check your details or try signing in.";

/** Reject oversized bodies before JSON parsing (fields are capped far below this). */
const MAX_BODY_BYTES = 4 * 1024;

/**
 * POST /api/auth/register
 *
 * Success behaviour (chosen): create a session for the NEW user only and return 201;
 * the client then redirects to /dashboard. No existing user is ever logged in.
 *
 * CSRF: origin check (rejectIfDisallowedOrigin) + SameSite=Lax session cookie, same as login.
 * Enumeration: an already-registered email returns the same status/body as other
 * create failures; a bcrypt hash is computed before the DB lookup so timing is similar.
 */
export async function POST(request: Request) {
  const originBlock = rejectIfDisallowedOrigin(request);
  if (originBlock) return originBlock;

  const limited = registerRateLimiter.check(getClientIp(request));
  if (!limited.ok) {
    return NextResponse.json(
      { error: "Too many sign-up attempts. Try again later." },
      { status: 429, headers: { "Retry-After": String(limited.retryAfterSec) } },
    );
  }

  try {
    const declared = Number(request.headers.get("content-length") ?? "0");
    if (Number.isFinite(declared) && declared > MAX_BODY_BYTES) {
      return NextResponse.json({ error: "Request too large." }, { status: 413 });
    }
    const text = await request.text();
    if (text.length > MAX_BODY_BYTES) {
      return NextResponse.json({ error: "Request too large." }, { status: 413 });
    }

    let json: unknown;
    try {
      json = JSON.parse(text);
    } catch {
      return NextResponse.json({ error: "Check your details and try again." }, { status: 400 });
    }

    const parsed = registerSchema.safeParse(json);
    if (!parsed.success) {
      // Messages come from our own schema (format rules only) — never raw Zod/stack output.
      return NextResponse.json({ error: firstRegisterError(parsed.error) }, { status: 400 });
    }
    const { name, email, password } = parsed.data;

    // Hash first so existing/new emails cost about the same time.
    const passwordHash = await hashPassword(password);

    const existing = await prisma.user.findUnique({ where: { email }, select: { id: true } });
    if (existing) {
      return NextResponse.json({ error: GENERIC_FAILURE }, { status: 400 });
    }

    let user;
    try {
      user = await prisma.user.create({
        data: { email, name, passwordHash },
        select: { id: true, email: true, name: true },
      });
    } catch (error) {
      // Lost a race on the unique email index.
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
        return NextResponse.json({ error: GENERIC_FAILURE }, { status: 400 });
      }
      throw error;
    }

    await createSession(user);
    await logAudit({
      actorUserId: user.id,
      action: "auth.register",
      targetType: "user",
      targetId: user.id,
      metadata: { email: user.email },
    });
    return NextResponse.json({ user }, { status: 201 });
  } catch (error) {
    console.error("register failed", error);
    if (error instanceof AuthConfigError) {
      return NextResponse.json({ error: error.message }, { status: 503 });
    }
    return NextResponse.json({ error: "Unable to create account." }, { status: 500 });
  }
}
