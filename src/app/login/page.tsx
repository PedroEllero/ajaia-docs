"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { BrandMark } from "@/components/BrandMark";
import { AlertIcon, ArrowRightIcon } from "@/components/icons";

const inputClass =
  "h-11 w-full rounded-lg border border-line-strong bg-sheet px-3.5 text-[15px] text-ink outline-none transition-[border-color,box-shadow] duration-150 placeholder:text-faint focus:border-accent focus:ring-[3px] focus:ring-accent/15";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), password }),
      });
      const data = (await res.json().catch(() => null)) as { error?: string } | null;
      if (!res.ok) {
        throw new Error(
          typeof data?.error === "string" && data.error.length < 200
            ? data.error
            : "Sign in failed",
        );
      }
      // Full navigation so the new httpOnly cookie is always sent to middleware on /dashboard.
      window.location.assign("/dashboard");
      return;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sign in failed");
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
            Write together. Share deliberately.
          </p>
          <p className="rise mt-4 max-w-md text-base leading-relaxed text-muted [animation-delay:210ms] sm:text-[17px]">
            A focused editor for internal teams — rich text, autosave, and owner-controlled access
            on every document.
          </p>
        </section>

        <section
          aria-labelledby="sign-in-title"
          className="rise w-full max-w-[26rem] [animation-delay:280ms] lg:justify-self-end"
        >
          <div className="rounded-[14px] border border-line bg-sheet p-6 shadow-float sm:p-8">
            <h2
              id="sign-in-title"
              className="font-display text-xl font-[640] tracking-[-0.015em] text-ink"
            >
              Sign in
            </h2>
            <p className="mt-1 text-sm text-muted">Use your workspace account to continue.</p>

            <form onSubmit={onSubmit} className="mt-6 space-y-4">
              <div>
                <label htmlFor="email" className="mb-1.5 block text-[13px] font-medium text-ink-soft">
                  Email
                </label>
                <input
                  id="email"
                  className={inputClass}
                  type="email"
                  name="email"
                  autoComplete="username"
                  placeholder="name@ajaia.dev"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
              <div>
                <label
                  htmlFor="password"
                  className="mb-1.5 block text-[13px] font-medium text-ink-soft"
                >
                  Password
                </label>
                <input
                  id="password"
                  className={inputClass}
                  type="password"
                  name="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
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
                  "Signing in…"
                ) : (
                  <>
                    Sign in
                    <ArrowRightIcon className="size-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                  </>
                )}
              </button>
            </form>

            <p className="mt-5 text-sm text-muted">
              New here?{" "}
              <Link href="/register" className="font-semibold text-accent hover:underline">
                Create an account
              </Link>
            </p>

            <p className="mt-5 border-t border-line pt-5 text-sm text-muted">
              Demo accounts are listed in the README.
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}
