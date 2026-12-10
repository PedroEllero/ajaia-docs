"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { DashboardClient } from "@/components/DashboardClient";
import { DashboardToolbar } from "@/components/DashboardToolbar";
import type { DocumentListItem, SharedDocumentListItem } from "@/lib/list-documents";

const SEARCH_DEBOUNCE_MS = 300;

type ListResponse = {
  owned: DocumentListItem[];
  shared: SharedDocumentListItem[];
  nextCursorOwned: string | null;
  nextCursorShared: string | null;
};

type Props = {
  userName: string;
  userEmail: string;
  initialQ: string;
  initialOwned: DocumentListItem[];
  initialShared: SharedDocumentListItem[];
  initialNextCursorOwned: string | null;
  initialNextCursorShared: string | null;
};

function mergeById<T extends { id: string }>(current: T[], incoming: T[]): T[] {
  const seen = new Set(current.map((item) => item.id));
  const extra = incoming.filter((item) => !seen.has(item.id));
  return extra.length === 0 ? current : [...current, ...extra];
}

function syncQueryString(q: string) {
  if (typeof window === "undefined") return;
  const url = new URL(window.location.href);
  const trimmed = q.trim();
  if (trimmed) url.searchParams.set("q", trimmed);
  else url.searchParams.delete("q");
  window.history.replaceState(null, "", `${url.pathname}${url.search}${url.hash}`);
}

async function fetchDocuments(
  params: { q: string; cursorOwned?: string | null; cursorShared?: string | null },
  signal?: AbortSignal,
): Promise<ListResponse> {
  const search = new URLSearchParams();
  const trimmed = params.q.trim();
  if (trimmed) search.set("q", trimmed);
  if (params.cursorOwned) search.set("cursorOwned", params.cursorOwned);
  if (params.cursorShared) search.set("cursorShared", params.cursorShared);
  const qs = search.toString();
  const res = await fetch(qs ? `/api/documents?${qs}` : "/api/documents", { signal });
  const data = (await res.json()) as ListResponse & { error?: string };
  if (!res.ok) throw new Error(data.error || "Could not load documents");
  return data;
}

export function DashboardList({
  userName,
  userEmail,
  initialQ,
  initialOwned,
  initialShared,
  initialNextCursorOwned,
  initialNextCursorShared,
}: Props) {
  const [query, setQuery] = useState(initialQ);
  const [owned, setOwned] = useState(initialOwned);
  const [shared, setShared] = useState(initialShared);
  const [nextCursorOwned, setNextCursorOwned] = useState(initialNextCursorOwned);
  const [nextCursorShared, setNextCursorShared] = useState(initialNextCursorShared);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState<"owned" | "shared" | null>(null);

  const skipFirstSearch = useRef(true);
  const abortRef = useRef<AbortController | null>(null);

  const runSearch = useCallback(async (nextQuery: string) => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setLoading(true);
    setLoadingMore(null);
    try {
      const data = await fetchDocuments({ q: nextQuery }, controller.signal);
      setOwned(data.owned);
      setShared(data.shared);
      setNextCursorOwned(data.nextCursorOwned);
      setNextCursorShared(data.nextCursorShared);
      syncQueryString(nextQuery);
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
    } finally {
      if (abortRef.current === controller) {
        setLoading(false);
      }
    }
  }, []);

  // Prefer API list over SSR: on Vercel, page SSR and /api/documents use separate
  // /tmp SQLite copies, so SSR often misses docs created in this session.
  useEffect(() => {
    void runSearch(initialQ);
  }, [initialQ, runSearch]);

  useEffect(() => {
    if (skipFirstSearch.current) {
      skipFirstSearch.current = false;
      return;
    }
    const handle = window.setTimeout(() => {
      void runSearch(query);
    }, SEARCH_DEBOUNCE_MS);
    return () => window.clearTimeout(handle);
  }, [query, runSearch]);

  useEffect(() => {
    return () => abortRef.current?.abort();
  }, []);

  async function loadMore(scope: "owned" | "shared") {
    const cursor = scope === "owned" ? nextCursorOwned : nextCursorShared;
    if (!cursor || loading) return;
    setLoading(true);
    setLoadingMore(scope);
    try {
      const data = await fetchDocuments({
        q: query,
        cursorOwned: scope === "owned" ? cursor : null,
        cursorShared: scope === "shared" ? cursor : null,
      });
      if (scope === "owned") {
        setOwned((current) => mergeById(current, data.owned));
        setNextCursorOwned(data.nextCursorOwned);
      } else {
        setShared((current) => mergeById(current, data.shared));
        setNextCursorShared(data.nextCursorShared);
      }
    } catch {
      // Keep the already-rendered page; the toolbar stays available to retry.
    } finally {
      setLoading(false);
      setLoadingMore(null);
    }
  }

  return (
    <div className="[&_.band>div]:!pt-[5.75rem] sm:[&_.band>div]:!pt-[6.75rem]">
      <div className="fixed inset-x-0 top-14 z-20">
        <DashboardToolbar
          query={query}
          onQueryChange={setQuery}
          loading={loading}
          loadingMore={loadingMore}
          hasMoreOwned={Boolean(nextCursorOwned)}
          hasMoreShared={Boolean(nextCursorShared)}
          onLoadMoreOwned={() => void loadMore("owned")}
          onLoadMoreShared={() => void loadMore("shared")}
        />
      </div>
      <DashboardClient userName={userName} userEmail={userEmail} owned={owned} shared={shared} />
    </div>
  );
}
