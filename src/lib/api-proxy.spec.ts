import assert from "node:assert/strict";
import test from "node:test";
import {
  apiOriginFromEnv,
  isApiPath,
  rewriteProxySetCookie,
} from "./api-proxy.ts";

test("mantém o destino de produção da Vercel", () => {
  assert.equal(
    apiOriginFromEnv(undefined),
    "https://api-zoneconnection-backendzoneconnection-0163c0-179-198-111-97.sslip.io",
  );
});

test("aceita origem configurada no Worker e tira /api do final", () => {
  assert.equal(
    apiOriginFromEnv({ API_PROXY_TARGET: "https://api.exemplo.com/api/" }),
    "https://api.exemplo.com",
  );
});

test("só encaminha o prefixo /api", () => {
  assert.equal(isApiPath("/api"), true);
  assert.equal(isApiPath("/api/auth/login"), true);
  assert.equal(isApiPath("/login"), false);
  assert.equal(isApiPath("/apicultor"), false);
});

test("tira o domínio do cookie para ele valer no site", () => {
  assert.equal(
    rewriteProxySetCookie(
      "crm_access=abc; Path=/api; Domain=api.sslip.io; Secure; HttpOnly; SameSite=Lax",
    ),
    "crm_access=abc; Path=/api; Secure; HttpOnly; SameSite=Lax",
  );
});
