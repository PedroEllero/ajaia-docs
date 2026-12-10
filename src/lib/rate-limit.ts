export type RateLimitResult = { ok: true } | { ok: false; retryAfterSec: number };

export type MemoryRateLimiter = {
  check: (key: string) => RateLimitResult;
  reset: () => void;
};

/** Default cap on tracked keys, so spoofed/unique keys cannot grow the Map without bound. */
const DEFAULT_MAX_KEYS = 10_000;

/**
 * In-process sliding window counter.
 *
 * Serverless limitation: each Vercel/lambda instance has its own Map.
 * Cold starts empty the buckets, and parallel instances do not share counts.
 * Fine for a single-node demo; use Redis / Upstash / gateway limits in production.
 */
export function createMemoryRateLimiter(options: {
  windowMs: number;
  maxAttempts: number;
  maxKeys?: number;
  now?: () => number;
}): MemoryRateLimiter {
  const buckets = new Map<string, { count: number; resetAt: number }>();
  const now = options.now ?? Date.now;
  const maxKeys = options.maxKeys ?? DEFAULT_MAX_KEYS;

  function makeRoom(t: number) {
    for (const [key, bucket] of buckets) {
      if (t >= bucket.resetAt) buckets.delete(key);
    }
    // Still full of live buckets: evict the oldest (Map iterates in insertion order).
    for (const key of buckets.keys()) {
      if (buckets.size < maxKeys) break;
      buckets.delete(key);
    }
  }

  return {
    check(key: string): RateLimitResult {
      const t = now();
      if (!buckets.has(key) && buckets.size >= maxKeys) makeRoom(t);
      const existing = buckets.get(key);
      if (!existing || t >= existing.resetAt) {
        buckets.set(key, { count: 1, resetAt: t + options.windowMs });
        return { ok: true };
      }
      if (existing.count >= options.maxAttempts) {
        return {
          ok: false,
          retryAfterSec: Math.max(1, Math.ceil((existing.resetAt - t) / 1000)),
        };
      }
      existing.count += 1;
      return { ok: true };
    },
    reset() {
      buckets.clear();
    },
  };
}

/** 10 login attempts / 15 minutes / IP (in-memory). */
export const loginRateLimiter = createMemoryRateLimiter({
  windowMs: 15 * 60 * 1000,
  maxAttempts: 10,
});

/**
 * GET /api/documents — 60 / minute / user id (in-memory).
 *
 * Serverless caveat (same as login): buckets are per-process. Parallel
 * Vercel/lambda instances and cold starts do not share counts.
 */
export const documentListRateLimiter = createMemoryRateLimiter({
  windowMs: 60 * 1000,
  maxAttempts: 60,
});

/**
 * DELETE /api/documents/[id] — 20 / minute / user id (in-memory).
 * Same serverless caveat as loginRateLimiter / documentListRateLimiter.
 */
export const documentDeleteRateLimiter = createMemoryRateLimiter({
  windowMs: 60 * 1000,
  maxAttempts: 20,
});

/**
 * PATCH /api/account (email / password changes, which verify the current password)
 * — 10 / 15 minutes / user id. Limits current-password guessing from a hijacked session.
 * Same serverless caveat as loginRateLimiter.
 */
export const accountSensitiveRateLimiter = createMemoryRateLimiter({
  windowMs: 15 * 60 * 1000,
  maxAttempts: 10,
});

/** PATCH /api/account (display name) and GET — 30 / minute / user id. */
export const accountProfileRateLimiter = createMemoryRateLimiter({
  windowMs: 60 * 1000,
  maxAttempts: 30,
});

/**
 * POST /api/documents/[id]/shares — 30 / 10 minutes / user id.
 * Share-by-email answers "does this address have an account?", so throttle it
 * like the other enumeration-sensitive endpoints. Same serverless caveat.
 */
export const shareCreateRateLimiter = createMemoryRateLimiter({
  windowMs: 10 * 60 * 1000,
  maxAttempts: 30,
});

/**
 * POST /api/documents and POST /api/documents/import (shared budget) — 30 / minute / user id.
 * Each create can carry up to 1 MB, so this caps storage growth per account. Same serverless caveat.
 */
export const documentCreateRateLimiter = createMemoryRateLimiter({
  windowMs: 60 * 1000,
  maxAttempts: 30,
});

/**
 * GET /api/users/suggest — 60 / minute / user id. The client debounces typing;
 * this caps directory scraping via many 4-char prefixes. Same serverless caveat.
 */
export const userSuggestRateLimiter = createMemoryRateLimiter({
  windowMs: 60 * 1000,
  maxAttempts: 60,
});

export function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  return request.headers.get("x-real-ip")?.trim() || "unknown";
}
