import { describe, expect, it } from "vitest";
import { createMemoryRateLimiter, getClientIp } from "./rate-limit";

describe("createMemoryRateLimiter", () => {
  it("allows up to maxAttempts then blocks until the window resets", () => {
    let now = 1_000;
    const limiter = createMemoryRateLimiter({
      windowMs: 1_000,
      maxAttempts: 3,
      now: () => now,
    });

    expect(limiter.check("ip").ok).toBe(true);
    expect(limiter.check("ip").ok).toBe(true);
    expect(limiter.check("ip").ok).toBe(true);

    const blocked = limiter.check("ip");
    expect(blocked.ok).toBe(false);
    if (!blocked.ok) {
      expect(blocked.retryAfterSec).toBe(1);
    }

    now = 2_000;
    expect(limiter.check("ip").ok).toBe(true);
  });

  it("tracks keys independently", () => {
    const limiter = createMemoryRateLimiter({ windowMs: 60_000, maxAttempts: 1 });
    expect(limiter.check("a").ok).toBe(true);
    expect(limiter.check("b").ok).toBe(true);
    expect(limiter.check("a").ok).toBe(false);
    expect(limiter.check("b").ok).toBe(false);
  });

  it("caps tracked keys: expired buckets are swept first, then the oldest live one", () => {
    let now = 0;
    const limiter = createMemoryRateLimiter({ windowMs: 1_000, maxAttempts: 1, maxKeys: 2, now: () => now });
    limiter.check("old");
    now = 500;
    limiter.check("live");
    now = 1_200; // "old" has expired, "live" has not
    expect(limiter.check("new").ok).toBe(true);
    expect(limiter.check("live").ok).toBe(false);

    // Both tracked buckets are live: admitting another key evicts the oldest ("live").
    expect(limiter.check("newer").ok).toBe(true);
    expect(limiter.check("live").ok).toBe(true);
  });
});

describe("getClientIp", () => {
  it("uses the first x-forwarded-for hop", () => {
    const request = new Request("http://localhost/api/auth/login", {
      headers: { "x-forwarded-for": "203.0.113.1, 10.0.0.1" },
    });
    expect(getClientIp(request)).toBe("203.0.113.1");
  });

  it("falls back to unknown", () => {
    const request = new Request("http://localhost/api/auth/login");
    expect(getClientIp(request)).toBe("unknown");
  });
});
