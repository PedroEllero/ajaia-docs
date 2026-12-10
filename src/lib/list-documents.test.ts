import { describe, expect, it } from "vitest";
import {
  DEFAULT_LIST_LIMIT,
  MAX_LIST_CURSOR_LENGTH,
  MAX_LIST_LIMIT,
  MAX_LIST_QUERY_LENGTH,
  decodeListCursor,
  encodeListCursor,
  escapeLikeMetacharacters,
  parseDocumentListParams,
  parseListCursorParam,
  parseListLimit,
  parseListQuery,
} from "./list-documents";

describe("parseListLimit", () => {
  it("defaults to 20 when missing or invalid", () => {
    expect(parseListLimit(null)).toBe(DEFAULT_LIST_LIMIT);
    expect(parseListLimit(undefined)).toBe(DEFAULT_LIST_LIMIT);
    expect(parseListLimit("")).toBe(DEFAULT_LIST_LIMIT);
    expect(parseListLimit("abc")).toBe(DEFAULT_LIST_LIMIT);
    expect(parseListLimit("0")).toBe(DEFAULT_LIST_LIMIT);
    expect(parseListLimit("-4")).toBe(DEFAULT_LIST_LIMIT);
  });

  it("clamps to a hard max of 50", () => {
    expect(parseListLimit("1")).toBe(1);
    expect(parseListLimit("20")).toBe(20);
    expect(parseListLimit("50")).toBe(MAX_LIST_LIMIT);
    expect(parseListLimit("51")).toBe(MAX_LIST_LIMIT);
    expect(parseListLimit("10000")).toBe(MAX_LIST_LIMIT);
  });
});

describe("parseListQuery", () => {
  it("trims and caps length", () => {
    expect(parseListQuery(null)).toBe("");
    expect(parseListQuery("  roadmap  ")).toBe("roadmap");
    expect(parseListQuery("x".repeat(MAX_LIST_QUERY_LENGTH + 40))).toHaveLength(
      MAX_LIST_QUERY_LENGTH,
    );
  });
});

describe("list cursors", () => {
  it("round-trips updatedAt + id", () => {
    const updatedAt = new Date("2026-12-10T12:34:56.789Z");
    const encoded = encodeListCursor(updatedAt, "doc_abc");
    expect(encoded).toBe("2026-12-10T12:34:56.789Z::doc_abc");
    expect(decodeListCursor(encoded)).toEqual({ updatedAt, id: "doc_abc" });
  });

  it("rejects malformed cursors", () => {
    expect(decodeListCursor(null)).toBeNull();
    expect(decodeListCursor("")).toBeNull();
    expect(decodeListCursor("not-a-cursor")).toBeNull();
    expect(decodeListCursor("::id-only")).toBeNull();
    expect(decodeListCursor("2026-12-10T12:34:56.789Z::")).toBeNull();
    expect(decodeListCursor("not-iso::doc_abc")).toBeNull();
  });

  it("rejects cursors longer than 128 chars", () => {
    const tooLong = `${"2026-12-10T12:34:56.789Z::"}${"x".repeat(MAX_LIST_CURSOR_LENGTH)}`;
    expect(tooLong.length).toBeGreaterThan(MAX_LIST_CURSOR_LENGTH);
    expect(decodeListCursor(tooLong)).toBeNull();
    expect(parseListCursorParam(tooLong)).toBeNull();
    expect(parseListCursorParam(null)).toBeNull();
    expect(parseListCursorParam("")).toBeNull();
    expect(parseListCursorParam("2026-12-10T12:34:56.789Z::doc_abc")).toBe(
      "2026-12-10T12:34:56.789Z::doc_abc",
    );
  });
});

describe("escapeLikeMetacharacters", () => {
  it("escapes backslash, percent, and underscore for SQL LIKE", () => {
    expect(escapeLikeMetacharacters("roadmap")).toBe("roadmap");
    expect(escapeLikeMetacharacters("100%")).toBe("100\\%");
    expect(escapeLikeMetacharacters("a_b")).toBe("a\\_b");
    expect(escapeLikeMetacharacters("a\\b")).toBe("a\\\\b");
    expect(escapeLikeMetacharacters("100%_off\\x")).toBe("100\\%\\_off\\\\x");
  });
});

describe("parseDocumentListParams", () => {
  it("reads q, cursors, and limit from the query string", () => {
    const params = parseDocumentListParams(
      new URLSearchParams(
        "q=specs&cursorOwned=2026-12-10T12:34:56.789Z::a&cursorShared=2026-12-09T00:00:00.000Z::b&limit=40",
      ),
    );
    expect(params).toEqual({
      q: "specs",
      cursorOwned: "2026-12-10T12:34:56.789Z::a",
      cursorShared: "2026-12-09T00:00:00.000Z::b",
      limit: 40,
    });
  });

  it("applies defaults when params are omitted", () => {
    expect(parseDocumentListParams(new URLSearchParams())).toEqual({
      q: "",
      cursorOwned: null,
      cursorShared: null,
      limit: DEFAULT_LIST_LIMIT,
    });
  });

  it("treats over-length cursors as null", () => {
    const huge = "x".repeat(MAX_LIST_CURSOR_LENGTH + 1);
    const params = parseDocumentListParams(
      new URLSearchParams({ cursorOwned: huge, cursorShared: huge, q: "ok" }),
    );
    expect(params.cursorOwned).toBeNull();
    expect(params.cursorShared).toBeNull();
    expect(params.q).toBe("ok");
  });
});
