import { NextResponse } from "next/server";
import { logAudit } from "@/lib/audit";
import { getSessionUser } from "@/lib/auth";
import {
  contentDispositionAttachment,
  contentDispositionInline,
  htmlToMarkdown,
  renderPrintHtml,
  safeExportFilename,
} from "@/lib/export-markdown";
import { canRead, getDocumentAccess } from "@/lib/permissions";
import { rejectIfDisallowedOrigin } from "@/lib/request-origin";
import { sanitizeDocumentHtml } from "@/lib/sanitize-document-html";

type Params = { params: Promise<{ id: string }> };

export async function GET(request: Request, ctx: Params) {
  return exportDocument(request, ctx);
}

export async function POST(request: Request, ctx: Params) {
  const originBlock = rejectIfDisallowedOrigin(request);
  if (originBlock) return originBlock;
  return exportDocument(request, ctx);
}

async function exportDocument(request: Request, { params }: Params) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const format = new URL(request.url).searchParams.get("format");
  if (format !== "md" && format !== "pdf") {
    return NextResponse.json({ error: "Unsupported export format. Use format=md or format=pdf." }, { status: 400 });
  }

  const { id } = await params;
  const { level, document } = await getDocumentAccess(id, user.id);
  if (!document || !canRead(level)) {
    return NextResponse.json({ error: "Document not found." }, { status: 404 });
  }

  const content = sanitizeDocumentHtml(document.content);

  await logAudit({
    actorUserId: user.id,
    action: "document.export",
    targetType: "document",
    targetId: id,
    metadata: { format, title: document.title },
  });

  if (format === "md") {
    const markdown = htmlToMarkdown(content);
    const filename = safeExportFilename(document.title, "md");
    return new NextResponse(markdown, {
      status: 200,
      headers: {
        "Content-Type": "text/markdown; charset=utf-8",
        "Content-Disposition": contentDispositionAttachment(filename),
        "Cache-Control": "private, no-store",
      },
    });
  }

  const html = renderPrintHtml(document.title, content);
  return new NextResponse(html, {
    status: 200,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Content-Disposition": contentDispositionInline(safeExportFilename(document.title, "html")),
      "Cache-Control": "private, no-store",
    },
  });
}
