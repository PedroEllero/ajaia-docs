"use client";

import { useSyncExternalStore, type ReactNode } from "react";
import { useEditorState, type Editor } from "@tiptap/react";
import { FONT_SIZES } from "@/lib/font-size-presets";
import {
  BoldIcon,
  BulletListIcon,
  Heading1Icon,
  Heading2Icon,
  ItalicIcon,
  OrderedListIcon,
  TextIcon,
  UnderlineIcon,
} from "./icons";

export type SaveStatus = "idle" | "pending" | "saving" | "saved" | "error";

type Props = {
  editor: Editor | null;
  status: SaveStatus;
  onSave: () => void;
};

const STATUS: Record<SaveStatus, { label: string; dot: string }> = {
  idle: { label: "Autosave on", dot: "bg-faint" },
  pending: { label: "Saving…", dot: "bg-amber pulse-dot" },
  saving: { label: "Saving…", dot: "bg-amber pulse-dot" },
  saved: { label: "Saved", dot: "bg-accent" },
  error: { label: "Not saved", dot: "bg-danger" },
};

const MAC_KEYS: Record<string, string> = { Mod: "⌘", Alt: "⌥", Shift: "⇧" };

function subscribeScroll(onChange: () => void) {
  window.addEventListener("scroll", onChange, { passive: true });
  return () => window.removeEventListener("scroll", onChange);
}

function subscribeNever() {
  return () => {};
}

function HistoryIcon({ redo = false }: { redo?: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      className={`size-4 ${redo ? "-scale-x-100" : ""}`}
    >
      <path d="M9 14.5 4.5 10 9 5.5" />
      <path d="M4.5 10h10a5 5 0 0 1 0 10H11" />
    </svg>
  );
}

function ClearFormattingIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      className="size-4"
    >
      <path d="M4 7V4h16v3" />
      <path d="M5 20h6" />
      <path d="M13 4 8 20" />
      <path d="m15 15 5 5" />
      <path d="m20 15-5 5" />
    </svg>
  );
}

function ToolButton({
  label,
  shortcut,
  active,
  disabled,
  onClick,
  children,
}: {
  label: string;
  shortcut: string;
  /** Omit for one-shot actions (undo/redo) so no aria-pressed is announced. */
  active?: boolean;
  disabled: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={active}
      title={`${label} (${shortcut})`}
      disabled={disabled}
      onMouseDown={(event) => event.preventDefault()}
      onClick={onClick}
      className={`inline-flex size-9 shrink-0 items-center justify-center rounded-md transition-[background-color,color,transform] duration-150 active:scale-[0.92] disabled:pointer-events-none disabled:opacity-40 sm:size-8 ${
        active ? "bg-accent-soft text-accent-ink" : "text-ink-soft hover:bg-ink/[0.06] hover:text-ink"
      }`}
    >
      {children}
    </button>
  );
}

function Divider() {
  return <span aria-hidden="true" className="mx-1 h-5 w-px shrink-0 bg-line sm:mx-1.5" />;
}

