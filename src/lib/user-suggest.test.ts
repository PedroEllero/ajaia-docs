import { describe, expect, it } from "vitest";
import {
  SUGGEST_MAX_QUERY_LENGTH,
  SUGGEST_MAX_RESULTS,
  matchesSuggestQuery,
  parseSuggestQuery,
  rankSuggestions,
  type UserSuggestion,
} from "./user-suggest";

describe("parseSuggestQuery", () => {
  it("requires at least 4 characters before @", () => {
    expect(parseSuggestQuery(null)).toBeNull();
    expect(parseSuggestQuery("")).toBeNull();
    expect(parseSuggestQuery("ali")).toBeNull();
    expect(parseSuggestQuery("ali@")).toBeNull();
    expect(parseSuggestQuery("ali@ajaia.dev")).toBeNull();
    expect(parseSuggestQuery("   ali   ")).toBeNull();
    expect(parseSuggestQuery("alic")).toEqual({ local: "alic", domain: null });
  });

  it("parses the local part and the domain fragment after @", () => {
    expect(parseSuggestQuery("alice@")).toEqual({ local: "alice", domain: "" });
    expect(parseSuggestQuery("Alice@Aja")).toEqual({ local: "alice", domain: "aja" });
    expect(parseSuggestQuery("  cara  ")).toEqual({ local: "cara", domain: null });
  });

  it("rejects wildcard / odd characters and oversize input", () => {
    expect(parseSuggestQuery("al%ce")).toBeNull();
    expect(parseSuggestQuery("al ce")).toBeNull();
    expect(parseSuggestQuery("alice@a%")).toBeNull();
    expect(parseSuggestQuery("a".repeat(SUGGEST_MAX_QUERY_LENGTH + 1))).toBeNull();
  });
});

describe("matchesSuggestQuery", () => {
  const cara = { email: "cara@ajaia.dev", name: "Cara Viewer" };

  it("matches the email local-part prefix or a name-word prefix", () => {
    expect(matchesSuggestQuery(cara, parseSuggestQuery("cara")!)).toBe(true);
    expect(matchesSuggestQuery(cara, parseSuggestQuery("view")!)).toBe(true);
    expect(matchesSuggestQuery(cara, parseSuggestQuery("aria")!)).toBe(false);
  });

  it("never matches on the domain alone", () => {
    expect(matchesSuggestQuery(cara, parseSuggestQuery("ajaia")!)).toBe(false);
  });

  it("once @ is typed, requires the email to start with the full input", () => {
    expect(matchesSuggestQuery(cara, parseSuggestQuery("cara@aja")!)).toBe(true);
    expect(matchesSuggestQuery(cara, parseSuggestQuery("cara@example")!)).toBe(false);
    expect(matchesSuggestQuery(cara, parseSuggestQuery("view@")!)).toBe(false);
  });
});

describe("rankSuggestions", () => {
  const users: UserSuggestion[] = [
    { id: "u1", email: "sam.lee@ajaia.dev", name: "Sam Lee" },
    { id: "u2", email: "samuel@ajaia.dev", name: "Samuel Ortiz" },
    { id: "u3", email: "ops@ajaia.dev", name: "Samantha Ops" },
    { id: "u4", email: "samir@ajaia.dev", name: "Samir Khan" },
    { id: "u5", email: "bob@ajaia.dev", name: "Bob Collaborator" },
  ];

  it("returns only prefix matches, collaborators first, then email matches A→Z", () => {
    const ranked = rankSuggestions(users, new Set(["u4", "u5"]), parseSuggestQuery("sama")!);
    expect(ranked.map((u) => u.id)).toEqual(["u3"]);

    const sam = rankSuggestions(users, new Set(["u4", "u5"]), { local: "sam", domain: null });
    expect(sam.map((u) => u.id)).toEqual(["u4", "u1", "u2", "u3"]);
  });

  it("caps results and only exposes id, email, name", () => {
    const many = Array.from({ length: 20 }, (_, i) => ({
      id: `u${i}`,
      email: `user${String(i).padStart(2, "0")}@ajaia.dev`,
      name: `User ${i}`,
      passwordHash: "secret",
    }));
    const ranked = rankSuggestions(many, new Set(), parseSuggestQuery("user")!);
    expect(ranked).toHaveLength(SUGGEST_MAX_RESULTS);
    expect(Object.keys(ranked[0]!).sort()).toEqual(["email", "id", "name"]);
  });
});
