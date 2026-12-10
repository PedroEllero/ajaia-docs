import { NextResponse } from "next/server";

function isLocalHostName(hostname: string): boolean {
  const host = hostname.toLowerCase();
  return host === "localhost" || host === "127.0.0.1" || host === "[::1]" || host === "::1";
}

function parseUrl(value: string): URL | null {
  try {
    return new URL(value);
  } catch {
    return null;
  }
}

function appOrigins(request: Request, requestUrl: URL): string[] {
  const origins = [requestUrl.origin];
  const host = request.headers.get("x-forwarded-host") || request.headers.get("host");
  const proto = (request.headers.get("x-forwarded-proto") || requestUrl.protocol.replace(":", "")).replace(
    /:$/,
    "",
  );
  if (host) origins.push(`${proto}://${host}`);
  return origins;
}

/**
 * CSRF-oriented origin check for cookie-authenticated mutations.
 * Allows the request's own origin, plus localhost ↔ 127.0.0.1 when both sides are local.
 * Missing Origin/Referer is allowed only on localhost (curl / Vitest); production requires a header.
 */
export function isAllowedMutatingOrigin(request: Request): boolean {
  const requestUrl = parseUrl(request.url);
  if (!requestUrl) return false;

  const originHeader = request.headers.get("origin");
  const referer = request.headers.get("referer");

  let source: URL | null = null;
  if (originHeader) {
    source = parseUrl(originHeader);
    if (!source) return false;
  } else if (referer) {
    source = parseUrl(referer);
    if (!source) return false;
  }

  if (!source) {
    return isLocalHostName(requestUrl.hostname);
  }

  if (appOrigins(request, requestUrl).includes(source.origin)) return true;

  const requestIsLocal = isLocalHostName(requestUrl.hostname);
  const host = request.headers.get("x-forwarded-host") || request.headers.get("host") || "";
  const hostName = host.split(":")[0] || "";
  return isLocalHostName(source.hostname) && (requestIsLocal || isLocalHostName(hostName));
}

export function forbiddenOriginResponse(): NextResponse {
  return NextResponse.json({ error: "Request origin is not allowed." }, { status: 403 });
}

export function rejectIfDisallowedOrigin(request: Request): NextResponse | null {
  if (isAllowedMutatingOrigin(request)) return null;
  return forbiddenOriginResponse();
}
