import { describe, expect, it } from "vitest";
import { fileToHtml } from "./import-file";
import {
  contentDispositionAttachment,
  escapeHtml,
  htmlToMarkdown,
  renderPrintHtml,
  safeExportFilename,
} from "./export-markdown";

describe("htmlToMarkdown", () => {
  it("converts headings, paragraphs, and inline marks", () => {
    const html =
      "<h1>Title</h1><h2>Sub</h2><h3>Small</h3><p><strong>Bold</strong> <em>it</em> <u>under</u></p>";
    expect(htmlToMarkdown(html)).toBe("# Title\n\n## Sub\n\n### Small\n\n**Bold** *it* <u>under</u>\n");
  });

  it("converts unordered and ordered lists (including TipTap li>p)", () => {
    const html =
      "<ul><li><p>one</p></li><li><p>two</p></li></ul><ol><li><p>first</p></li><li><p>second</p></li></ol>";
    expect(htmlToMarkdown(html)).toBe("- one\n- two\n\n1. first\n2. second\n");
  });

  it("indents nested lists", () => {
    const html = "<ul><li>parent<ul><li>child</li></ul></li></ul>";
    expect(htmlToMarkdown(html)).toBe("- parent\n  - child\n");
  });

  it("unwraps spans and treats b/i as bold/italic", () => {
    const html = '<p><span style="font-size:1.25em"><b>Big</b> <i>slant</i></span></p>';
    expect(htmlToMarkdown(html)).toBe("**Big** *slant*\n");
  });

  it("decodes entities and drops script/style", () => {
    const html = "<p>A &amp; B</p><script>alert(1)</script><style>x{}</style><p>ok</p>";
    const md = htmlToMarkdown(html);
    expect(md).toBe("A & B\n\nok\n");
    expect(md).not.toContain("alert");
    expect(md).not.toContain("x{}");
  });

  it("returns empty string for blank input", () => {
    expect(htmlToMarkdown("")).toBe("");
    expect(htmlToMarkdown("   ")).toBe("");
    expect(htmlToMarkdown("<p></p>")).toBe("");
  });

  it("turns br into a markdown hard break", () => {
    expect(htmlToMarkdown("<p>line<br>break</p>")).toBe("line  \nbreak\n");
  });

  it("round-trips headings and lists through the importer", () => {
    const html = fileToHtml("notes.md", "# Title\n\n- one\n- two\n\n1. first");
    expect(htmlToMarkdown(html)).toBe("# Title\n\n- one\n- two\n\n1. first\n");
  });
});

describe("safeExportFilename", () => {
  it("strips reserved characters and caps length", () => {
    expect(safeExportFilename('Q4 / Plan: "final"?', "md")).toBe("Q4 Plan final.md");
    expect(safeExportFilename("", "md")).toBe("document.md");
  });

  it("keeps a readable unicode title", () => {
    expect(safeExportFilename("Relatório 2026", "md")).toBe("Relatório 2026.md");
  });
});

describe("contentDispositionAttachment", () => {
  it("emits ASCII filename plus RFC 5987 fallback", () => {
    const header = contentDispositionAttachment("Relatório.md");
    expect(header).toContain('filename="Relat_rio.md"');
    expect(header).toContain("filename*=UTF-8''Relat%C3%B3rio.md");
  });
});

describe("renderPrintHtml", () => {
  it("escapes the title and embeds sanitized content", () => {
    const html = renderPrintHtml('Hi <img src=x onerror=alert(1)>', "<p>Hello</p>");
    expect(html).toContain("Hi &lt;img src=x onerror=alert(1)&gt;");
    expect(html).toContain("<p>Hello</p>");
    expect(html).toContain("window.print()");
    expect(html).toContain("Print or save as PDF");
  });
});

describe("escapeHtml", () => {
  it("escapes markup characters", () => {
    expect(escapeHtml(`<a href="x">`)).toBe("&lt;a href=&quot;x&quot;&gt;");
  });
});
