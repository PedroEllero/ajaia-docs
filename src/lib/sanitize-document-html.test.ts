import { describe, expect, it } from "vitest";
import { sanitizeDocumentHtml } from "./sanitize-document-html";

describe("sanitizeDocumentHtml", () => {
  it("strips script tags and event handlers", () => {
    const dirty = '<p>Hi</p><script>alert("x")</script><img src=x onerror=alert(1)>';
    const clean = sanitizeDocumentHtml(dirty);
    expect(clean).not.toContain("<script");
    expect(clean).not.toContain("onerror");
    expect(clean).toContain("<p>Hi</p>");
  });

  it("keeps allowed formatting tags", () => {
    const html = "<h1>Title</h1><p><strong>Bold</strong> <em>it</em> <u>u</u></p><ul><li><p>One</p></li></ul>";
    expect(sanitizeDocumentHtml(html)).toBe(html);
  });

  it("keeps preset font-size spans", () => {
    const html = '<p><span style="font-size:1.25em">Large</span> <span style="font-size:0.875em">Small</span></p>';
    expect(sanitizeDocumentHtml(html)).toBe(html);
  });

  it("drops non-preset styles and other span attributes", () => {
    const clean = sanitizeDocumentHtml(
      '<p><span style="font-size:999px;position:fixed" class="x" onclick="a()">Hi</span><span style="font-size:1.75em;color:red">Big</span></p>',
    );
    expect(clean).not.toContain("999px");
    expect(clean).not.toContain("position");
    expect(clean).not.toContain("class");
    expect(clean).not.toContain("onclick");
    expect(clean).not.toContain("color");
    expect(clean).toContain('<span style="font-size:1.75em">Big</span>');
  });
});