/** Presets shared by the editor mark, the toolbar, and the server sanitizer allowlist (no TipTap import: used server-side). */
export const FONT_SIZES = [
  { label: "Small", value: "0.875em" },
  { label: "Normal", value: "" },
  { label: "Large", value: "1.25em" },
  { label: "Huge", value: "1.75em" },
] as const;

export const FONT_SIZE_VALUES: string[] = FONT_SIZES.map((size) => size.value).filter(Boolean);
