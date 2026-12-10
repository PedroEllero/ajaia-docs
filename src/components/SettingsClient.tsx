"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { BrandMark } from "@/components/BrandMark";
import { AlertIcon, ChevronRightIcon, LogOutIcon } from "@/components/icons";

type Props = {
  initialName: string;
  initialEmail: string;
};

type Feedback = { kind: "ok" | "error"; message: string } | null;

const inputClass =
  "h-11 w-full rounded-lg border border-line-strong bg-sheet px-3.5 text-[15px] text-ink outline-none transition-[border-color,box-shadow] duration-150 placeholder:text-faint focus:border-accent focus:ring-[3px] focus:ring-accent/15 disabled:opacity-60";

const primaryButton =
  "inline-flex h-10 items-center justify-center rounded-lg bg-ink px-4 text-sm font-semibold text-white transition-colors duration-150 hover:bg-ink-soft disabled:cursor-wait disabled:opacity-60";

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
}

async function patchAccount(body: Record<string, unknown>) {
  const res = await fetch("/api/account", {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = (await res.json().catch(() => ({}))) as {
    error?: string;
    user?: { id: string; name: string; email: string };
  };
  if (!res.ok || !data.user) {
    throw new Error(data.error || "Could not save changes.");
  }
  return data.user;
}

export function SettingsClient({ initialName, initialEmail }: Props) {
  const router = useRouter();
  const [name, setName] = useState(initialName);
  const [email, setEmail] = useState(initialEmail);
  const [saved, setSaved] = useState({ name: initialName, email: initialEmail });

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-30 border-b border-line/80 bg-canvas/85 backdrop-blur-md">
        <div className="mx-auto flex h-14 w-full max-w-5xl items-center justify-between gap-4 px-4 sm:px-6">
          <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-2.5 text-sm">
            <Link
              href="/dashboard"
              aria-label="Ajaia Docs home"
              className="flex shrink-0 items-center gap-2.5 rounded-md"
            >
              <BrandMark size={28} />
              <span className="hidden font-display text-[17px] font-[650] tracking-[-0.02em] text-ink sm:inline">
                Ajaia Docs
              </span>
            </Link>
            <ChevronRightIcon className="size-3.5 text-line-strong" />
            <Link
              href="/dashboard"
              className="truncate rounded-md font-medium text-muted transition-colors duration-150 hover:text-ink"
            >
              Documents
            </Link>
          </nav>
          <button
            type="button"
            onClick={() => void logout()}
            className="inline-flex h-9 items-center gap-2 rounded-md px-2.5 text-sm font-medium text-muted transition-colors duration-150 hover:bg-ink/5 hover:text-ink"
          >
            <LogOutIcon className="size-4" />
            Sign out
          </button>
        </div>
      </header>

      <section className="band">
        <div className="mx-auto flex w-full max-w-5xl items-center gap-5 px-4 pt-10 pb-8 sm:px-6 sm:pt-14">
          <span
            aria-hidden="true"
            className="grid size-14 shrink-0 place-items-center rounded-full bg-ink text-lg font-semibold tracking-wide text-white"
          >
            {initials(saved.name)}
          </span>
          <div className="min-w-0">
            <h1 className="font-display text-[2.25rem] leading-none font-[680] tracking-[-0.035em] text-ink sm:text-[2.75rem]">
              Account
            </h1>
            <p className="mt-3 truncate text-[15px] text-muted">
              <span className="font-medium text-ink-soft">{saved.name}</span>
              <span className="text-faint"> · </span>
              {saved.email}
            </p>
          </div>
        </div>
      </section>

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 pb-20 sm:px-6">
        <NameForm
          name={name}
          setName={setName}
          saved={saved.name}
          onSaved={(user) => {
            setSaved((s) => ({ ...s, name: user.name }));
            setName(user.name);
            router.refresh();
          }}
        />
        <EmailForm
          email={email}
          setEmail={setEmail}
          saved={saved.email}
          onSaved={(user) => {
            setSaved((s) => ({ ...s, email: user.email }));
            setEmail(user.email);
            router.refresh();
          }}
        />
        <PasswordForm />
      </main>
    </div>
  );
}

function SettingsSection({
  id,
  title,
  description,
  children,
}: {
  id: string;
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <section
      aria-labelledby={`${id}-heading`}
      className="grid gap-5 border-b border-line py-8 first:mt-2 md:grid-cols-[minmax(0,14rem)_minmax(0,1fr)] md:gap-12"
    >
      <div>
        <h2 id={`${id}-heading`} className="text-[15px] font-semibold text-ink">
          {title}
        </h2>
        <p className="mt-1 text-sm text-muted">{description}</p>
      </div>
      <div className="max-w-md">{children}</div>
    </section>
  );
}

function Field({
  id,
  label,
  hint,
  children,
}: {
  id: string;
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-[13px] font-medium text-ink-soft">
        {label}
      </label>
      {children}
      {hint && <p className="mt-1.5 text-xs text-faint">{hint}</p>}
    </div>
  );
}

function FormFooter({
  busy,
  disabled,
  feedback,
  label,
}: {
  busy: boolean;
  disabled?: boolean;
  feedback: Feedback;
  label: string;
}) {
  return (
    <div className="flex flex-wrap items-center gap-3 pt-1">
      <button type="submit" disabled={busy || disabled} className={primaryButton}>
        {busy ? "Saving…" : label}
      </button>
      {feedback?.kind === "error" && (
        <p role="alert" className="flex items-start gap-2 text-sm text-danger">
          <AlertIcon className="mt-0.5 size-4 shrink-0" />
          {feedback.message}
        </p>
      )}
      {feedback?.kind === "ok" && (
        <p role="status" className="text-sm font-medium text-accent-ink">
          {feedback.message}
        </p>
      )}
    </div>
  );
}

function useSubmit(run: () => Promise<string>) {
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<Feedback>(null);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setFeedback(null);
    try {
      setFeedback({ kind: "ok", message: await run() });
    } catch (err) {
      setFeedback({
        kind: "error",
        message: err instanceof Error ? err.message : "Could not save changes.",
      });
    } finally {
      setBusy(false);
    }
  }

  return { busy, feedback, onSubmit, clear: () => setFeedback(null) };
}

