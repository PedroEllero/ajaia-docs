import { describe, expect, it } from "vitest";
import { canEdit, canRead, canShare } from "./permissions";

describe("document access helpers", () => {
  it("allows owners full read/edit/share", () => {
    expect(canRead("owner")).toBe(true);
    expect(canEdit("owner")).toBe(true);
    expect(canShare("owner")).toBe(true);
  });

  it("allows editors to read and edit but not share", () => {
    expect(canRead("editor")).toBe(true);
    expect(canEdit("editor")).toBe(true);
    expect(canShare("editor")).toBe(false);
  });

  it("allows viewers read-only access", () => {
    expect(canRead("viewer")).toBe(true);
    expect(canEdit("viewer")).toBe(false);
    expect(canShare("viewer")).toBe(false);
  });

  it("denies access when level is none", () => {
    expect(canRead("none")).toBe(false);
    expect(canEdit("none")).toBe(false);
    expect(canShare("none")).toBe(false);
  });
});