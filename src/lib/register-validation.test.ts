import { describe, expect, it } from "vitest";
import { registerSchema, validatePassword, NAME_MAX } from "./register-validation";

describe("validatePassword", () => {
  it("rejects short, letter-only, digit-only and over-72-byte passwords", () => {
    expect(validatePassword("a1b2")).not.toBeNull();
    expect(validatePassword("abcdefgh")).not.toBeNull();
    expect(validatePassword("12345678")).not.toBeNull();
    expect(validatePassword("a1".repeat(40))).not.toBeNull();
  });
  it("accepts a reasonable password", () => {
    expect(validatePassword("correct-horse-9")).toBeNull();
  });
});

describe("registerSchema", () => {
  const valid = { name: "  Eve  ", email: "  Eve@Example.COM ", password: "passw0rd!" };

  it("trims and lowercases", () => {
    const r = registerSchema.safeParse(valid);
    expect(r.success).toBe(true);
    if (r.success) {
      expect(r.data.name).toBe("Eve");
      expect(r.data.email).toBe("eve@example.com");
    }
  });
  it("rejects bad email, empty/long/markup names", () => {
    expect(registerSchema.safeParse({ ...valid, email: "nope" }).success).toBe(false);
    expect(registerSchema.safeParse({ ...valid, name: "   " }).success).toBe(false);
    expect(registerSchema.safeParse({ ...valid, name: "x".repeat(NAME_MAX + 1) }).success).toBe(false);
    expect(registerSchema.safeParse({ ...valid, name: "<b>x</b>" }).success).toBe(false);
  });
  it("rejects weak passwords", () => {
    expect(registerSchema.safeParse({ ...valid, password: "short1" }).success).toBe(false);
  });
});
