import { NextResponse } from "next/server";
import { z } from "zod";
import { logAudit } from "@/lib/audit";
import { AuthConfigError, authenticate, createSession } from "@/lib/auth";
import { getClientIp, loginRateLimiter } from "@/lib/rate-limit";
import { rejectIfDisallowedOrigin } from "@/lib/request-origin";

const bodySchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

/** Same cap as /api/auth/register: credentials are tiny, so reject large declared bodies before parsing. */
const MAX_BODY_BYTES = 4 * 1024;

export async function POST(request: Request) {
  const originBlock = rejectIfDisallowedOrigin(request);
  if (originBlock) return originBlock;

  const limited = loginRateLimiter.check(getClientIp(request));
  if (!limited.ok) {
    return NextResponse.json(
      { error: "Too many login attempts. Try again later." },
      { status: 429, headers: { "Retry-After": String(limited.retryAfterSec) } },
    );
  }

  const declared = Number(request.headers.get("content-length") ?? "0");
  if (Number.isFinite(declared) && declared > MAX_BODY_BYTES) {
    return NextResponse.json({ error: "Request too large." }, { status: 413 });
  }

  try {
    const json = await request.json();
    const parsed = bodySchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid email or password." }, { status: 400 });
    }

    const user = await authenticate(parsed.data.email, parsed.data.password);
    if (!user) {
      return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
    }

    await createSession(user);
    await logAudit({
      actorUserId: user.id,
      action: "auth.login",
      targetType: "user",
      targetId: user.id,
      metadata: { email: user.email },
    });
    return NextResponse.json({ user });
  } catch (error) {
    console.error(error);
    if (error instanceof AuthConfigError) {
      return NextResponse.json({ error: error.message }, { status: 503 });
    }
    return NextResponse.json({ error: "Unable to sign in." }, { status: 500 });
  }
}