export function Toolbar({ editor, status, onSave }: Props) {
  const stuck = useSyncExternalStore(subscribeScroll, () => window.scrollY > 4, () => false);
  const isMac = useSyncExternalStore(
    subscribeNever,
    () => /Mac|iPhone|iPad|iPod/.test(navigator.userAgent),
    () => false,
  );
  const active = useEditorState({
    editor,
    selector: ({ editor: current }) =>
      current
        ? {
            bold: current.isActive("bold"),
            italic: current.isActive("italic"),
            underline: current.isActive("underline"),
            h1: current.isActive("heading", { level: 1 }),
            h2: current.isActive("heading", { level: 2 }),
            paragraph: current.isActive("paragraph"),
            bulletList: current.isActive("bulletList"),
            orderedList: current.isActive("orderedList"),
            fontSize: (current.getAttributes("fontSize").size as string | undefined) ?? "",
            canUndo: current.can().undo(),
            canRedo: current.can().redo(),
          }
        : null,
  });

  const keys = (...parts: string[]) =>
    isMac
      ? parts.map((part) => MAC_KEYS[part] ?? part).join("")
      : parts.map((part) => (part === "Mod" ? "Ctrl" : part)).join("+");
  const disabled = !editor;
  const { label, dot } = STATUS[status];

  return (
    <div
      data-stuck={stuck}
      className="sticky top-14 z-20 border-b border-line bg-canvas/90 backdrop-blur-md transition-shadow duration-300 data-[stuck=true]:shadow-[0_10px_28px_-20px_rgb(13_27_42/0.45)] print:hidden"
    >
      <div className="mx-auto flex h-12 max-w-[820px] items-center gap-2 px-3 sm:px-6">
        <div
          role="toolbar"
          aria-label="Formatting"
          className="no-scrollbar flex min-w-0 flex-1 items-center gap-0.5 overflow-x-auto"
        >
          <ToolButton
            label="Undo"
            shortcut={keys("Mod", "Z")}
            disabled={disabled || !active?.canUndo}
            onClick={() => editor?.chain().focus().undo().run()}
          >
            <HistoryIcon />
          </ToolButton>
          <ToolButton
            label="Redo"
            shortcut={isMac ? keys("Mod", "Shift", "Z") : keys("Mod", "Y")}
            disabled={disabled || !active?.canRedo}
            onClick={() => editor?.chain().focus().redo().run()}
          >
            <HistoryIcon redo />
          </ToolButton>

          <Divider />

          <ToolButton
            label="Bold"
            shortcut={keys("Mod", "B")}
            active={active?.bold ?? false}
            disabled={disabled}
            onClick={() => editor?.chain().focus().toggleBold().run()}
          >
            <BoldIcon />
          </ToolButton>
          <ToolButton
            label="Italic"
            shortcut={keys("Mod", "I")}
            active={active?.italic ?? false}
            disabled={disabled}
            onClick={() => editor?.chain().focus().toggleItalic().run()}
          >
            <ItalicIcon />
          </ToolButton>
          <ToolButton
            label="Underline"
            shortcut={keys("Mod", "U")}
            active={active?.underline ?? false}
            disabled={disabled}
            onClick={() => editor?.chain().focus().toggleUnderline().run()}
          >
            <UnderlineIcon />
          </ToolButton>

          <Divider />

          <ToolButton
            label="Normal text"
            shortcut={keys("Mod", "Alt", "0")}
            active={active?.paragraph ?? false}
            disabled={disabled}
            onClick={() => editor?.chain().focus().setParagraph().run()}
          >
            <TextIcon />
          </ToolButton>
          <ToolButton
            label="Heading 1"
            shortcut={keys("Mod", "Alt", "1")}
            active={active?.h1 ?? false}
            disabled={disabled}
            onClick={() => editor?.chain().focus().toggleHeading({ level: 1 }).run()}
          >
            <Heading1Icon />
          </ToolButton>
          <ToolButton
            label="Heading 2"
            shortcut={keys("Mod", "Alt", "2")}
            active={active?.h2 ?? false}
            disabled={disabled}
            onClick={() => editor?.chain().focus().toggleHeading({ level: 2 }).run()}
          >
            <Heading2Icon />
          </ToolButton>

          <select
            aria-label="Font size"
            title="Font size"
            value={active?.fontSize ?? ""}
            disabled={disabled}
            onChange={(event) => {
              const size = event.target.value;
              const chain = editor?.chain().focus();
              if (size) chain?.setFontSize(size).run();
              else chain?.unsetFontSize().run();
            }}
            className="ml-0.5 h-9 shrink-0 cursor-pointer rounded-md bg-transparent px-1.5 text-[13px] font-medium text-ink-soft transition-colors duration-150 hover:bg-ink/[0.06] hover:text-ink disabled:pointer-events-none disabled:opacity-40 sm:h-8"
          >
            {FONT_SIZES.map((size) => (
              <option key={size.label} value={size.value}>
                {size.label}
              </option>
            ))}
          </select>

          <Divider />

          <ToolButton
            label="Bulleted list"
            shortcut={keys("Mod", "Shift", "8")}
            active={active?.bulletList ?? false}
            disabled={disabled}
            onClick={() => editor?.chain().focus().toggleBulletList().run()}
          >
            <BulletListIcon />
          </ToolButton>
          <ToolButton
            label="Numbered list"
            shortcut={keys("Mod", "Shift", "7")}
            active={active?.orderedList ?? false}
            disabled={disabled}
            onClick={() => editor?.chain().focus().toggleOrderedList().run()}
          >
            <OrderedListIcon />
          </ToolButton>

          <Divider />

          <ToolButton
            label="Clear formatting"
            shortcut={keys("Mod", "\\")}
            disabled={disabled}
            onClick={() => editor?.chain().focus().unsetAllMarks().clearNodes().run()}
          >
            <ClearFormattingIcon />
          </ToolButton>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <span
            role="status"
            aria-live="polite"
            className="inline-flex items-center gap-2 px-1 text-[13px] text-muted"
          >
            <span aria-hidden="true" className={`size-2 rounded-full ${dot}`} />
            <span className="sr-only sm:not-sr-only">{label}</span>
          </span>
          {status === "error" ? (
            <button
              type="button"
              onClick={onSave}
              className="inline-flex h-8 items-center rounded-md px-2.5 text-[13px] font-semibold text-danger transition-colors duration-150 hover:bg-danger-soft"
            >
              Retry
            </button>
          ) : (
            <button
              type="button"
              onClick={onSave}
              disabled={disabled}
              title={`Save now (${keys("Mod", "S")})`}
              className="hidden h-8 items-center rounded-md border border-line bg-sheet px-2.5 text-[13px] font-medium text-ink-soft transition-colors duration-150 hover:border-line-strong hover:text-ink disabled:opacity-50 sm:inline-flex"
            >
              Save now
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
