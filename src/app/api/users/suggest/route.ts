import type { Prisma } from "@prisma/client";
import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { userSuggestRateLimiter } from "@/lib/rate-limit";
import { parseSuggestQuery, rankSuggestions, type SuggestQuery } from "@/lib/user-suggest";

const CANDIDATE_POOL = 50;

function candidateWhere(userId: string, query: SuggestQuery): Prisma.UserWhereInput {
  if (query.domain !== null) {
    return { id: { not: userId }, email: { startsWith: `${query.local}@${query.domain}` } };
  }
  return {
    id: { not: userId },
    OR: [
      { email: { startsWith: query.local } },
      { name: { startsWith: query.local } },
      { name: { contains: ` ${query.local}` } },
    ],
  };
}

/** Users who already share at least one document with `userId`, in either direction. */
function collaboratorWhere(userId: string, ids: string[]): Prisma.UserWhereInput {
  return {
    id: { in: ids },
    OR: [
      {
        shares: {
          some: {
            document: { OR: [{ ownerId: userId }, { shares: { some: { userId } } }] },
          },
        },
      },
      { ownedDocs: { some: { shares: { some: { userId } } } } },
    ],
  };
}

export async function GET(request: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const limited = userSuggestRateLimiter.check(user.id);
  if (!limited.ok) {
    return NextResponse.json(
      { error: "Too many requests. Try again later." },
      { status: 429, headers: { "Retry-After": String(limited.retryAfterSec) } },
    );
  }

  const headers = { "Cache-Control": "private, no-store" };
  const query = parseSuggestQuery(new URL(request.url).searchParams.get("q"));
  if (!query) {
    return NextResponse.json({ users: [] }, { headers });
  }

  const candidates = await prisma.user.findMany({
    where: candidateWhere(user.id, query),
    select: { id: true, email: true, name: true },
    orderBy: { email: "asc" },
    take: CANDIDATE_POOL,
  });
  if (candidates.length === 0) {
    return NextResponse.json({ users: [] }, { headers });
  }

  const collaborators = await prisma.user.findMany({
    where: collaboratorWhere(
      user.id,
      candidates.map((c) => c.id),
    ),
    select: { id: true },
  });

  const users = rankSuggestions(candidates, new Set(collaborators.map((c) => c.id)), query);
  return NextResponse.json({ users }, { headers });
}
