import { Mark } from "@tiptap/react";
import { FONT_SIZE_VALUES } from "./font-size-presets";

declare module "@tiptap/core" {
  interface Commands<ReturnType> {
    fontSize: {
      setFontSize: (size: string) => ReturnType;
      unsetFontSize: () => ReturnType;
    };
  }
}

/** Inline mark rendered as `<span style="font-size: …">`; only preset values are accepted. */
export const FontSize = Mark.create({
  name: "fontSize",

  addAttributes() {
    return {
      size: {
        default: null,
        parseHTML: (element: HTMLElement) => {
          const value = element.style.fontSize.trim();
          return FONT_SIZE_VALUES.includes(value) ? value : null;
        },
        renderHTML: (attributes: { size?: string | null }) =>
          attributes.size ? { style: `font-size: ${attributes.size}` } : {},
      },
    };
  },

  parseHTML() {
    return [
      {
        tag: "span",
        getAttrs: (element: HTMLElement | string) => {
          if (typeof element === "string") return false;
          return FONT_SIZE_VALUES.includes(element.style.fontSize.trim()) ? null : false;
        },
      },
    ];
  },

  renderHTML({ HTMLAttributes }) {
    return ["span", HTMLAttributes, 0];
  },

  addCommands() {
    return {
      setFontSize:
        (size: string) =>
        ({ commands }) =>
          FONT_SIZE_VALUES.includes(size) ? commands.setMark(this.name, { size }) : false,
      unsetFontSize:
        () =>
        ({ commands }) =>
          commands.unsetMark(this.name),
    };
  },
});
