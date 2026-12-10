"use client";

import type { SVGProps } from "react";

function SearchIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      className="size-4"
      {...props}
    >
      <circle cx="11" cy="11" r="6.25" />
      <path d="M20 20 16.15 16.15" />
    </svg>
  );
}

type Props = {
  query: string;
  onQueryChange: (value: string) => void;
  loading: boolean;
  loadingMore: "owned" | "shared" | null;
  hasMoreOwned: boolean;
  hasMoreShared: boolean;
  onLoadMoreOwned: () => void;
  onLoadMoreShared: () => void;
};

export function DashboardToolbar({
  query,
  onQueryChange,
  loading,
  loadingMore,
  hasMoreOwned,
  hasMoreShared,
  onLoadMoreOwned,
  onLoadMoreShared,
}: Props) {
  const showLoadMore = hasMoreOwned || hasMoreShared;

  return (
    <div className="border-b border-line/80 bg-canvas/85 backdrop-blur-md">
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-2 px-4 py-2.5 sm:flex-row sm:items-center sm:gap-3 sm:px-6">
        <label className="relative min-w-0 flex-1">
          <span className="sr-only">Search documents</span>
          <SearchIcon className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-faint" />
          <input
            type="search"
            value={query}
            onChange={(event) => onQueryChange(event.target.value)}
            placeholder="Search by title or owner"
            autoComplete="off"
            enterKeyHint="search"
            className="h-10 w-full rounded-lg border border-line-strong bg-sheet pr-3 pl-9 text-[15px] text-ink outline-none transition-[border-color,box-shadow] duration-150 placeholder:text-faint focus:border-accent focus:ring-[3px] focus:ring-accent/15"
          />
        </label>

        {showLoadMore && (
          <div className="flex flex-wrap gap-2">
            {hasMoreOwned && (
              <button
                type="button"
                disabled={loading}
                onClick={onLoadMoreOwned}
                className="inline-flex h-10 items-center rounded-lg border border-line-strong bg-sheet px-3 text-sm font-semibold text-ink transition-colors duration-150 hover:border-ink/25 disabled:opacity-60"
              >
                {loadingMore === "owned" ? "Loading…" : "Load more owned"}
              </button>
            )}
            {hasMoreShared && (
              <button
                type="button"
                disabled={loading}
                onClick={onLoadMoreShared}
                className="inline-flex h-10 items-center rounded-lg border border-line-strong bg-sheet px-3 text-sm font-semibold text-ink transition-colors duration-150 hover:border-ink/25 disabled:opacity-60"
              >
                {loadingMore === "shared" ? "Loading…" : "Load more shared"}
              </button>
            )}
          </div>
        )}
      </div>
      <p className="sr-only" aria-live="polite">
        {loading ? "Searching documents" : "Document list updated"}
      </p>
    </div>
  );
}
