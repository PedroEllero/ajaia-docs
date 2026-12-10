import { describe, expect, it } from "vitest";
import { isAllowedMutatingOrigin } from "./request-origin";

function post(url: string, headers?: Record<string, string>) {
  return new Request(url, { method: "POST", headers });
}

describe("isAllowedMutatingOrigin", () => {
  it("allows matching Origin", () => {
    expect(
      isAllowedMutatingOrigin(
        post("http://localhost:3000/api/auth/login", { origin: "http://localhost:3000" }),
      ),
    ).toBe(true);
  });

  it("allows localhost vs 127.0.0.1 on local requests", () => {
    expect(
      isAllowedMutatingOrigin(
        post("http://localhost:3000/api/documents", { origin: "http://127.0.0.1:3000" }),
      ),
    ).toBe(true);
  });

  it("falls back to Referer when Origin is missing", () => {
    expect(
      isAllowedMutatingOrigin(
        post("https://docs.example/api/documents", { referer: "https://docs.example/dashboard" }),
      ),
    ).toBe(true);
  });

  it("allows missing Origin/Referer only on localhost", () => {
    expect(isAllowedMutatingOrigin(post("http://localhost:3000/api/auth/login"))).toBe(true);
    expect(isAllowedMutatingOrigin(post("https://docs.example/api/auth/login"))).toBe(false);
  });

  it("rejects a cross-site Origin", () => {
    expect(
      isAllowedMutatingOrigin(
        post("https://docs.example/api/auth/login", { origin: "https://evil.example" }),
      ),
    ).toBe(false);
  });

  it("does not treat localhost Origin as allowed against a deployed host", () => {
    expect(
      isAllowedMutatingOrigin(
        post("https://docs.example/api/auth/login", { origin: "http://localhost:3000" }),
      ),
    ).toBe(false);
  });
});
