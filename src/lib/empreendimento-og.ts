import { apiOriginFromEnv, DEFAULT_API_ORIGIN } from "./api-proxy";

const STAGING_API_ORIGIN =
  "http://api-staging-zoneconnection.179.198.111.97.sslip.io";

type PublicoPreview = {
  nome?: string;
  cidade?: string | null;
  imagens?: string[];
  compartilhador?: { nome?: string | null } | null;
};

export function empreendimentoPublicApiPath(pathname: string): string | null {
  const parts = pathname.split("/").filter(Boolean);
  if (parts[0] !== "publico" || parts[1] !== "empreendimento") return null;
  if (parts.length === 3) {
    return `/api/publico/empreendimentos/${encodeURIComponent(parts[2]!)}`;
  }
  if (parts.length === 4) {
    return `/api/publico/empreendimentos/${encodeURIComponent(parts[2]!)}/${encodeURIComponent(parts[3]!)}`;
  }
  if (parts.length === 5) {
    return `/api/publico/empreendimentos/${encodeURIComponent(parts[2]!)}/${encodeURIComponent(parts[3]!)}/${encodeURIComponent(parts[4]!)}`;
  }
  return null;
}

export function ogApiOrigin(env: unknown): string {
  const fromBinding =
    env &&
    typeof env === "object" &&
    "API_PROXY_TARGET" in env &&
    typeof (env as { API_PROXY_TARGET?: unknown }).API_PROXY_TARGET === "string"
      ? (env as { API_PROXY_TARGET: string }).API_PROXY_TARGET.trim()
      : "";
  if (fromBinding) return apiOriginFromEnv(env);
  const fromProcess = process.env.API_PROXY_TARGET?.trim();
  if (fromProcess) return fromProcess.replace(/\/api\/?$/, "").replace(/\/+$/, "");
  if (process.env.NODE_ENV !== "production") return STAGING_API_ORIGIN;
  return DEFAULT_API_ORIGIN;
}

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function upsertMeta(
  html: string,
  attr: "name" | "property",
  key: string,
  content: string,
) {
  const tag = `<meta ${attr}="${key}" content="${escapeHtml(content)}"/>`;
  const pattern = new RegExp(
    `<meta\\s+[^>]*${attr}=["']${key}["'][^>]*>`,
    "i",
  );
  if (pattern.test(html)) return html.replace(pattern, tag);
  return html.replace(/<\/head>/i, `${tag}</head>`);
}

export function applyEmpreendimentoOg(
  html: string,
  preview: PublicoPreview,
  pageUrl: string,
) {
  const nome = preview.nome?.trim() || "Empreendimento";
  const corretor = preview.compartilhador?.nome?.trim();
  const title = corretor ? `${nome} | ${corretor}` : nome;
  const description = preview.cidade?.trim()
    ? `${nome} em ${preview.cidade.trim()}`
    : nome;
  const image = preview.imagens?.find((url) => /^https?:\/\//i.test(url)) ?? "";
  let next = html.replace(/<title>[^<]*<\/title>/i, `<title>${escapeHtml(title)}</title>`);
  next = upsertMeta(next, "name", "description", description);
  next = upsertMeta(next, "property", "og:title", title);
  next = upsertMeta(next, "property", "og:description", description);
  next = upsertMeta(next, "property", "og:url", pageUrl);
  next = upsertMeta(next, "name", "twitter:title", title);
  next = upsertMeta(next, "name", "twitter:description", description);
  if (image) {
    next = upsertMeta(next, "property", "og:image", image);
    next = upsertMeta(next, "property", "og:image:secure_url", image);
    next = upsertMeta(next, "name", "twitter:image", image);
    next = next.replace(
      /<meta\s+[^>]*property=["']og:image:(?:type|width|height)["'][^>]*>/gi,
      "",
    );
  }
  return next;
}

export async function withEmpreendimentoOg(
  request: Request,
  response: Response,
  env: unknown,
): Promise<Response> {
  if (request.method !== "GET" && request.method !== "HEAD") return response;
  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.includes("text/html")) return response;
  const url = new URL(request.url);
  const apiPath = empreendimentoPublicApiPath(url.pathname);
  if (!apiPath) return response;

  try {
    const apiResponse = await fetch(`${ogApiOrigin(env)}${apiPath}`, {
      headers: { accept: "application/json" },
    });
    if (!apiResponse.ok) return response;
    const preview = (await apiResponse.json()) as PublicoPreview;
    const html = await response.text();
    const nextHtml = applyEmpreendimentoOg(html, preview, url.href);
    const headers = new Headers(response.headers);
    headers.delete("content-length");
    return new Response(nextHtml, {
      status: response.status,
      statusText: response.statusText,
      headers,
    });
  } catch {
    return response;
  }
}
