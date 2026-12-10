// Pure helpers only: imported by the ShareDialog client bundle, so no Prisma here.

export const SUGGEST_MIN_LOCAL_CHARS = 4;
export const SUGGEST_MAX_RESULTS = 8;
export const SUGGEST_MAX_QUERY_LENGTH = 254;

export type UserSuggestion = { id: string; email: string; name: string };

/** `local` is the text before `@`; `domain` is null until the user types `@`. */
export type SuggestQuery = { local: string; domain: string | null };

const LOCAL_PART_RE = /^[a-z0-9._+-]+$/;
const DOMAIN_PART_RE = /^[a-z0-9.-]*$/;

/**
 * Returns null (no suggestions) unless the part before `@` has at least
 * SUGGEST_MIN_LOCAL_CHARS characters, so short queries never list the directory.
 */
export function parseSuggestQuery(raw: string | null | undefined): SuggestQuery | null {
  if (!raw) return null;
  const q = raw.trim().toLowerCase();
  if (q.length > SUGGEST_MAX_QUERY_LENGTH) return null;
  const at = q.indexOf("@");
  const local = at === -1 ? q : q.slice(0, at);
  const domain = at === -1 ? null : q.slice(at + 1);
  if (local.length < SUGGEST_MIN_LOCAL_CHARS || !LOCAL_PART_RE.test(local)) return null;
  if (domain !== null && !DOMAIN_PART_RE.test(domain)) return null;
  return { local, domain };
}

function emailMatches(email: string, query: SuggestQuery): boolean {
  const lower = email.toLowerCase();
  if (query.domain !== null) return lower.startsWith(`${query.local}@${query.domain}`);
  return lower.split("@")[0]?.startsWith(query.local) ?? false;
}

function nameMatches(name: string, query: SuggestQuery): boolean {
  if (query.domain !== null) return false;
  return name
    .toLowerCase()
    .split(/\s+/)
    .some((word) => word.startsWith(query.local));
}

export function matchesSuggestQuery(
  user: Pick<UserSuggestion, "email" | "name">,
  query: SuggestQuery,
): boolean {
  return emailMatches(user.email, query) || nameMatches(user.name, query);
}

/**
 * Keeps only prefix matches, then orders: collaborators first, email-prefix
 * matches before name-only matches, then email A→Z.
 */
export function rankSuggestions(
  users: UserSuggestion[],
  collaboratorIds: ReadonlySet<string>,
  query: SuggestQuery,
  limit = SUGGEST_MAX_RESULTS,
): UserSuggestion[] {
  return users
    .filter((user) => matchesSuggestQuery(user, query))
    .map((user) => ({
      user,
      collaborator: collaboratorIds.has(user.id) ? 0 : 1,
      byEmail: emailMatches(user.email, query) ? 0 : 1,
    }))
    .sort(
      (a, b) =>
        a.collaborator - b.collaborator ||
        a.byEmail - b.byEmail ||
        a.user.email.localeCompare(b.user.email),
    )
    .slice(0, Math.max(0, limit))
    .map(({ user }) => ({ id: user.id, email: user.email, name: user.name }));
}
