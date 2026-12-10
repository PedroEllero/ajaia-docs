"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { BrandMark } from "./BrandMark";
import { DocumentShell } from "./DocumentShell";
import { ArrowRightIcon } from "./icons";

type Access = "owner" | "editor" | "viewer";

type LoadedDocument = {
  id: string;
  title: string;
  content: string;
  access: Access;
  ownerName: string;
  updatedAt?: string;
};

type Props = {
  documentId: string;
};

const CACHE_PREFIX = "ajaia:doc:";

function readCached(documentId: string): LoadedDocument | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = sessionStorage.getItem(`${CACHE_PREFIX}${documentId}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as LoadedDocument;
    if (!parsed?.id || parsed.id !== documentId) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function writeDocumentCache(doc: LoadedDocument) {
  if (typeof window === "undefined") return;
  try {
    sessionStorage.setItem(`${CACHE_PREFIX}${doc.id}`, JSON.stringify(doc));
  } catch {
    // ignore quota / private mode
  }
}

export function patchDocumentCache(
  documentId: string,
  patch: Partial<Pick<LoadedDocument, "title" | "content" | "access" | "ownerName" | "updatedAt">>,
) {
  const current = readCached(documentId);
  if (!current) return;
  writeDocumentCache({
    ...current,
    ...patch,
    updatedAt: patch.updatedAt || new Date().toISOString(),
  });
}

function isCacheNewer(cached: LoadedDocument, apiUpdatedAt: string | undefined): boolean {
  if (!cached.updatedAt || !apiUpdatedAt) return false;
  return Date.parse(cached.updatedAt) > Date.parse(apiUpdatedAt);
}

/**
 * Load documents via the API (same serverless surface as create/save) instead of
 * SSR Prisma. On Vercel, page SSR and API routes get separate /tmp SQLite copies,
 * so SSR often 404s right after a successful POST.
 */
export function DocumentLoader({ documentId }: Props) {
  const [doc, setDoc] = useState<LoadedDocument | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "missing" | "error">("loading");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const cached = readCached(documentId);
    if (cached) {
      setDoc(cached);
      setStatus("ready");
    } else {
      setStatus("loading");
      setDoc(null);
    }

    async function load() {
      setError(null);
      try {
        const res = await fetch(`/api/documents/${documentId}`, { cache: "no-store" });
        const data = await res.json().catch(() => ({}));
        if (cancelled) return;

        if (res.status === 404) {
          if (!cached) setStatus("missing");
          return;
        }
        if (!res.ok) {
          if (!cached) {
            setStatus("error");
            setError(data.error || "Could not load document.");
          }
          return;
        }

        const next: LoadedDocument = {
          id: data.document.id,
          title: data.document.title,
          content: data.document.content,
          access: data.document.access,
          ownerName: data.document.owner?.name || "Unknown",
          updatedAt: data.document.updatedAt,
        };
        // A cold Vercel instance may re-copy seed.db and look "older" than this
        // tab's session edits — keep the newer cache for the demo walkthrough.
        if (cached && isCacheNewer(cached, data.document.updatedAt)) {
          setDoc(cached);
          setStatus("ready");
          return;
        }
        writeDocumentCache(next);
        setDoc(next);
        setStatus("ready");
      } catch (err) {
        if (cancelled) return;
        if (!cached) {
          setStatus("error");
          setError(err instanceof Error ? err.message : "Could not load document.");
        }
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, [documentId]);

  if (status === "loading") {
    return (
      <main className="atmosphere flex min-h-dvh items-center justify-center px-6">
        <p className="text-sm text-muted">Loading document…</p>
      </main>
    );
  }

  if (status === "missing" || !doc) {
    return (
      <main className="atmosphere flex min-h-dvh flex-col justify-center px-6 py-16 sm:px-10">
        <div className="mx-auto w-full max-w-6xl">
          <div className="max-w-xl">
            <BrandMark size={40} />
            <p className="mt-8 text-sm font-semibold text-accent">Not available</p>
            <h1 className="mt-2 font-display text-[clamp(2.25rem,5vw,3.25rem)] leading-[1.02] font-[680] tracking-[-0.035em] text-ink">
              This page isn&apos;t available
            </h1>
            <p className="mt-4 max-w-md text-base leading-relaxed text-muted sm:text-[17px]">
              {error ||
                "The document may not exist, or it hasn't been shared with you. Ask the owner for access if you think this is a mistake."}
            </p>
            <Link
              href="/dashboard"
              className="group mt-8 inline-flex h-11 items-center gap-2 rounded-lg bg-ink px-4 text-[15px] font-semibold text-white transition-colors duration-150 hover:bg-ink-soft"
            >
              Back to documents
              <ArrowRightIcon className="size-4 transition-transform duration-200 group-hover:translate-x-0.5" />
            </Link>
          </div>
        </div>
      </main>
    );
  }

  if (status === "error") {
    return (
      <main className="atmosphere flex min-h-dvh flex-col justify-center px-6 py-16 sm:px-10">
        <div className="mx-auto w-full max-w-xl">
          <BrandMark size={40} />
          <p className="mt-8 text-sm font-semibold text-danger">Could not load</p>
          <h1 className="mt-2 font-display text-3xl font-[680] tracking-[-0.03em] text-ink">
            Something went wrong
          </h1>
          <p className="mt-4 text-muted">{error}</p>
          <Link
            href="/dashboard"
            className="mt-8 inline-flex h-11 items-center rounded-lg bg-ink px-4 text-[15px] font-semibold text-white"
          >
            Back to documents
          </Link>
        </div>
      </main>
    );
  }

  return (
    <DocumentShell
      documentId={doc.id}
      title={doc.title}
      content={doc.content}
      access={doc.access}
      ownerName={doc.ownerName}
    />
  );
}