type SavedUser = { id: string; name: string; email: string };

function NameForm({
  name,
  setName,
  saved,
  onSaved,
}: {
  name: string;
  setName: (v: string) => void;
  saved: string;
  onSaved: (user: SavedUser) => void;
}) {
  const { busy, feedback, onSubmit, clear } = useSubmit(async () => {
    const user = await patchAccount({ type: "name", name });
    onSaved(user);
    return "Name updated.";
  });

  return (
    <SettingsSection
      id="name"
      title="Display name"
      description="Shown to collaborators on shared documents."
    >
      <form onSubmit={onSubmit} className="space-y-4">
        <Field id="settings-name" label="Name">
          <input
            id="settings-name"
            className={inputClass}
            type="text"
            name="name"
            autoComplete="name"
            maxLength={80}
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              clear();
            }}
            required
          />
        </Field>
        <FormFooter
          busy={busy}
          disabled={name.trim() === saved}
          feedback={feedback}
          label="Save name"
        />
      </form>
    </SettingsSection>
  );
}

function EmailForm({
  email,
  setEmail,
  saved,
  onSaved,
}: {
  email: string;
  setEmail: (v: string) => void;
  saved: string;
  onSaved: (user: SavedUser) => void;
}) {
  const [password, setPassword] = useState("");
  const { busy, feedback, onSubmit, clear } = useSubmit(async () => {
    const user = await patchAccount({ type: "email", email, currentPassword: password });
    setPassword("");
    onSaved(user);
    return "Email updated.";
  });

  return (
    <SettingsSection
      id="email"
      title="Email address"
      description="Used to sign in. Confirm your password to change it."
    >
      <form onSubmit={onSubmit} className="space-y-4">
        <Field id="settings-email" label="Email">
          <input
            id="settings-email"
            className={inputClass}
            type="email"
            name="email"
            autoComplete="email"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              clear();
            }}
            required
          />
        </Field>
        <Field id="settings-email-password" label="Current password">
          <input
            id="settings-email-password"
            className={inputClass}
            type="password"
            name="currentPassword"
            autoComplete="current-password"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              clear();
            }}
            required
          />
        </Field>
        <FormFooter
          busy={busy}
          disabled={email.trim().toLowerCase() === saved || !password}
          feedback={feedback}
          label="Update email"
        />
      </form>
    </SettingsSection>
  );
}

function PasswordForm() {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const mismatch = confirm.length > 0 && next !== confirm;

  const { busy, feedback, onSubmit, clear } = useSubmit(async () => {
    if (next !== confirm) throw new Error("New passwords do not match.");
    await patchAccount({ type: "password", currentPassword: current, newPassword: next });
    setCurrent("");
    setNext("");
    setConfirm("");
    return "Password updated.";
  });

  return (
    <SettingsSection
      id="password"
      title="Password"
      description="Use at least 8 characters, with a letter and a number. You stay signed in on this device."
    >
      <form onSubmit={onSubmit} className="space-y-4">
        <Field id="settings-current-password" label="Current password">
          <input
            id="settings-current-password"
            className={inputClass}
            type="password"
            name="currentPassword"
            autoComplete="current-password"
            value={current}
            onChange={(e) => {
              setCurrent(e.target.value);
              clear();
            }}
            required
          />
        </Field>
        <Field
          id="settings-new-password"
          label="New password"
          hint="At least 8 characters, with a letter and a number."
        >
          <input
            id="settings-new-password"
            className={inputClass}
            type="password"
            name="newPassword"
            autoComplete="new-password"
            minLength={8}
            value={next}
            onChange={(e) => {
              setNext(e.target.value);
              clear();
            }}
            required
          />
        </Field>
        <Field id="settings-confirm-password" label="Confirm new password">
          <input
            id="settings-confirm-password"
            className={inputClass}
            type="password"
            name="confirmPassword"
            autoComplete="new-password"
            aria-invalid={mismatch}
            value={confirm}
            onChange={(e) => {
              setConfirm(e.target.value);
              clear();
            }}
            required
          />
          {mismatch && <p className="mt-1.5 text-xs text-danger">Passwords do not match.</p>}
        </Field>
        <FormFooter
          busy={busy}
          disabled={!current || !next || mismatch}
          feedback={feedback}
          label="Change password"
        />
      </form>
    </SettingsSection>
  );
}
