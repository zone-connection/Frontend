/** Mesmo destino do rewrite da Vercel. O browser continua em /api no domínio do site. */
export const DEFAULT_API_ORIGIN =
  "https://api-zoneconnection-backendzoneconnection-0163c0-179-198-111-97.sslip.io";

const HOP_BY_HOP = new Set([
  "host",
  "connection",
  "keep-alive",
  "proxy-authenticate",
  "proxy-authorization",
  "te",
  "trailer",
  "transfer-encoding",
  "upgrade",
  "content-length",
]);

export function apiOriginFromEnv(env: unknown): string {
  const fromBinding =
    env &&
    typeof env === "object" &&
    "API_PROXY_TARGET" in env &&
    typeof (env as { API_PROXY_TARGET?: unknown }).API_PROXY_TARGET === "string"
      ? (env as { API_PROXY_TARGET: string }).API_PROXY_TARGET.trim()
      : "";
  const raw = fromBinding || DEFAULT_API_ORIGIN;
  return raw.replace(/\/api\/?$/, "").replace(/\/+$/, "");
}

/** Cookie sem Domain fica no host do site, não no host interno do backend. */
export function rewriteProxySetCookie(cookie: string): string {
  return cookie.replace(/;\s*Domain=[^;]*/gi, "");
}

export function isApiPath(pathname: string): boolean {
  return pathname === "/api" || pathname.startsWith("/api/");
}

export async function proxyApiRequest(
  request: Request,
  env: unknown,
): Promise<Response> {
  const incoming = new URL(request.url);
  const target = new URL(
    `${incoming.pathname}${incoming.search}`,
    apiOriginFromEnv(env),
  );
  const headers = new Headers();
  for (const [key, value] of request.headers) {
    if (HOP_BY_HOP.has(key.toLowerCase())) continue;
    headers.set(key, value);
  }
  headers.set("x-forwarded-host", incoming.host);
  headers.set("x-forwarded-proto", incoming.protocol.replace(":", ""));

  const response = await fetch(target, {
    method: request.method,
    headers,
    body:
      request.method === "GET" || request.method === "HEAD"
        ? undefined
        : request.body,
    redirect: "manual",
  });

  const nextHeaders = new Headers(response.headers);
  const cookies =
    typeof response.headers.getSetCookie === "function"
      ? response.headers.getSetCookie()
      : [];
  if (cookies.length > 0) {
    nextHeaders.delete("set-cookie");
    for (const cookie of cookies) {
      nextHeaders.append("set-cookie", rewriteProxySetCookie(cookie));
    }
  }

  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers: nextHeaders,
  });
}
