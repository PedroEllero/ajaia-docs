import { prisma } from "./prisma";

export type AccessLevel = "none" | "viewer" | "editor" | "owner";
export type ReadableAccess = Exclude<AccessLevel, "none">;

export async function getDocumentAccess(documentId: string, userId: string) {
  const document = await prisma.document.findUnique({
    where: { id: documentId },
    include: {
      owner: { select: { id: true, name: true, email: true } },
      shares: true,
    },
  });

  if (!document) {
    return { level: "none" as const, document: null };
  }

  if (document.ownerId === userId) {
    return { level: "owner" as const, document };
  }

  const share = document.shares.find((s) => s.userId === userId);
  if (!share) {
    return { level: "none" as const, document: null };
  }

  if (share.role === "editor") {
    return { level: "editor" as const, document };
  }

  return { level: "viewer" as const, document };
}

export function canRead(level: AccessLevel): level is ReadableAccess {
  return level === "owner" || level === "editor" || level === "viewer";
}

export function canEdit(level: AccessLevel) {
  return level === "owner" || level === "editor";
}

export function canShare(level: AccessLevel) {
  return level === "owner";
}
