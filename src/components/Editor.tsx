"use client";

import { EditorContent, Extension, useEditor, useEditorState } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Placeholder from "@tiptap/extension-placeholder";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { patchDocumentCache } from "@/components/DocumentLoader";
import { FontSize } from "@/lib/font-size-extension";
import { AlertIcon, EyeIcon } from "./icons";
import { Toolbar, type SaveStatus } from "./Toolbar";

type Access = "owner" | "editor" | "viewer";

type Props = {
  documentId: string;
  initialTitle: string;
  initialContent: string;
  access: Access;
  ownerName: string;
};

const ACCESS_TAG: Record<Access, { label: string; className: string }> = {
  owner: { label: "Owner", className: "bg-accent-soft text-accent-ink" },
  editor: { label: "Can edit", className: "bg-accent-soft text-accent-ink" },
  viewer: { label: "View only", className: "bg-paper text-ink-soft" },
};

const titleClass =
  "block w-full font-display text-[2rem] leading-[1.12] font-[680] tracking-[-0.032em] text-ink sm:text-[2.5rem]";

const ClearFormatting = Extension.create({
  name: "clearFormatting",
  addKeyboardShortcuts() {
    return {
      "Mod-\\": () => this.editor.chain().focus().unsetAllMarks().clearNodes().run(),
    };
  },
});

const formatCount = (n: number) => n.toLocaleString("en-US");

