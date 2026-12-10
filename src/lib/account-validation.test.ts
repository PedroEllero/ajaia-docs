import { describe, expect, it } from "vitest";
import { accountUpdateSchema } from "./account-validation";

describe("accountUpdateSchema", () => {
  it("trims and collapses whitespace in names", () => {
    const parsed = accountUpdateSchema.parse({ type: "name", name: "  Ada   Lovelace " });
    expect(parsed).toEqual({ type: "name", name: "Ada Lovelace" });
  });

  it("rejects empty or oversized names", () => {
    expect(accountUpdateSchema.safeParse({ type: "name", name: "   " }).success).toBe(false);
    expect(accountUpdateSchema.safeParse({ type: "name", name: "x".repeat(81) }).success).toBe(false);
  });

  it("lowercases and trims emails and requires the current password", () => {
    const parsed = accountUpdateSchema.parse({
      type: "email",
      email: "  Ada@Example.COM ",
      currentPassword: "password123",
    });
    expect(parsed).toMatchObject({ type: "email", email: "ada@example.com" });
    expect(accountUpdateSchema.safeParse({ type: "email", email: "ada@example.com" }).success).toBe(
      false,
    );
    expect(
      accountUpdateSchema.safeParse({ type: "email", email: "nope", currentPassword: "x" }).success,
    ).toBe(false);
  });

  it("enforces the sign-up password policy (8 chars, 72 bytes, letter + number)", () => {
    const base = { type: "password", currentPassword: "password123" };
    expect(accountUpdateSchema.safeParse({ ...base, newPassword: "short1" }).success).toBe(false);
    expect(accountUpdateSchema.safeParse({ ...base, newPassword: "longenough" }).success).toBe(false);
    expect(accountUpdateSchema.safeParse({ ...base, newPassword: "12345678" }).success).toBe(false);
    expect(accountUpdateSchema.safeParse({ ...base, newPassword: "longenough1" }).success).toBe(true);
    expect(accountUpdateSchema.safeParse({ ...base, newPassword: "a1".repeat(37) }).success).toBe(false);
  });

  it("rejects unknown update types", () => {
    expect(accountUpdateSchema.safeParse({ type: "role", role: "admin" }).success).toBe(false);
  });
});
