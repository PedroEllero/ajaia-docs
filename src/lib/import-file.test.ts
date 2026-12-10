import { describe, expect, it } from "vitest";
import { fileToHtml, importFileRejection, isAllowedImportFilename, MAX_IMPORT_BYTES } from "./import-file";

describe("isAllowedImportFilename", () => {
  it("accepts txt and md only", () => {
    expect(isAllowedImportFilename("notes.txt")).toBe(true);
    expect(isAllowedImportFilename("readme.MD")).toBe(true);
    expect(isAllowedImportFilename("doc.docx")).toBe(false);
    expect(isAllowedImportFilename("image.png")).toBe(false);
  });
});

describe("importFileRejection", () => {
  it("rejects disallowed extensions before upload", () => {
    expect(importFileRejection("notes.docx", 10)).toBe(
      "Unsupported file type. Only .txt and .md are allowed.",
    );
  });

  it("rejects files over 512 KB", () => {
    expect(importFileRejection("notes.txt", MAX_IMPORT_BYTES + 1)).toBe(
      "File is too large (max 512 KB).",
    );
  });

  it("allows a small txt/md file", () => {
    expect(importFileRejection("notes.txt", 12)).toBeNull();
    expect(importFileRejection("readme.md", 12)).toBeNull();
  });
});

describe("fileToHtml", () => {
  it("wraps plain text paragraphs", () => {
    const html = fileToHtml("draft.txt", "Hello\n\nWorld");
    expect(html).toContain("<p>Hello</p>");
    expect(html).toContain("<p>World</p>");
  });

  it("parses markdown headings and lists", () => {
    const md = "# Title\n\n- one\n- two\n\n1. first\n2. second";
    const html = fileToHtml("post.md", md);
    expect(html).toContain("<h1>Title</h1>");
    expect(html).toContain("<ul>");
    expect(html).toContain("<ol>");
    expect(html).toContain("one");
  });

  it("escapes HTML in user content", () => {
    const html = fileToHtml("x.txt", "<script>alert(1)</script>");
    expect(html).not.toContain("<script>");
    expect(html).toContain("&lt;script&gt;");
  });
});