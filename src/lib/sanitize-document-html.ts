import sanitizeHtml from "sanitize-html";
import { FONT_SIZE_VALUES } from "./font-size-presets";

/** Allowlist aligned with TipTap toolbar: headings, lists, bold/italic/underline, paragraphs, font-size spans. */
export function sanitizeDocumentHtml(dirty: string): string {
  return sanitizeHtml(dirty, {
    allowedTags: ["h1", "h2", "h3", "p", "br", "ul", "ol", "li", "strong", "em", "u", "b", "i", "span"],
    // Only `style` on <span>, and only the font-size presets the toolbar can produce.
    allowedAttributes: { span: ["style"] },
    allowedStyles: {
      span: { "font-size": FONT_SIZE_VALUES.map((value) => new RegExp(`^${value.replace(".", "\\.")}$`)) },
    },
    disallowedTagsMode: "discard",
  });
}
