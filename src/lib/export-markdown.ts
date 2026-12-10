/**
 * Deterministic HTML → Markdown for the document allowlist
 * (h1–h3, p, br, ul/ol/li, strong/b, em/i, u, span).
 * Input is assumed already sanitized; unknown tags are unwrapped, script/style dropped.
 */

const VOID_TAGS = new Set(["br"]);
const DROP_TAGS = new Set(["script", "style"]);

type ElementNode = { kind: "el"; tag: string; children: AstNode[] };
type TextNode = { kind: "text"; value: string };
type AstNode = ElementNode | TextNode;

export function htmlToMarkdown(html: string): string {
  if (!html.trim()) return "";
  const markdown = renderBlocks(parseHtml(html))
    .replace(/\n{3,}/g, "\n\n")
    .trim();
  return markdown ? `${markdown}\n` : "";
}

/** Safe download name from a document title (no path separators or reserved punctuation). */
export function safeExportFilename(title: string, extension: string): string {
  const ext = extension.replace(/^\./, "").toLowerCase() || "bin";
  const base =
    title
      .normalize("NFKC")
      .replace(/[<>:"/\\|?*\u0000-\u001f]+/g, " ")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 80)
      .trim() || "document";
  return `${base}.${ext}`;
}

export function contentDispositionAttachment(filename: string): string {
  return contentDisposition(filename, "attachment");
}

export function contentDispositionInline(filename: string): string {
  return contentDisposition(filename, "inline");
}

function contentDisposition(filename: string, type: "attachment" | "inline"): string {
  const ascii = filename.replace(/[^\x20-\x7E]/g, "_").replace(/["\\]/g, "_");
  const encoded = encodeURIComponent(filename).replace(
    /[!'()*]/g,
    (char) => `%${char.charCodeAt(0).toString(16).toUpperCase()}`,
  );
  return `${type}; filename="${ascii}"; filename*=UTF-8''${encoded}`;
}

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/** Minimal print-only HTML page (title + body). Caller must pass already-sanitized content. */
export function renderPrintHtml(title: string, sanitizedContent: string): string {
  const safeTitle = escapeHtml(title || "Untitled");
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${safeTitle}</title>
  <style>
    :root { color-scheme: light; }
    body {
      margin: 0;
      color: #0d1b2a;
      background: #fff;
      font-family: ui-sans-serif, system-ui, sans-serif;
      line-height: 1.7;
    }
    .note {
      margin: 0;
      padding: 12px 24px;
      border-bottom: 1px solid #dbe2e8;
      background: #f5f7f8;
      color: #566678;
      font-size: 14px;
    }
    .note button {
      margin-right: 8px;
      font: inherit;
      font-weight: 650;
      color: #fff;
      background: #0d1b2a;
      border: 0;
      border-radius: 8px;
      padding: 6px 12px;
      cursor: pointer;
    }
    main { max-width: 820px; margin: 0 auto; padding: 2.5rem 1.5rem 4rem; }
    h1.doc-title {
      font-size: 2rem;
      font-weight: 680;
      letter-spacing: -0.03em;
      line-height: 1.15;
      margin: 0 0 1.5rem;
    }
    article h1 { font-size: 1.875rem; margin: 2.25rem 0 0.75rem; }
    article h2 { font-size: 1.4375rem; margin: 2rem 0 0.5rem; }
    article h3 { font-size: 1.125rem; margin: 1.6rem 0 0.25rem; }
    article p { margin: 0.85em 0; }
    article ul, article ol { margin: 0.75em 0; padding-left: 1.5rem; }
    article li p { margin: 0; }
    article u { text-underline-offset: 0.18em; }
    @media print {
      .note { display: none; }
      main { max-width: none; padding: 0; }
    }
  </style>
</head>
<body>
  <p class="note">
    <button type="button" onclick="window.print()">Print or save as PDF</button>
    Use your browser’s print dialog to save as PDF.
  </p>
  <main>
    <h1 class="doc-title">${safeTitle}</h1>
    <article>${sanitizedContent}</article>
  </main>
  <script>
    window.addEventListener("load", function () {
      window.setTimeout(function () { window.print(); }, 50);
    });
  </script>
</body>
</html>
`;
}

function parseHtml(html: string): AstNode[] {
  const root: ElementNode = { kind: "el", tag: "#fragment", children: [] };
  const stack: ElementNode[] = [root];
  const token = /<\/?([a-zA-Z][a-zA-Z0-9]*)\b[^>]*\/?>/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = token.exec(html))) {
    if (match.index > lastIndex) {
      pushText(stack[stack.length - 1], html.slice(lastIndex, match.index));
    }

    const raw = match[0];
    const tag = match[1].toLowerCase();
    const isClose = raw.startsWith("</");
    const isVoid = VOID_TAGS.has(tag) || /\/\s*>$/.test(raw);

    if (DROP_TAGS.has(tag)) {
      if (!isClose && !isVoid) {
        const close = new RegExp(`</${tag}\\b[^>]*>`, "i");
        close.lastIndex = token.lastIndex;
        const closed = close.exec(html);
        token.lastIndex = closed ? closed.index + closed[0].length : html.length;
      }
      lastIndex = token.lastIndex;
      continue;
    }

    if (isClose) {
      for (let i = stack.length - 1; i > 0; i -= 1) {
        if (stack[i].tag === tag) {
          stack.length = i;
          break;
        }
      }
    } else {
      const el: ElementNode = { kind: "el", tag, children: [] };
      stack[stack.length - 1].children.push(el);
      if (!isVoid) stack.push(el);
    }

    lastIndex = match.index + raw.length;
  }

  if (lastIndex < html.length) {
    pushText(root, html.slice(lastIndex));
  }

  return root.children;
}

function pushText(parent: ElementNode, raw: string) {
  if (raw) parent.children.push({ kind: "text", value: raw });
}

function renderBlocks(nodes: AstNode[]): string {
  const parts: string[] = [];

  for (const node of nodes) {
    if (node.kind === "text") {
      const text = decodeEntities(node.value).trim();
      if (text) parts.push(text);
      continue;
    }

    switch (node.tag) {
      case "h1":
        parts.push(`# ${renderInline(node.children).trim()}`);
        break;
      case "h2":
        parts.push(`## ${renderInline(node.children).trim()}`);
        break;
      case "h3":
        parts.push(`### ${renderInline(node.children).trim()}`);
        break;
      case "p": {
        const text = renderInline(node.children).trim();
        if (text) parts.push(text);
        break;
      }
      case "ul":
        parts.push(renderList(node, false, 0));
        break;
      case "ol":
        parts.push(renderList(node, true, 0));
        break;
      case "br":
        break;
      default:
        if (node.children.some(isBlock)) {
          const nested = renderBlocks(node.children);
          if (nested) parts.push(nested);
        } else {
          const text = renderInline(node.children).trim();
          if (text) parts.push(text);
        }
    }
  }

  return parts.join("\n\n");
}

function isBlock(node: AstNode): boolean {
  return node.kind === "el" && ["h1", "h2", "h3", "p", "ul", "ol"].includes(node.tag);
}

function renderList(list: ElementNode, ordered: boolean, indent: number): string {
  const items = list.children.filter((child): child is ElementNode => child.kind === "el" && child.tag === "li");
  return items
    .map((item, index) => renderListItem(item, ordered, index + 1, indent))
    .filter(Boolean)
    .join("\n");
}

function renderListItem(item: ElementNode, ordered: boolean, index: number, indent: number): string {
  const pad = "  ".repeat(indent);
  const bullet = ordered ? `${index}. ` : "- ";
  const inline: AstNode[] = [];
  const nested: string[] = [];

  for (const child of item.children) {
    if (child.kind === "el" && (child.tag === "ul" || child.tag === "ol")) {
      nested.push(renderList(child, child.tag === "ol", indent + 1));
    } else if (child.kind === "el" && child.tag === "p") {
      inline.push(...child.children);
    } else {
      inline.push(child);
    }
  }

  const line = `${pad}${bullet}${renderInline(inline).trim()}`;
  return nested.length ? `${line}\n${nested.join("\n")}` : line;
}

function renderInline(nodes: AstNode[]): string {
  let out = "";
  for (const node of nodes) {
    if (node.kind === "text") {
      out += decodeEntities(node.value);
      continue;
    }
    if (node.tag === "br") {
      out += "  \n";
      continue;
    }
    const inner = renderInline(node.children);
    if (node.tag === "strong" || node.tag === "b") {
      out += wrapInline("**", "**", inner);
    } else if (node.tag === "em" || node.tag === "i") {
      out += wrapInline("*", "*", inner);
    } else if (node.tag === "u") {
      // CommonMark has no underline; keep <u> so the mark is not dropped.
      out += wrapInline("<u>", "</u>", inner);
    } else {
      out += inner;
    }
  }
  return out;
}

function wrapInline(left: string, right: string, inner: string): string {
  const lead = inner.match(/^\s*/)?.[0] ?? "";
  const trail = inner.match(/\s*$/)?.[0] ?? "";
  const core = inner.slice(lead.length, inner.length - trail.length);
  if (!core) return inner;
  return `${lead}${left}${core}${right}${trail}`;
}

function decodeEntities(value: string): string {
  return value
    .replace(/&nbsp;/gi, " ")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#0*39;|&apos;/g, "'")
    .replace(/&#x([0-9a-f]+);/gi, (_, hex: string) => codePointToChar(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec: string) => codePointToChar(Number(dec)))
    .replace(/&amp;/g, "&");
}

function codePointToChar(code: number): string {
  if (!Number.isFinite(code) || code < 32 || code > 0x10ffff) return "";
  if (code >= 0xd800 && code <= 0xdfff) return "";
  return String.fromCodePoint(code);
}
