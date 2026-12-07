import type { AuthUser } from "@/lib/auth";

/** Tenant interno da plataforma (super_admin). Espelha o backend. */
export const PLATFORM_TENANT_ID = "00000000-0000-4000-8000-000000000000";

function compactConta(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}

/** Admin da operação Zone Connection (plataforma ou tenant com esse nome). */
export function isContaAdmZoneConnection(
  session: Pick<AuthUser, "role" | "tenantId" | "tenant"> | null | undefined,
) {
  if (!session) return false;
  if (session.role === "super_admin") return true;
  if (session.role !== "admin") return false;
  if (
    session.tenantId === PLATFORM_TENANT_ID ||
    session.tenant?.id === PLATFORM_TENANT_ID
  ) {
    return true;
  }
  const name = compactConta(session.tenant?.name ?? "");
  const slug = compactConta(session.tenant?.slug ?? "");
  return name.includes("zoneconnection") || slug.includes("zoneconnection");
}