export function Editor({ documentId, initialTitle, initialContent, access, ownerName }: Props) {
  const readOnly = access === "viewer";
  const [title, setTitle] = useState(initialTitle);
  const [saveState, setSaveState] = useState<SaveStatus>("idle");
  const [error, setError] = useState<string | null>(null);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const latest = useRef({ title: initialTitle, content: initialContent });
  const titleRef = useRef<HTMLTextAreaElement>(null);

  const editor = useEditor({
    extensions: [
      // Limited to what the server sanitizer keeps, so formatting never vanishes on reload.
      StarterKit.configure({
        heading: { levels: [1, 2, 3] },
        blockquote: false,
        code: false,
        codeBlock: false,
        horizontalRule: false,
        strike: false,
        link: false,
      }),
      Placeholder.configure({ placeholder: "Start writing…" }),
      ClearFormatting,
      FontSize,
    ],
    content: initialContent || "<p></p>",
    editable: !readOnly,
    immediatelyRender: false,
    editorProps: {
      attributes: {
        role: "textbox",
        "aria-multiline": "true",
        "aria-label": "Document body",
        ...(readOnly ? { "aria-readonly": "true" } : {}),
      },
    },
    onUpdate: ({ editor: current }) => {
      latest.current.content = current.getHTML();
      scheduleSave();
    },
  });

  const counts = useEditorState({
    editor,
    selector: ({ editor: current }) => {
      if (!current) return null;
      const { doc } = current.state;
      const text = doc.textBetween(0, doc.content.size, " ", " ");
      return {
        words: text.split(/\s+/).filter(Boolean).length,
        characters: doc.textContent.length,
      };
    },
  });

  useEffect(() => {
    latest.current.title = title;
  }, [title]);

  const onSaveShortcut = useEffectEvent(() => {
    if (!readOnly) saveNow();
  });

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const mod = event.metaKey || event.ctrlKey;
      if (!mod || event.altKey || event.shiftKey) return;
      if (event.key.toLowerCase() !== "s" && event.code !== "KeyS") return;
      event.preventDefault();
      onSaveShortcut();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    const el = titleRef.current;
    if (!el) return;
    const fit = () => {
      el.style.height = "auto";
      el.style.height = `${el.scrollHeight}px`;
    };
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, [title]);

  useEffect(() => {
    if (readOnly) return;
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      const pendingDebounce = saveTimer.current !== null;
      if (saveState === "pending" || saveState === "saving" || pendingDebounce) {
        event.preventDefault();
        event.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [readOnly, saveState]);

  async function persist() {
    if (readOnly) return;
    setSaveState("saving");
    setError(null);
    try {
      const title = latest.current.title.trim() || "Untitled document";
      const content = latest.current.content;
      const res = await fetch(`/api/documents/${documentId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, content }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || "Save failed");
      }
      patchDocumentCache(documentId, {
        title,
        content,
        updatedAt: data.document?.updatedAt || new Date().toISOString(),
      });
      setSaveState(saveTimer.current ? "pending" : "saved");
    } catch (err) {
      setSaveState("error");
      setError(err instanceof Error ? err.message : "Save failed");
    }
  }

  function scheduleSave() {
    if (readOnly) return;
    setSaveState("pending");
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      saveTimer.current = null;
      void persist();
    }, 700);
  }

  function saveNow() {
    if (saveTimer.current) {
      clearTimeout(saveTimer.current);
      saveTimer.current = null;
    }
    void persist();
  }

  function onTitleChange(value: string) {
    const next = value.replace(/[\r\n]+/g, " ");
    setTitle(next);
    latest.current.title = next;
    scheduleSave();
  }

  const tag = ACCESS_TAG[access];

  return (
    <div className="flex flex-1 flex-col">
      {readOnly ? (
        <div
          role="status"
          className="sticky top-14 z-20 border-b border-line bg-accent-soft/85 backdrop-blur-md print:hidden"
        >
          <div className="mx-auto flex max-w-[820px] items-start gap-2.5 px-4 py-2.5 text-[13px] leading-5 sm:items-center sm:px-6">
            <EyeIcon className="mt-0.5 size-4 shrink-0 text-accent sm:mt-0" />
            <p>
              <span className="font-semibold text-ink">View only.</span>{" "}
              <span className="text-ink-soft">
                You can read this document, but you can&apos;t edit, rename, or share it.
              </span>
            </p>
          </div>
        </div>
      ) : (
        <Toolbar editor={editor} status={saveState} onSave={saveNow} />
      )}

      <div className="flex-1 pb-24 sm:px-6 sm:pt-10 print:p-0">
        <article className="mx-auto min-h-[70vh] max-w-[820px] bg-sheet px-5 pt-9 pb-16 sm:rounded-xl sm:border sm:border-line/80 sm:px-12 sm:pt-14 sm:shadow-page lg:px-[72px] print:min-h-0 print:max-w-none print:border-0 print:p-0 print:shadow-none">
          {readOnly ? (
            <h1 className={titleClass}>{title || "Untitled document"}</h1>
          ) : (
            <textarea
              ref={titleRef}
              rows={1}
              value={title}
              maxLength={200}
              onChange={(e) => onTitleChange(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  editor?.commands.focus("start");
                }
              }}
              placeholder="Untitled document"
              aria-label="Document title"
              className={`${titleClass} resize-none overflow-hidden bg-transparent outline-none placeholder:text-faint`}
            />
          )}

          <div className="mt-4 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[13px] text-muted print:hidden">
            <span
              className={`inline-flex items-center rounded-[5px] px-1.5 py-0.5 text-xs font-semibold ${tag.className}`}
            >
              {tag.label}
            </span>
            <span>{access === "owner" ? "Owned by you" : `Owned by ${ownerName}`}</span>
            {counts && (
              <>
                <span aria-hidden="true" className="text-line-strong">
                  ·
                </span>
                <span className="tabular-nums">
                  {formatCount(counts.words)} {counts.words === 1 ? "word" : "words"}
                  <span className="hidden sm:inline">
                    {" · "}
                    {formatCount(counts.characters)}{" "}
                    {counts.characters === 1 ? "character" : "characters"}
                  </span>
                </span>
              </>
            )}
          </div>

          {error && (
            <p
              role="alert"
              className="mt-4 flex items-start gap-2 rounded-lg bg-danger-soft px-3 py-2 text-sm text-danger"
            >
              <AlertIcon className="mt-0.5 size-4 shrink-0" />
              {error}
            </p>
          )}

          <EditorContent editor={editor} className="prose-ajaia mt-9" />
        </article>
      </div>
    </div>
  );
}
