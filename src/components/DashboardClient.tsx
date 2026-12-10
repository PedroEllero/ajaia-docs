"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { BrandMark } from "@/components/BrandMark";
import {
  AlertIcon,
  DocumentIcon,
  LogOutIcon,
  MoreHorizontalIcon,
  PlusIcon,
  ShareIcon,
  UploadIcon,
  XIcon,
} from "@/components/icons";
import { writeDocumentCache } from "@/components/DocumentLoader";
import { importFileRejection } from "@/lib/import-file";

type DocItem = {
  id: string;
  title: string;
  updatedAt: string;
  owner: { id: string; name: string; email: string };
  role?: string;
};

type Props = {
  userName: string;
  userEmail: string;
  owned: DocItem[];
  shared: DocItem[];
};

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

function formatRelative(value: string) {
  const date = new Date(value);
  const diff = Date.now() - date.getTime();
  if (diff < MINUTE) return "Just now";
  if (diff < HOUR) return `${Math.floor(diff / MINUTE)}m ago`;
  if (diff < DAY) return `${Math.floor(diff / HOUR)}h ago`;
  if (diff < 2 * DAY) return "Yesterday";
  if (diff < 7 * DAY) return `${Math.floor(diff / DAY)}d ago`;
  const sameYear = date.getFullYear() === new Date().getFullYear();
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    ...(sameYear ? {} : { year: "numeric" }),
  });
}

function formatFull(value: string) {
  return new Date(value).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" });
}

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
}

