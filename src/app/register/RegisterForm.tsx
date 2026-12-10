"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { BrandMark } from "@/components/BrandMark";
import { AlertIcon, ArrowRightIcon } from "@/components/icons";
import { EMAIL_MAX, NAME_MAX, PASSWORD_MIN, validatePassword } from "@/lib/register-validation";

const inputClass =
  "h-11 w-full rounded-lg border border-line-strong bg-sheet px-3.5 text-[15px] text-ink outline-none transition-[border-color,box-shadow] duration-150 placeholder:text-faint focus:border-accent focus:ring-[3px] focus:ring-accent/15";
const labelClass = "mb-1.5 block text-[13px] font-medium text-ink-soft";

/** UX-only checks that mirror the server rules; the server remains the source of truth. */
function validateClient(name: string, email: string, password: string, confirm: string) {
  if (!name.trim()) return "Enter your name.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return "Enter a valid email address.";
  const pw = validatePassword(password);
  if (pw) return pw;
  if (password !== confirm) return "Passwords do not match.";
  return null;
}

export function RegisterForm() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    const problem = validateClient(name, email, password, confirm);
    if (problem) {
      setError(problem);
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password }),
      });
      const data = (await res.json().catch(() => null)) as { error?: unknown } | null;
      if (!res.ok) {
        // Show only the short message our API returns; never anything else.
        const message = typeof data?.error === "string" && data.error.length < 200 ? data.error : null;
        setError(message ?? "Unable to create account. Try again.");
        setBusy(false);
        return;
      }
      router.push("/dashboard");
      router.refresh();
    } catch {
      setError("Unable to create account. Try again.");
      setBusy(false);
    }
  }

  return (
    <main className="atmosphere flex min-h-dvh flex-col">
      <div className="mx-auto grid w-full max-w-6xl flex-1 content-center items-center gap-8 px-6 py-9 sm:gap-10 sm:px-10 sm:py-12 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] lg:gap-16 lg:py-20">
        <section className="max-w-xl">
          <div className="rise">
            <BrandMark size={44} />
          </div>
          <h1 className="rise mt-6 font-display sm:mt-7 text-[clamp(3.25rem,8vw,6.5rem)] leading-[0.9] font-[720] tracking-[-0.045em] text-ink [animation-delay:70ms]">
            Ajaia <span className="font-[400] text-accent">Docs</span>
          </h1>
          <p className="rise mt-6 font-display text-[clamp(1.375rem,2.4vw,1.875rem)] leading-[1.15] font-[560] tracking-[-0.02em] text-ink-soft [animation-delay:140ms]">
            Create your workspace account.
          </p>
          <p className="rise mt-4 max-w-md text-base leading-relaxed text-muted [animation-delay:210ms] sm:text-[17px]">
            Start writing, autosave every change, and share documents only with the people you
            choose.
          </p>
        </section>

        <section
          aria-labelledby="register-title"
          className="rise w-full max-w-[26rem] [animation-delay:280ms] lg:justify-self-end"
        >
          <div className="rounded-[14px] border border-line bg-sheet p-6 shadow-float sm:p-8">
            <h2
              id="register-title"
              className="font-display text-xl font-[640] tracking-[-0.015em] text-ink"
            >
              Create account
            </h2>
            <p className="mt-1 text-sm text-muted">It only takes a few seconds.</p>

            <form onSubmit={onSubmit} noValidate className="mt-6 space-y-4">
              <div>
                <label htmlFor="name" className={labelClass}>
                  Name
                </label>
                <input
                  id="name"
                  className={inputClass}
                  type="text"
                  name="name"
                  autoComplete="name"
                  maxLength={NAME_MAX}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>
              <div>
                <label htmlFor="email" className={labelClass}>
                  Email
                </label>
                <input
                  id="email"
                  className={inputClass}
                  type="email"
                  name="email"
                  autoComplete="email"
                  maxLength={EMAIL_MAX}
                  placeholder="name@ajaia.dev"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
              <div>
                <label htmlFor="password" className={labelClass}>
                  Password
                </label>
                <input
                  id="password"
                  className={inputClass}
                  type="password"
                  name="password"
                  autoComplete="new-password"
                  aria-describedby="password-hint"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
                <p id="password-hint" className="mt-1.5 text-xs text-faint">
                  At least {PASSWORD_MIN} characters, with a letter and a number.
                </p>
              </div>
              <div>
                <label htmlFor="confirm" className={labelClass}>
                  Confirm password
                </label>
                <input
                  id="confirm"
                  className={inputClass}
                  type="password"
                  name="confirm"
                  autoComplete="new-password"
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                  required
                />
              </div>

              {error && (
                <p role="alert" className="flex items-start gap-2 text-sm text-danger">
                  <AlertIcon className="mt-0.5 size-4 shrink-0" />
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={busy}
                className="group inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-ink px-4 text-[15px] font-semibold text-white transition-colors duration-150 hover:bg-ink-soft disabled:cursor-wait disabled:opacity-70"
              >
                {busy ? (
                  "Creating account…"
                ) : (
                  <>
                    Create account
                    <ArrowRightIcon className="size-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                  </>
                )}
              </button>
            </form>

            <div className="mt-7 border-t border-line pt-5 text-sm text-muted">
              Already have an account?{" "}
              <Link href="/login" className="font-semibold text-accent hover:underline">
                Sign in
              </Link>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
