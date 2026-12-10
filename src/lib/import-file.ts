/**
 * Convert plain text or lightweight Markdown into TipTap-friendly HTML.
 * Supported: paragraphs, #/##/### headings, -/* bullets, 1. numbered lists.
 */
export function fileToHtml(filename: string, raw: string): string {
  const trimmed = raw.replace(/\r\n/g, "\n").trim();
  if (!trimmed) {
    return "<p></p>";
  }

  const isMarkdown = filename.toLowerCase().endsWith(".md");
  if (!isMarkdown) {
    return trimmed
      .split(/\n{2,}/)
      .map((block) => `<p>${escapeHtml(block).replace(/\n/g, "<br>")}</p>`)
      .join("");
  }

  const lines = trimmed.split("\n");
  const html: string[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];

    if (/^###\s+/.test(line)) {
      html.push(`<h3>${escapeHtml(line.replace(/^###\s+/, ""))}</h3>`);
      i += 1;
      continue;
    }
    if (/^##\s+/.test(line)) {
      html.push(`<h2>${escapeHtml(line.replace(/^##\s+/, ""))}</h2>`);
      i += 1;
      continue;
    }
    if (/^#\s+/.test(line)) {
      html.push(`<h1>${escapeHtml(line.replace(/^#\s+/, ""))}</h1>`);
      i += 1;
      continue;
    }

    if (/^\s*[-*]\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*[-*]\s+/.test(lines[i])) {
        items.push(`<li><p>${escapeHtml(lines[i].replace(/^\s*[-*]\s+/, ""))}</p></li>`);
        i += 1;
      }
      html.push(`<ul>${items.join("")}</ul>`);
      continue;
    }

    if (/^\s*\d+\.\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
        items.push(`<li><p>${escapeHtml(lines[i].replace(/^\s*\d+\.\s+/, ""))}</p></li>`);
        i += 1;
      }
      html.push(`<ol>${items.join("")}</ol>`);
      continue;
    }

    if (line.trim() === "") {
      i += 1;
      continue;
    }

    const para: string[] = [line];
    i += 1;
    while (i < lines.length && lines[i].trim() !== "" && !/^#{1,3}\s+/.test(lines[i]) && !/^\s*[-*]\s+/.test(lines[i]) && !/^\s*\d+\.\s+/.test(lines[i])) {
      para.push(lines[i]);
      i += 1;
    }
    html.push(`<p>${escapeHtml(para.join("\n")).replace(/\n/g, "<br>")}</p>`);
  }

  return html.join("") || "<p></p>";
}

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export const MAX_IMPORT_BYTES = 512 * 1024; // 512 KB

export function isAllowedImportFilename(name: string) {
  const lower = name.toLowerCase();
  return lower.endsWith(".txt") || lower.endsWith(".md");
}

/** Client and server share the same allowlist/size messages. */
export function importFileRejection(name: string, size: number): string | null {
  if (!isAllowedImportFilename(name)) {
    return "Unsupported file type. Only .txt and .md are allowed.";
  }
  if (size > MAX_IMPORT_BYTES) {
    return "File is too large (max 512 KB).";
  }
  return null;
}
