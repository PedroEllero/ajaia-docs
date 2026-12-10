"use client";

import { useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from "react";
import { parseSuggestQuery } from "@/lib/user-suggest";
import { AlertIcon, ChevronDownIcon, XIcon } from "./icons";

type UserOption = { id: string; name: string; email: string };
type ShareRole = "viewer" | "editor";
type ShareRow = {
  id: string;
  role: string;
  user: UserOption;
};

const ROLE_INFO: Record<ShareRole, { label: string; detail: string; hint: string }> = {
  editor: {
    label: "Editor",
    detail: "can edit",
    hint: "Editor: can edit the title and content.",
  },
  viewer: {
    label: "Viewer",
    detail: "read only",
    hint: "Viewer: read only — can open the document but not change it.",
  },
};

function roleOf(value: string): ShareRole {
  return value === "editor" ? "editor" : "viewer";
}

const SUGGEST_DEBOUNCE_MS = 200;

type Props = {
  documentId: string;
  ownerName?: string;
  open: boolean;
  onClose: () => void;
};

function isValidEmail(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
}

function RoleBadge({ role }: { role: ShareRole }) {
  const info = ROLE_INFO[role];
  return (
    <span
      title={`${info.label}: ${info.detail}`}
      className={`shrink-0 rounded-[5px] px-1.5 py-0.5 text-xs font-semibold ${
        role === "editor" ? "bg-accent-soft text-accent-ink" : "bg-paper text-ink-soft"
      }`}
    >
      {info.label}
      <span className="font-normal opacity-80"> · {info.detail}</span>
    </span>
  );
}

function Avatar({ name }: { name: string }) {
  return (
    <span
      aria-hidden="true"
      className="grid size-8 shrink-0 place-items-center rounded-full bg-paper text-[11px] font-semibold text-ink-soft"
    >
      {initials(name)}
    </span>
  );
}

const fieldClass =
  "h-10 rounded-lg border border-line-strong bg-sheet text-sm text-ink outline-none transition-[border-color,box-shadow] duration-150 placeholder:text-faint focus:border-accent focus:ring-[3px] focus:ring-accent/15";

export function ShareDialog({ documentId, ownerName, open, onClose }: Props) {
  const [shares, setShares] = useState<ShareRow[]>([]);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<ShareRole>("editor");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [suggestResult, setSuggestResult] = useState<{ key: string; users: UserOption[] }>({
    key: "",
    users: [],
  });
  const [activeIndex, setActiveIndex] = useState(-1);
  const [suggestDismissed, setSuggestDismissed] = useState(false);
  const [pickedEmail, setPickedEmail] = useState<string | null>(null);
  const emailRef = useRef<HTMLInputElement>(null);

  const suggestKey = email.trim().toLowerCase();
  const wantsSuggestions = parseSuggestQuery(suggestKey) !== null && suggestKey !== pickedEmail;
  const suggestions =
    open && wantsSuggestions && !suggestDismissed && suggestResult.key === suggestKey
      ? suggestResult.users.filter((u) => u.email.toLowerCase() !== suggestKey)
      : [];
  const listOpen = suggestions.length > 0;
  const active = activeIndex < suggestions.length ? activeIndex : -1;

  useEffect(() => {
    if (!open || !wantsSuggestions) return;
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      try {
        const res = await fetch(`/api/users/suggest?q=${encodeURIComponent(suggestKey)}`, {
          signal: controller.signal,
        });
        const data = res.ok ? ((await res.json()) as { users: UserOption[] }) : { users: [] };
        setSuggestResult({ key: suggestKey, users: data.users });
        setActiveIndex(data.users.length > 0 ? 0 : -1);
      } catch {
        // Aborted by a newer keystroke, or offline: keep typing without suggestions.
      }
    }, SUGGEST_DEBOUNCE_MS);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [open, wantsSuggestions, suggestKey]);

  useEffect(() => {
    if (!open) return;
    void (async () => {
      const sharesRes = await fetch(`/api/documents/${documentId}/shares`);
      const sharesData = await sharesRes.json();
      if (sharesRes.ok) setShares(sharesData.shares);
      else setError(sharesData.error || "Could not load shares.");
      setLoaded(true);
    })();
  }, [open, documentId]);

  useEffect(() => {
    if (!open) return;
    emailRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const shareRoleByUserId = new Map(shares.map((s) => [s.user.id, roleOf(s.role)]));

  function pickSuggestion(user: UserOption) {
    setEmail(user.email);
    setPickedEmail(user.email.toLowerCase());
    setActiveIndex(-1);
    setError(null);
    emailRef.current?.focus();
  }

  function onEmailKeyDown(event: ReactKeyboardEvent<HTMLInputElement>) {
    if (!listOpen) return;
    const count = suggestions.length;
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveIndex((active + 1) % count);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex(active <= 0 ? count - 1 : active - 1);
    } else if (event.key === "Enter" && active >= 0) {
      event.preventDefault();
      pickSuggestion(suggestions[active]!);
    } else if (event.key === "Escape") {
      // Close only the popup; the window listener would close the whole dialog.
      event.preventDefault();
      event.stopPropagation();
      setSuggestDismissed(true);
    }
  }

  async function share() {
    const trimmed = email.trim().toLowerCase();
    if (!isValidEmail(trimmed)) {
      setError("Enter a valid email address.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/documents/${documentId}/shares`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: trimmed, role }),
      });
      const data = await res.json();
      if (!res.ok) {
        const message =
          data.error === "You already own this document."
            ? data.error
            : "Could not share with that email.";
        throw new Error(message);
      }
      setShares((prev) => {
        const without = prev.filter((s) => s.user.id !== data.share.user.id);
        return [...without, data.share];
      });
      setEmail("");
      setPickedEmail(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not share with that email.");
    } finally {
      setBusy(false);
    }
  }

  async function revoke(userId: string) {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/documents/${documentId}/shares?userId=${userId}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not revoke access");
      setShares((prev) => prev.filter((s) => s.user.id !== userId));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not revoke access");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-ink/30 backdrop-blur-[2px] sm:items-center sm:p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="share-title"
        aria-describedby="share-description"
        className="max-h-[88dvh] w-full max-w-[30rem] overflow-y-auto rounded-t-2xl border border-line bg-sheet p-5 shadow-float sm:rounded-[14px] sm:p-6"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2
              id="share-title"
              className="font-display text-xl font-[650] tracking-[-0.015em] text-ink"
            >
              Share document
            </h2>
            <p id="share-description" className="mt-1 text-sm text-muted">
              Enter a teammate&apos;s email. Type 4+ letters to see suggestions.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="-mt-1 -mr-1.5 grid size-8 shrink-0 place-items-center rounded-md text-muted transition-colors duration-150 hover:bg-ink/5 hover:text-ink"
          >
            <XIcon className="size-[18px]" />
          </button>
        </div>

        <form
          onSubmit={(event) => {
            event.preventDefault();
            void share();
          }}
          className="mt-5 flex flex-col gap-2 sm:flex-row"
        >
          <label htmlFor="share-email" className="sr-only">
            Email
          </label>
          <div className="relative min-w-0 flex-1">
            <input
              id="share-email"
              ref={emailRef}
              type="email"
              role="combobox"
              autoComplete="off"
              aria-autocomplete="list"
              aria-expanded={listOpen}
              aria-controls="share-email-suggestions"
              aria-activedescendant={
                listOpen && active >= 0 ? `share-suggest-${suggestions[active]!.id}` : undefined
              }
              placeholder="name@ajaia.dev"
              className={`${fieldClass} w-full px-3`}
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                setSuggestDismissed(false);
              }}
              onKeyDown={onEmailKeyDown}
              onFocus={() => setSuggestDismissed(false)}
              onBlur={() => setSuggestDismissed(true)}
            />
            <ul
              id="share-email-suggestions"
              role="listbox"
              aria-label="Suggested people"
              hidden={!listOpen}
              className="absolute top-full left-0 z-10 mt-1 max-h-64 w-max max-w-[min(26rem,calc(100vw-3rem))] min-w-full overflow-y-auto rounded-lg border border-line bg-sheet py-1 shadow-float"
            >
              {suggestions.map((user, index) => {
                const existingRole = shareRoleByUserId.get(user.id);
                return (
                  <li
                    key={user.id}
                    id={`share-suggest-${user.id}`}
                    role="option"
                    aria-selected={index === active}
                    onMouseDown={(event) => event.preventDefault()}
                    onMouseEnter={() => setActiveIndex(index)}
                    onClick={() => pickSuggestion(user)}
                    className={`flex cursor-pointer items-center gap-3 px-3 py-2 ${
                      index === active ? "bg-ink/5" : ""
                    }`}
                  >
                    <Avatar name={user.name} />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-medium text-ink">{user.name}</div>
                      <div className="truncate text-xs text-muted">
                        {user.email}
                        {existingRole && ` · Has access as ${ROLE_INFO[existingRole].label}`}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
          <div className="flex gap-2">
            <div className="relative flex-1 sm:flex-none">
              <label htmlFor="share-role" className="sr-only">
                Access
              </label>
              <select
                id="share-role"
                aria-describedby="share-role-hint"
                className={`${fieldClass} w-full appearance-none pr-8 pl-3`}
                value={role}
                onChange={(e) => setRole(roleOf(e.target.value))}
              >
                <option value="editor">Editor: can edit</option>
                <option value="viewer">Viewer: read only</option>
              </select>
              <ChevronDownIcon className="pointer-events-none absolute top-1/2 right-2.5 size-4 -translate-y-1/2 text-muted" />
            </div>
            <button
              type="submit"
              disabled={busy || !email.trim()}
              className="h-10 rounded-lg bg-ink px-4 text-sm font-semibold text-white transition-colors duration-150 hover:bg-ink-soft disabled:opacity-50"
            >
              Share
            </button>
          </div>
        </form>
        <p id="share-role-hint" className="mt-2 text-xs text-muted">
          {ROLE_INFO[role].hint}
        </p>

        {error && (
          <p role="alert" className="mt-3 flex items-start gap-2 text-sm text-danger">
            <AlertIcon className="mt-0.5 size-4 shrink-0" />
            {error}
          </p>
        )}

        <div className="mt-6">
          <p className="text-[13px] font-medium text-ink-soft">People with access</p>
          <ul className="mt-2 divide-y divide-line/70 border-y border-line/70">
            {ownerName && (
              <li className="flex items-center gap-3 py-2.5">
                <Avatar name={ownerName} />
                <div className="min-w-0 flex-1 truncate text-sm font-medium text-ink">
                  {ownerName} <span className="font-normal text-muted">(you)</span>
                </div>
                <span className="px-1.5 text-xs font-semibold text-muted">Owner</span>
              </li>
            )}
            {!loaded && <li className="py-3 text-sm text-faint">Loading people…</li>}
            {loaded && shares.length === 0 && (
              <li className="py-3 text-sm text-muted">Not shared with anyone yet.</li>
            )}
            {shares.map((share) => (
              <li key={share.id} className="flex items-center gap-3 py-2.5">
                <Avatar name={share.user.name} />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-medium text-ink">{share.user.name}</div>
                  <div className="truncate text-xs text-muted">{share.user.email}</div>
                </div>
                <RoleBadge role={roleOf(share.role)} />
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void revoke(share.user.id)}
                  aria-label={`Remove ${share.user.name}`}
                  className="shrink-0 rounded-md px-2 py-1 text-xs font-medium text-muted transition-colors duration-150 hover:bg-danger-soft hover:text-danger disabled:opacity-50"
                >
                  Remove
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
