import { NextResponse } from "next/server";
import { logAudit } from "@/lib/audit";
import { getSessionUser } from "@/lib/auth";
import { fileToHtml, importFileRejection, MAX_IMPORT_BYTES } from "@/lib/import-file";
import { prisma } from "@/lib/prisma";
import { documentCreateRateLimiter } from "@/lib/rate-limit";
import { rejectIfDisallowedOrigin } from "@/lib/request-origin";
import { sanitizeDocumentHtml } from "@/lib/sanitize-document-html";

/** Same limit as PATCH/POST /api/documents titles. */
const MAX_TITLE_CHARS = 200;
/** Multipart framing + filename headroom on top of the file limit. */
const MAX_REQUEST_BYTES = MAX_IMPORT_BYTES + 64 * 1024;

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

  const declared = Number(request.headers.get("content-length") ?? "0");
  if (Number.isFinite(declared) && declared > MAX_REQUEST_BYTES) {
    return NextResponse.json({ error: "File is too large (max 512 KB)." }, { status: 413 });
  }

  try {
    const form = await request.formData();
    const file = form.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "Choose a .txt or .md file to import." }, { status: 400 });
    }

    const rejection = importFileRejection(file.name, file.size);
    if (rejection) {
      return NextResponse.json({ error: rejection }, { status: 400 });
    }

    const raw = await file.text();
    const content = sanitizeDocumentHtml(fileToHtml(file.name, raw));
    const baseTitle =
      file.name
        .replace(/\.(txt|md)$/i, "")
        .trim()
        .slice(0, MAX_TITLE_CHARS)
        .replace(/[\uD800-\uDBFF]$/, "") // don't leave half of a surrogate pair at the cut
        .trim() || "Imported document";

    const document = await prisma.document.create({
      data: {
        title: baseTitle,
        content,
        ownerId: user.id,
      },
    });

    await logAudit({
      actorUserId: user.id,
      action: "document.import",
      targetType: "document",
      targetId: document.id,
      metadata: { title: document.title, filename: file.name.slice(0, 255) },
    });

    return NextResponse.json({ document }, { status: 201 });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Could not import file." }, { status: 500 });
  }
}
