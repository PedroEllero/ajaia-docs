import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export const DEFAULT_LIST_LIMIT = 20;
export const MAX_LIST_LIMIT = 50;
export const MAX_LIST_QUERY_LENGTH = 200;
export const MAX_LIST_CURSOR_LENGTH = 128;

export type DocumentListOwner = { id: string; name: string; email: string };

export type DocumentListItem = {
  id: string;
  title: string;
  updatedAt: string;
  createdAt: string;
  owner: DocumentListOwner;
};

export type SharedDocumentListItem = DocumentListItem & { role: string };

export type DocumentListResult = {
  owned: DocumentListItem[];
  shared: SharedDocumentListItem[];
  nextCursorOwned: string | null;
  nextCursorShared: string | null;
};

export type DocumentListQuery = {
  q: string;
  cursorOwned: string | null;
  cursorShared: string | null;
  limit: number;
};

export type ListCursor = { updatedAt: Date; id: string };

function clampLimit(n: number): number {
  if (!Number.isFinite(n) || n < 1) return DEFAULT_LIST_LIMIT;
  return Math.min(Math.floor(n), MAX_LIST_LIMIT);
}

export function parseListLimit(raw: string | null | undefined): number {
  if (raw == null || raw === "") return DEFAULT_LIST_LIMIT;
  return clampLimit(Number.parseInt(raw, 10));
}

export function parseListQuery(raw: string | null | undefined): string {
  if (!raw) return "";
  return raw.trim().slice(0, MAX_LIST_QUERY_LENGTH);
}

/** Over-length or empty cursor strings are treated as "no cursor" (first page). */
export function parseListCursorParam(raw: string | null | undefined): string | null {
  if (!raw || raw.length > MAX_LIST_CURSOR_LENGTH) return null;
  return raw;
}

/**
 * Escape `\`, `%`, and `_` so Prisma `contains` (SQL LIKE) matches them literally
 * instead of treating them as wildcards / escape characters.
 */
export function escapeLikeMetacharacters(value: string): string {
  return value.replace(/[\\%_]/g, "\\$&");
}

export function encodeListCursor(updatedAt: Date, id: string): string {
  return `${updatedAt.toISOString()}::${id}`;
}

export function decodeListCursor(raw: string | null | undefined): ListCursor | null {
  if (!raw || raw.length > MAX_LIST_CURSOR_LENGTH) return null;
  const sep = raw.indexOf("::");
  if (sep <= 0) return null;
  const iso = raw.slice(0, sep);
  const id = raw.slice(sep + 2);
  if (!id) return null;
  const updatedAt = new Date(iso);
  if (Number.isNaN(updatedAt.getTime())) return null;
  return { updatedAt, id };
}

export function parseDocumentListParams(searchParams: URLSearchParams): DocumentListQuery {
  return {
    q: parseListQuery(searchParams.get("q")),
    cursorOwned: parseListCursorParam(searchParams.get("cursorOwned")),
    cursorShared: parseListCursorParam(searchParams.get("cursorShared")),
    limit: parseListLimit(searchParams.get("limit")),
  };
}

function cursorClause(cursor: ListCursor | null): Prisma.DocumentWhereInput | undefined {
  if (!cursor) return undefined;
  return {
    OR: [
      { updatedAt: { lt: cursor.updatedAt } },
      { AND: [{ updatedAt: cursor.updatedAt }, { id: { lt: cursor.id } }] },
    ],
  };
}

const listSelect = {
  id: true,
  title: true,
  updatedAt: true,
  createdAt: true,
  owner: { select: { id: true, name: true, email: true } },
} satisfies Prisma.DocumentSelect;

function serializeItem(doc: {
  id: string;
  title: string;
  updatedAt: Date;
  createdAt: Date;
  owner: DocumentListOwner;
}): DocumentListItem {
  return {
    id: doc.id,
    title: doc.title,
    updatedAt: doc.updatedAt.toISOString(),
    createdAt: doc.createdAt.toISOString(),
    owner: doc.owner,
  };
}

function paginate<T extends { id: string; updatedAt: Date }>(
  rows: T[],
  limit: number,
): { items: T[]; nextCursor: string | null } {
  const hasMore = rows.length > limit;
  const items = hasMore ? rows.slice(0, limit) : rows;
  const last = items[items.length - 1];
  return {
    items,
    nextCursor: hasMore && last ? encodeListCursor(last.updatedAt, last.id) : null,
  };
}

export async function listDocumentsForUser(
  userId: string,
  query: Partial<DocumentListQuery> = {},
): Promise<DocumentListResult> {
  const q = parseListQuery(query.q);
  const likeQ = q ? escapeLikeMetacharacters(q) : "";
  const limit = clampLimit(query.limit ?? DEFAULT_LIST_LIMIT);
  const ownedCursor = decodeListCursor(query.cursorOwned);
  const sharedCursor = decodeListCursor(query.cursorShared);

  const ownedWhere: Prisma.DocumentWhereInput = {
    ownerId: userId,
    AND: [likeQ ? { title: { contains: likeQ } } : {}, cursorClause(ownedCursor) ?? {}],
  };

  const sharedWhere: Prisma.DocumentWhereInput = {
    shares: { some: { userId } },
    AND: [
      likeQ
        ? {
            OR: [
              { title: { contains: likeQ } },
              { owner: { name: { contains: likeQ } } },
              { owner: { email: { contains: likeQ } } },
            ],
          }
        : {},
      cursorClause(sharedCursor) ?? {},
    ],
  };

  const [ownedRows, sharedRows] = await Promise.all([
    prisma.document.findMany({
      where: ownedWhere,
      orderBy: [{ updatedAt: "desc" }, { id: "desc" }],
      take: limit + 1,
      select: listSelect,
    }),
    prisma.document.findMany({
      where: sharedWhere,
      orderBy: [{ updatedAt: "desc" }, { id: "desc" }],
      take: limit + 1,
      select: {
        ...listSelect,
        shares: {
          where: { userId },
          select: { role: true },
        },
      },
    }),
  ]);

  const ownedPage = paginate(ownedRows, limit);
  const sharedPage = paginate(sharedRows, limit);

  return {
    owned: ownedPage.items.map(serializeItem),
    shared: sharedPage.items.map((doc) => ({
      ...serializeItem(doc),
      role: doc.shares[0]?.role ?? "viewer",
    })),
    nextCursorOwned: ownedPage.nextCursor,
    nextCursorShared: sharedPage.nextCursor,
  };
}