export function DashboardClient({ userName, userEmail, owned, shared }: Props) {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState<"create" | "import" | null>(null);
  const [removedIds, setRemovedIds] = useState<string[]>([]);
  const [pendingDelete, setPendingDelete] = useState<DocItem | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const busy = pending !== null;
  const ownedVisible = owned.filter((doc) => !removedIds.includes(doc.id));
  const sharedVisible = shared.filter((doc) => !removedIds.includes(doc.id));

  async function createDoc() {
    setPending("create");
    setError(null);
    try {
      const res = await fetch("/api/documents", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: "Untitled document" }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not create document");
      writeDocumentCache({
        id: data.document.id,
        title: data.document.title,
        content: data.document.content || "<p></p>",
        access: "owner",
        ownerName: userName,
        updatedAt: data.document.updatedAt || new Date().toISOString(),
      });
      router.push(`/documents/${data.document.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create document");
      setPending(null);
    }
  }

  async function onImport(file: File | undefined) {
    if (!file) return;
    const rejection = importFileRejection(file.name, file.size);
    if (fileRef.current) fileRef.current.value = "";
    if (rejection) {
      setError(rejection);
      return;
    }
    setPending("import");
    setError(null);
    try {
      const form = new FormData();
      form.append("file", file);
      const res = await fetch("/api/documents/import", { method: "POST", body: form });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Import failed");
      writeDocumentCache({
        id: data.document.id,
        title: data.document.title,
        content: data.document.content || "<p></p>",
        access: "owner",
        ownerName: userName,
        updatedAt: data.document.updatedAt || new Date().toISOString(),
      });
      router.push(`/documents/${data.document.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Import failed");
      setPending(null);
    }
  }

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  async function confirmDelete() {
    if (!pendingDelete) return;
    setDeleting(true);
    setDeleteError(null);
    try {
      const res = await fetch(`/api/documents/${pendingDelete.id}`, { method: "DELETE" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Could not delete document");
      const id = pendingDelete.id;
      setRemovedIds((ids) => (ids.includes(id) ? ids : [...ids, id]));
      setPendingDelete(null);
      setDeleting(false);
      router.refresh();
    } catch (err) {
      setDeleteError(err instanceof Error ? err.message : "Could not delete document");
      setDeleting(false);
    }
  }

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-30 border-b border-line/80 bg-canvas/85 backdrop-blur-md">
        <div className="mx-auto flex h-14 w-full max-w-5xl items-center justify-between gap-4 px-4 sm:px-6">
          <Link
            href="/dashboard"
            aria-label="Ajaia Docs home"
            className="flex items-center gap-2.5 rounded-md"
          >
            <BrandMark size={28} />
            <span className="font-display text-[17px] font-[650] tracking-[-0.02em] text-ink">
              Ajaia Docs
            </span>
          </Link>
          <div className="flex items-center gap-1 sm:gap-3">
            <Link
              href="/settings"
              title={`Account settings · ${userEmail}`}
              aria-label="Account settings"
              className="hidden h-9 items-center gap-2.5 rounded-md px-2 transition-colors duration-150 hover:bg-ink/5 sm:flex"
            >
              <span
                aria-hidden="true"
                className="grid size-7 place-items-center rounded-full bg-ink text-[11px] font-semibold tracking-wide text-white"
              >
                {initials(userName)}
              </span>
              <span className="text-sm font-medium text-ink-soft">{userName}</span>
            </Link>
            <Link
              href="/settings"
              className="inline-flex h-9 items-center rounded-md px-2.5 text-sm font-medium text-muted transition-colors duration-150 hover:bg-ink/5 hover:text-ink"
            >
              Settings
            </Link>
            <span aria-hidden="true" className="hidden h-5 w-px bg-line sm:block" />
            <button
              type="button"
              onClick={() => void logout()}
              className="inline-flex h-9 items-center gap-2 rounded-md px-2.5 text-sm font-medium text-muted transition-colors duration-150 hover:bg-ink/5 hover:text-ink"
            >
              <LogOutIcon className="size-4" />
              Sign out
            </button>
          </div>
        </div>
      </header>

      <section className="band">
        <div className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 pt-10 pb-8 sm:px-6 sm:pt-14 md:flex-row md:items-end md:justify-between">
          <div>
            <h1 className="font-display text-[2.25rem] leading-none font-[680] tracking-[-0.035em] text-ink sm:text-[2.75rem]">
              Documents
            </h1>
            <p className="mt-3 text-[15px] text-muted">
              Signed in as <span className="font-medium text-ink-soft">{userName}</span>
              <span className="text-faint"> · </span>
              {userEmail}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={() => void createDoc()}
              className="inline-flex h-10 items-center gap-2 rounded-lg bg-ink px-4 text-sm font-semibold text-white transition-colors duration-150 hover:bg-ink-soft disabled:opacity-60"
            >
              <PlusIcon className="size-4" />
              {pending === "create" ? "Creating…" : "New document"}
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => fileRef.current?.click()}
              title="Plain text or Markdown, up to 512 KB"
              className="inline-flex h-10 items-center gap-2 rounded-lg border border-line-strong bg-sheet px-4 text-sm font-semibold text-ink transition-colors duration-150 hover:border-ink/25 disabled:opacity-60"
            >
              <UploadIcon className="size-4" />
              {pending === "import" ? "Importing…" : "Import .txt / .md"}
            </button>
            <input
              ref={fileRef}
              type="file"
              accept=".txt,.md,text/plain,text/markdown"
              className="hidden"
              onChange={(e) => void onImport(e.target.files?.[0])}
            />
          </div>
        </div>
      </section>

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 pb-20 sm:px-6">
        {error && (
          <div
            role="alert"
            className="mt-6 flex items-start gap-3 rounded-lg border border-danger/20 bg-danger-soft px-3.5 py-3 text-sm text-danger"
          >
            <AlertIcon className="mt-0.5 size-4 shrink-0" />
            <p className="flex-1">{error}</p>
            <button
              type="button"
              onClick={() => setError(null)}
              aria-label="Dismiss"
              className="-m-1 rounded p-1 text-danger/70 hover:text-danger"
            >
              <XIcon className="size-4" />
            </button>
          </div>
        )}

        <DocSection
          id="owned"
          title="Owned by you"
          items={ownedVisible}
          onDelete={(doc) => {
            setDeleteError(null);
            setPendingDelete(doc);
          }}
          empty={
            <>
              <DocumentIcon className="size-[18px] shrink-0 text-faint" />
              <span>
                No documents yet.{" "}
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void createDoc()}
                  className="font-medium text-accent hover:text-accent-hover hover:underline"
                >
                  Create your first one
                </button>
              </span>
            </>
          }
        />

        <DocSection
          id="shared"
          title="Shared with you"
          items={sharedVisible}
          showOwner
          empty={
            <>
              <ShareIcon className="size-[18px] shrink-0 text-faint" />
              <span>
                Nothing shared with you yet. Documents appear here when an owner grants you access.
              </span>
            </>
          }
        />
      </main>

      {pendingDelete && (
        <ConfirmDeleteDialog
          title={pendingDelete.title}
          busy={deleting}
          error={deleteError}
          onCancel={() => {
            if (deleting) return;
            setPendingDelete(null);
            setDeleteError(null);
          }}
          onConfirm={() => void confirmDelete()}
        />
      )}
    </div>
  );
}

function RoleTag({ role }: { role?: string }) {
  const canEdit = role === "editor";
  return (
    <span
      className={`inline-flex items-center rounded-[5px] px-1.5 py-0.5 text-xs font-semibold ${
        canEdit ? "bg-accent-soft text-accent-ink" : "bg-paper text-ink-soft"
      }`}
    >
      {canEdit ? "Can edit" : "View only"}
    </span>
  );
}

function DocSection({
  id,
  title,
  items,
  empty,
  showOwner,
  onDelete,
}: {
  id: string;
  title: string;
  items: DocItem[];
  empty: ReactNode;
  showOwner?: boolean;
  onDelete?: (doc: DocItem) => void;
}) {
  const columns = showOwner
    ? "md:grid-cols-[minmax(0,1fr)_11rem_6.5rem_6.5rem_2.25rem]"
    : "md:grid-cols-[minmax(0,1fr)_6.5rem_2.25rem]";

  return (
    <section aria-labelledby={`${id}-heading`} className="-mx-3 mt-10 first:mt-8">
      <div
        className={`grid grid-cols-[minmax(0,1fr)_auto] items-end gap-4 border-b border-line px-3 pb-2.5 ${columns}`}
      >
        <h2 id={`${id}-heading`} className="text-[15px] font-semibold text-ink">
          {title}{" "}
          <span className="ml-1 font-normal tabular-nums text-faint">{items.length}</span>
        </h2>
        {showOwner && <span className="hidden text-xs font-medium text-faint md:block">Owner</span>}
        {showOwner && <span className="hidden text-xs font-medium text-faint md:block">Access</span>}
        <span className="hidden text-xs font-medium text-faint md:block">Last edited</span>
        <span aria-hidden="true" className="hidden md:block" />
      </div>

      {items.length === 0 ? (
        <div className="flex items-center gap-3 border-b border-line/70 px-3 py-6 text-sm text-muted">
          {empty}
        </div>
      ) : (
        <ul>
          {items.map((doc) => (
            <li key={doc.id} className="relative border-b border-line/70">
              <Link
                href={`/documents/${doc.id}`}
                className={`group grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 px-3 py-3 transition-colors duration-150 hover:bg-sheet focus-visible:bg-sheet focus-visible:outline-offset-[-2px] ${columns}`}
              >
                <span className="flex min-w-0 items-center gap-3">
                  <span className="grid size-9 shrink-0 place-items-center rounded-lg border border-line bg-sheet text-ink-soft transition-colors duration-150 group-hover:border-accent/30 group-hover:text-accent">
                    <DocumentIcon className="size-[18px]" />
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate text-[15px] font-medium text-ink transition-colors duration-150 group-hover:text-accent-ink">
                      {doc.title}
                    </span>
                    <span className="mt-0.5 block truncate text-[13px] text-muted md:hidden">
                      {showOwner && `${doc.owner.name} · ${doc.role === "editor" ? "Can edit" : "View only"} · `}
                      Edited{" "}
                      <time dateTime={doc.updatedAt} suppressHydrationWarning>
                        {formatRelative(doc.updatedAt)}
                      </time>
                    </span>
                  </span>
                </span>

                {showOwner && (
                  <span className="hidden min-w-0 items-center gap-2 md:flex">
                    <span
                      aria-hidden="true"
                      className="grid size-6 shrink-0 place-items-center rounded-full bg-paper text-[10px] font-semibold text-ink-soft"
                    >
                      {initials(doc.owner.name)}
                    </span>
                    <span className="truncate text-sm text-ink-soft">{doc.owner.name}</span>
                  </span>
                )}
                {showOwner && (
                  <span className="hidden md:block">
                    <RoleTag role={doc.role} />
                  </span>
                )}
                <time
                  dateTime={doc.updatedAt}
                  title={formatFull(doc.updatedAt)}
                  suppressHydrationWarning
                  className="hidden text-sm tabular-nums text-muted md:block"
                >
                  {formatRelative(doc.updatedAt)}
                </time>
                <span aria-hidden="true" className="size-8" />
              </Link>
              <div className="absolute top-1/2 right-3 z-10 -translate-y-1/2">
                <RowMenu
                  href={`/documents/${doc.id}`}
                  title={doc.title}
                  onDelete={onDelete ? () => onDelete(doc) : undefined}
                />
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function RowMenu({
  href,
  title,
  onDelete,
}: {
  href: string;
  title: string;
  onDelete?: () => void;
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function onPointerDown(event: PointerEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    window.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        aria-label={`Actions for ${title}`}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={(event) => {
          event.preventDefault();
          event.stopPropagation();
          setOpen((value) => !value);
        }}
        className="grid size-8 place-items-center rounded-md text-muted transition-colors duration-150 hover:bg-ink/5 hover:text-ink"
      >
        <MoreHorizontalIcon className="size-4" />
      </button>
      {open && (
        <div
          role="menu"
          className="absolute right-0 z-20 mt-1 min-w-[10.5rem] rounded-lg border border-line bg-sheet py-1 shadow-float"
        >
          <Link
            role="menuitem"
            href={href}
            onClick={() => setOpen(false)}
            className="flex w-full items-center px-3 py-2 text-left text-sm font-medium text-ink transition-colors duration-150 hover:bg-ink/5"
          >
            Open
          </Link>
          {onDelete && (
            <button
              type="button"
              role="menuitem"
              onClick={(event) => {
                event.preventDefault();
                event.stopPropagation();
                setOpen(false);
                onDelete();
              }}
              className="flex w-full items-center px-3 py-2 text-left text-sm font-medium text-danger transition-colors duration-150 hover:bg-danger-soft"
            >
              Delete
            </button>
          )}
        </div>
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
