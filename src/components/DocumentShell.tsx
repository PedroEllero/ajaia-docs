"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { BrandMark } from "./BrandMark";
import { Editor } from "./Editor";
import { ShareDialog } from "./ShareDialog";
import { AlertIcon, MoreHorizontalIcon, ShareIcon } from "./icons";

type Props = {
  documentId: string;
  title: string;
  content: string;
  access: "owner" | "editor" | "viewer";
  ownerName: string;
};

export function DocumentShell({ documentId, title, content, access, ownerName }: Props) {
  const router = useRouter();
  const [shareOpen, setShareOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    function onPointerDown(event: PointerEvent) {
      if (!menuRef.current?.contains(event.target as Node)) setMenuOpen(false);
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setMenuOpen(false);
    }
    window.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [menuOpen]);

  async function confirmDelete() {
    setDeleting(true);
    setDeleteError(null);
    try {
      const res = await fetch(`/api/documents/${documentId}`, { method: "DELETE" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Could not delete document");
      router.push("/dashboard");
      router.refresh();
    } catch (err) {
      setDeleteError(err instanceof Error ? err.message : "Could not delete document");
      setDeleting(false);
    }
  }

  return (
    <div className="flex min-h-dvh flex-col bg-sheet sm:bg-paper">
      <header className="sticky top-0 z-30 h-14 border-b border-line bg-canvas/90 backdrop-blur-md">
        <div className="mx-auto flex h-full max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
          <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-2.5 text-sm">
            <Link
              href="/dashboard"
              aria-label="Ajaia Docs home"
              className="flex shrink-0 items-center gap-2.5 rounded-md"
            >
              <BrandMark size={26} />
              <span className="hidden font-display text-[15px] font-[650] tracking-[-0.015em] text-ink sm:inline">
                Ajaia Docs
              </span>
            </Link>
            <span aria-hidden="true" className="text-line-strong">
              /
            </span>
            <Link
              href="/dashboard"
              className="truncate rounded-md font-medium text-muted transition-colors duration-150 hover:text-ink"
            >
              Documents
            </Link>
          </nav>

          <div className="flex shrink-0 items-center gap-1">
            {access === "owner" && (
              <button
                type="button"
                onClick={() => setShareOpen(true)}
                className="inline-flex h-9 items-center gap-2 rounded-lg bg-ink px-3.5 text-sm font-semibold text-white transition-colors duration-150 hover:bg-ink-soft"
              >
                <ShareIcon className="size-4" />
                Share
              </button>
            )}
            <div ref={menuRef} className="relative">
              <button
                type="button"
                aria-label="Document actions"
                aria-haspopup="menu"
                aria-expanded={menuOpen}
                onClick={() => setMenuOpen((open) => !open)}
                className="grid size-9 place-items-center rounded-lg text-muted transition-colors duration-150 hover:bg-ink/5 hover:text-ink"
              >
                <MoreHorizontalIcon className="size-4" />
              </button>
              {menuOpen && (
                <div
                  role="menu"
                  className="absolute right-0 z-40 mt-1 min-w-[13rem] rounded-lg border border-line bg-sheet py-1 shadow-float"
                >
                  <a
                    role="menuitem"
                    href={`/api/documents/${documentId}/export?format=md`}
                    onClick={() => setMenuOpen(false)}
                    className="flex w-full items-center px-3 py-2 text-left text-sm font-medium text-ink no-underline transition-colors duration-150 hover:bg-ink/5"
                  >
                    Export Markdown
                  </a>
                  <a
                    role="menuitem"
                    href={`/api/documents/${documentId}/export?format=pdf`}
                    target="_blank"
                    rel="noopener noreferrer"
                    title="Opens a print view. Choose Save as PDF in the dialog."
                    onClick={() => setMenuOpen(false)}
                    className="flex w-full items-center px-3 py-2 text-left text-sm font-medium text-ink no-underline transition-colors duration-150 hover:bg-ink/5"
                  >
                    Export PDF
                  </a>
                  {access === "owner" && (
                    <>
                      <div role="separator" className="my-1 h-px bg-line" />
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setMenuOpen(false);
                          setDeleteError(null);
                          setConfirmOpen(true);
                        }}
                        className="flex w-full items-center px-3 py-2 text-left text-sm font-medium text-danger transition-colors duration-150 hover:bg-danger-soft"
                      >
                        Delete
                      </button>
                    </>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      <Editor
        documentId={documentId}
        initialTitle={title}
        initialContent={content}
        access={access}
        ownerName={ownerName}
      />

      {access === "owner" && (
        <ShareDialog
          documentId={documentId}
          ownerName={ownerName}
          open={shareOpen}
          onClose={() => setShareOpen(false)}
        />
      )}

      {confirmOpen && (
        <ConfirmDeleteDialog
          title={title}
          busy={deleting}
          error={deleteError}
          onCancel={() => {
            if (deleting) return;
            setConfirmOpen(false);
            setDeleteError(null);
          }}
          onConfirm={() => void confirmDelete()}
        />
      )}
    </div>
  );
}

function ConfirmDeleteDialog({
  title,
  busy,
  error,
  onCancel,
  onConfirm,
}: {
  title: string;
  busy: boolean;
  error: string | null;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && !busy) onCancel();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [busy, onCancel]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-ink/30 backdrop-blur-[2px] sm:items-center sm:p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !busy) onCancel();
      }}
    >
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="delete-title"
        aria-describedby="delete-description"
        className="w-full max-w-[24rem] rounded-t-2xl border border-line bg-sheet p-5 shadow-float sm:rounded-[14px] sm:p-6"
      >
        <h2
          id="delete-title"
          className="font-display text-xl font-[650] tracking-[-0.015em] text-ink"
        >
          Delete “{title}”?
        </h2>
        <p id="delete-description" className="mt-1.5 text-sm text-muted">
          This cannot be undone. The document and its shares will be permanently deleted.
        </p>
        {error && (
          <p role="alert" className="mt-3 flex items-start gap-2 text-sm text-danger">
            <AlertIcon className="mt-0.5 size-4 shrink-0" />
            {error}
          </p>
        )}
        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            autoFocus
            disabled={busy}
            onClick={onCancel}
            className="inline-flex h-10 items-center rounded-lg border border-line-strong bg-sheet px-4 text-sm font-semibold text-ink transition-colors duration-150 hover:border-ink/25 disabled:opacity-60"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={onConfirm}
            className="inline-flex h-10 items-center rounded-lg bg-danger px-4 text-sm font-semibold text-white transition-colors duration-150 hover:bg-danger/90 disabled:opacity-60"
          >
            {busy ? "Deleting…" : "Delete"}
          </button>
        </div>
      </div>
    </div>
  );
}
