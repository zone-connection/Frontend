import type { AuthUser, Role } from "@/lib/auth";
import {
  ROUTE_MODULE_KEY,
  isFinanceiroPathAllowed,
  isSoloPathAllowed,
  isTenantOperationEnabled,
  isTenantOperationKey,
  modulesFromTenantJson,
  normalizeModulesForPlano,
  type TenantPlano,
} from "@/lib/tenant-modules";
import {
  actionForFinancePath,
  canUserAction,
  defaultsFromRole,
  effectivePermissions,
  hasUserModule,
  moduleForPath,
  type UserPermissions,
} from "@/lib/user-permissions";
import { getGerenteVerLeadsGerais } from "@/lib/clientes-nav-prefs";

/**
 * Rotas por perfil:
 * - admin: operação + financeiro; carteira própria (/clientes) e vendas
 * - gerente: operação da equipe; carteira própria (/clientes) e vendas
 * - corretor: essencial (próprios leads/agenda/clientes) + cadastro de construtoras (sem vendas)
 * - analista: documentação, resultado e catálogos (origens/tags/motivos)
 * - financeiro: somente o módulo Financeiro (visão, parceiros, fluxo, títulos, despesas, comissão)
 * - treinee: mesmo acesso operacional do corretor + cadastro de construtoras/empreendimentos/origens/tags/CCAs; documentação só vinculada
 */
const ROLE_ROUTES: Record<Role, readonly string[]> = {
  super_admin: [
    "/perfil",
    "/tenants",
    "/integracoes",
    "/prospeccao",
    "/crm-comercial",
    "/billing",
    "/financeiro/visao-geral",
    "/financeiro/clientes-fornecedores",
    "/financeiro/contas-a-receber",
    "/financeiro/contas-a-pagar",
    "/financeiro/despesas",
    "/financeiro/fluxo-caixa",
    "/financeiro/movimentacao",
    "/financeiro/comissao",
    "/financeiro/gestao-nf",
    "/financeiro/funcionarios",
  ],
  admin: [
    "/dashboard",
    "/vendas",
    "/leads",
    "/leads-frios",
    "/whatsapp",
    "/caca-lead",
    "/funil",
    "/funil-clientes",
    "/agenda",
    "/imoveis",
    "/treinamento",
    "/guia-sistema",
    "/clientes",
    "/corretores",
    "/atrasos",
    "/presenca",
    "/mural-chaves",
    "/metas",
    "/triagem",
    "/documentacao",
    "/processos",
    "/resultado",
    "/usuarios",
    "/permissoes",
    "/equipes",
    "/construtoras",
    "/leads-perdidos",
    "/taxa-conversao",
    "/propostas",
    "/contratos",
    "/financeiro",
    "/rh",
    "/parcerias",
    "/configuracoes",
    "/perfil",
  ],
  gerente: [
    "/dashboard",
    "/vendas",
    "/leads",
    "/leads-frios",
    "/whatsapp",
    "/caca-lead",
    "/funil",
    "/funil-clientes",
    "/agenda",
    "/imoveis",
    "/treinamento",
    "/guia-sistema",
    "/clientes",
    "/corretores",
    "/atrasos",
    "/presenca",
    "/mural-chaves",
    "/metas",
    "/triagem",
    "/documentacao",
    "/processos",
    "/resultado",
    "/usuarios",
    "/construtoras",
    "/propostas",
    "/contratos",
    "/parcerias",
    "/taxa-conversao",
    "/financeiro/comissao",
    "/financeiro/gestao-nf",
    "/configuracoes",
    "/perfil",
  ],
  corretor: [
    "/dashboard",
    "/leads",
    "/leads-frios",
    "/whatsapp",
    "/caca-lead",
    "/funil",
    "/funil-clientes",
    "/agenda",
    "/imoveis",
    "/treinamento",
    "/guia-sistema",
    "/clientes",
    "/clientes-perdidos",
    "/mural-chaves",
    "/metas",
    "/triagem",
    "/documentacao",
    "/processos",
    "/contratos",
    "/vendas",
    "/parcerias",
    "/construtoras",
    "/propostas",
    "/financeiro/comissao",
    "/perfil",
  ],
  analista: [
    "/whatsapp",
    "/caca-lead",
    "/resultado",
    "/presenca",
    "/mural-chaves",
    "/documentacao",
    "/processos",
    "/propostas",
    "/contratos",
    "/imoveis",
    "/treinamento",
    "/guia-sistema",
    "/construtoras",
    "/usuarios",
    "/configuracoes",
    "/perfil",
  ],
  financeiro: [
    "/whatsapp",
    "/caca-lead",
    "/financeiro/visao-geral",
    "/financeiro/clientes-fornecedores",
    "/financeiro/movimentacao",
    "/financeiro/fluxo-caixa",
    "/financeiro/contas-a-receber",
    "/financeiro/contas-a-pagar",
    "/financeiro/despesas",
    "/financeiro/comissao",
    "/financeiro/gestao-nf",
    "/financeiro/funcionarios",
    "/presenca",
    "/mural-chaves",
    "/perfil",
  ],
  rh: ["/rh", "/perfil"],
  treinee: [
    "/dashboard",
    "/leads",
    "/leads-frios",
    "/whatsapp",
    "/caca-lead",
    "/funil",
    "/funil-clientes",
    "/agenda",
    "/imoveis",
    "/treinamento",
    "/guia-sistema",
    "/clientes",
    "/clientes-perdidos",
    "/presenca",
    "/mural-chaves",
    "/metas",
    "/triagem",
    "/documentacao",
    "/processos",
    "/contratos",
    "/vendas",
    "/parcerias",
    "/propostas",
    "/financeiro/comissao",
    "/construtoras",
    "/configuracoes",
    "/perfil",
  ],
  assistente: ["/perfil", "/caca-lead", "/presenca", "/mural-chaves"],
};

/** No Bronze o gerente acessa só o CRM operacional. */
const GERENTE_BRONZE_ROUTES: readonly string[] = [
  "/dashboard",
  "/leads",
  "/leads-frios",
  "/whatsapp",
  "/caca-lead",
  "/funil",
  "/agenda",
  "/imoveis",
  "/treinamento",
  "/guia-sistema",
  "/triagem",
  "/construtoras",
  "/documentacao",
  "/processos",
  "/vendas",
  "/presenca",
  "/mural-chaves",
  "/contratos",
    "/financeiro/comissao",
    "/financeiro/gestao-nf",
    "/configuracoes",
    "/perfil",
  ];

export function getAllowedRoutes(role: Role): readonly string[] {
  return ROLE_ROUTES[role];
}

export function canAccessRoute(
  role: Role,
  pathname: string,
  modules?: Record<string, boolean> | null,
  plano?: TenantPlano | null,
  userPermissions?: UserPermissions | null,
  options?: { hasOzapConnection?: boolean | null },
): boolean {
  const path = pathname.split("?")[0].replace(/\/$/, "") || "/";
  if (userPermissions?.actions?.["conexoes.somente"] === true) {
    return (
      path === "/conexoes" ||
      path === "/perfil" ||
      path.startsWith("/perfil/") ||
      path === "/novidades"
    );
  }
  if (role === "rh") {
    return path === "/perfil" || path.startsWith("/perfil/") || path === "/rh" || path.startsWith("/rh/") || path === "/novidades";
  }
  if (role === "super_admin") {
    if (path === "/perfil" || path.startsWith("/perfil/")) return true;
    if (path === "/tenants" || path.startsWith("/tenants/")) return true;
    if (path === "/integracoes" || path.startsWith("/integracoes/")) return true;
    if (path === "/prospeccao" || path.startsWith("/prospeccao/")) return true;
    if (path === "/crm-comercial" || path.startsWith("/crm-comercial/")) return true;
    if (path === "/billing" || path.startsWith("/billing/")) return true;
    if (path === "/financeiro" || path.startsWith("/financeiro/")) return true;
    return false;
  }
  if (path === "/whatsapp" && options?.hasOzapConnection !== true) {
    return false;
  }
  if (
    modules?.hideClientesNav === true &&
    role !== "admin" &&
    (path === "/clientes" ||
      path.startsWith("/clientes/") ||
      path === "/funil-clientes" ||
      path.startsWith("/funil-clientes/"))
  ) {
    return false;
  }
  if (path === "/clientes-perdidos" || path.startsWith("/clientes-perdidos/")) {
    return role === "corretor" || role === "treinee";
  }
  if (path === "/tarefas") {
    return canAccessRoute(role, "/agenda", modules, plano, userPermissions);
  }
  if (
    (role === "corretor" || role === "treinee") &&
    (path === "/financeiro/gestao-nf" || path.startsWith("/financeiro/gestao-nf/"))
  ) {
    return false;
  }
  if (path === "/novidades") return true;
  if (path === "/lembretes") return true;
  if (path === "/caca-lead") return true;
  if (path === "/whatsapp") {
    const routes = getAllowedRoutes(role);
    if (routes.includes("/whatsapp")) {
      /* segue as regras de módulo/plano abaixo */
    } else if (
      !canAccessRoute(role, "/leads", modules, plano, userPermissions)
    ) {
      return false;
    }
  }
  if (path === "/leads-frios" || path.startsWith("/leads-frios/")) {
    if (modules?.leadsFrios !== true) return false;
  }
  if (path === "/orulo-oauth-callback") return true;

  if (!isFinanceiroPathAllowed(path, plano ?? null)) return false;
  if (!isSoloPathAllowed(path, plano ?? null)) return false;

  const rawModules = modulesFromTenantJson(modules ?? undefined);
  const resolvedModules = plano
    ? normalizeModulesForPlano(plano, rawModules)
    : rawModules;
  const tenantKey = Object.entries(ROUTE_MODULE_KEY)
    .sort((a, b) => b[0].length - a[0].length)
    .find(([route]) => path === route || path.startsWith(`${route}/`))?.[1];
  if (tenantKey) {
    if (tenantKey === "muralChaves" && resolvedModules.muralChaves !== true) {
      return false;
    }
    if (isTenantOperationKey(tenantKey)) {
      if (!isTenantOperationEnabled(resolvedModules, tenantKey)) return false;
    } else if (resolvedModules[tenantKey] === false) {
      return false;
    }
  }

  const permKey = moduleForPath(path);
    if (permKey && isTenantOperationKey(permKey)) {
      if (!isTenantOperationEnabled(resolvedModules, permKey)) return false;
      if (
        role === "admin" ||
        role === "gerente" ||
        role === "corretor" ||
        role === "treinee"
      ) {
        return true;
      }
    }
  if (permKey) {
    const effective = effectivePermissions(role, userPermissions, plano);
    if (permKey === "comissao") {
      const allowed =
        effective.modules.comissao === true ||
        effective.modules.financeiro === true;
      if (!allowed) return false;
      return effective.actions["financeiro.comissao"] !== false;
    }
    if (effective.modules[permKey] !== true) {
      const soloLost =
        plano === "solo" &&
        permKey === "leadsPerdidos" &&
        (role === "admin" || role === "corretor") &&
        resolvedModules.leadsPerdidos === true;
      const gerenteLost =
        role === "gerente" &&
        permKey === "leadsPerdidos" &&
        modules?.gerenteVerLeadsPerdidos === true &&
        resolvedModules.leadsPerdidos === true;
      if (!soloLost && !gerenteLost) return false;
    }
    if (permKey === "leads" && effective.actions["leads.view"] === false) {
      return false;
    }
    if (
      permKey === "leadsPerdidos" &&
      effective.actions["leads.viewLost"] === false &&
      !(plano === "solo" && (role === "admin" || role === "corretor")) &&
      !(
        role === "gerente" &&
        modules?.gerenteVerLeadsPerdidos === true &&
        resolvedModules.leadsPerdidos === true
      )
    ) {
      return false;
    }
    const financeAction = actionForFinancePath(path);
    if (financeAction && effective.actions[financeAction] === false) {
      return false;
    }
    return true;
  }

  const roleRoutes =
    role === "gerente" && plano === "bronze"
      ? GERENTE_BRONZE_ROUTES
      : ROLE_ROUTES[role];
  return roleRoutes.some(
    (route) => path === route || path.startsWith(`${route}/`),
  );
}

export function canUserAccessRoute(
  user: Pick<AuthUser, "role" | "tenant" | "permissions">,
  pathname: string,
): boolean {
  return canAccessRoute(
    user.role,
    pathname,
    user.tenant?.modules ?? null,
    user.tenant?.plano ?? null,
    user.permissions ?? null,
    { hasOzapConnection: user.tenant?.hasOzapConnection === true },
  );
}

export function defaultRouteForRole(
  role: Role,
  user?: Pick<AuthUser, "tenant" | "permissions"> | null,
): string {
  if (role === "super_admin") return "/tenants";
  if (role === "analista") return "/documentacao";
  if (role === "rh") return "/rh";
  if (role === "financeiro") {
    return user?.tenant?.plano === "solo"
      ? "/financeiro/fluxo-caixa"
      : "/financeiro/visao-geral";
  }
  if (user?.permissions?.actions?.["conexoes.somente"] === true) {
    return "/conexoes";
  }

  const home = user?.tenant?.homePath?.trim();
  if (
    home &&
    canAccessRoute(
      role,
      home,
      user?.tenant?.modules ?? null,
      user?.tenant?.plano ?? null,
      user?.permissions ?? null,
      { hasOzapConnection: user?.tenant?.hasOzapConnection === true },
    )
  ) {
    return home;
  }
  if (
    canAccessRoute(
      role,
      "/dashboard",
      user?.tenant?.modules ?? null,
      user?.tenant?.plano ?? null,
      user?.permissions ?? null,
      { hasOzapConnection: user?.tenant?.hasOzapConnection === true },
    )
  ) {
    return "/dashboard";
  }
  return "/perfil";
}

/** Apenas admin vê indicadores financeiros (receita, comissão, valores em R$). */
export function canViewFinancial(role: Role): boolean {
  return role === "admin" || role === "financeiro";
}

export type FinanceiroAcao = "view" | "create" | "edit" | "delete";

export function canFinanceiroAction(
  user: Pick<
    AuthUser,
    | "role"
    | "financeiroCanView"
    | "financeiroCanCreate"
    | "financeiroCanEdit"
    | "financeiroCanDelete"
    | "permissions"
  > | null | undefined,
  action: FinanceiroAcao,
): boolean {
  if (!user) return false;
  if (
    user.role === "admin" ||
    user.role === "super_admin" ||
    user.role === "gerente"
  ) {
    return true;
  }
  if (user.role === "financeiro") {
    if (action === "view") return user.financeiroCanView !== false;
    if (action === "create") return user.financeiroCanCreate !== false;
    if (action === "edit") return user.financeiroCanEdit !== false;
    return user.financeiroCanDelete !== false;
  }
  if (!user.permissions) return false;
  if (action === "view") {
    return canUserAction(user.role, user.permissions, "financeiro.access");
  }
  if (action === "create") {
    return (
      canUserAction(user.role, user.permissions, "financeiro.pagar.create") ||
      canUserAction(user.role, user.permissions, "financeiro.receber.create")
    );
  }
  if (action === "edit") {
    return (
      canUserAction(user.role, user.permissions, "financeiro.pagar.edit") ||
      canUserAction(user.role, user.permissions, "financeiro.receber.edit")
    );
  }
  return (
    canUserAction(user.role, user.permissions, "financeiro.pagar.delete") ||
    canUserAction(user.role, user.permissions, "financeiro.receber.delete")
  );
}

/** Módulo concedido (ou padrão do cargo). */
export function canViewModule(
  user: Pick<AuthUser, "role" | "permissions" | "tenant"> | null | undefined,
  moduleKey: string,
): boolean {
  if (!user) return false;
  if (user.role === "super_admin") return true;
  return hasUserModule(
    user.role,
    user.permissions,
    moduleKey,
    user.tenant?.plano,
  );
}

/** Ranking, VGV e vendas por construtora: gestão ou módulo concedido. */
export function canViewRankingVendas(
  user:
    | Pick<AuthUser, "role" | "permissions" | "tenant">
    | Role
    | null
    | undefined,
): boolean {
  if (!user) return false;
  if (typeof user === "string") {
    return user === "admin" || user === "gerente";
  }
  return canViewModule(user, "corretores") || canViewModule(user, "vendas");
}

/**
 * Admin vê todos; gerente vê a própria equipe (escopo aplicado na API).
 * Analista tem visão global de processos de análise.
 * Corretor e treinee ficam restritos aos próprios registros.
 */
export function canViewTeamData(role: Role): boolean {
  return (
    role === "admin" ||
    role === "super_admin" ||
    role === "gerente" ||
    role === "analista"
  );
}

/** Mesmo escopo operacional do corretor (própria carteira). */
export function isCorretorLike(role: string | null | undefined): boolean {
  return role === "corretor" || role === "treinee";
}

/** Corretor/treinee só vê comissões depois de ter venda vinculada, salvo permissão extra. */
export function canSeeComissao(user: AuthUser | null | undefined): boolean {
  if (!user) return false;
  if (!isCorretorLike(user.role)) return true;
  const defaults = defaultsFromRole(user.role, user.tenant?.plano);
  const financeiroExtra =
    user.permissions?.modules?.financeiro === true &&
    defaults.modules.financeiro !== true;
  const comissaoExtra =
    user.permissions?.modules?.comissao === true &&
    defaults.modules.comissao !== true;
  if (financeiroExtra || comissaoExtra) return true;
  return user.temVendaVinculada !== false;
}

/** Admin da imobiliária e gerente podem trocar o corretor do lead. */
export function canReassignLead(role: string | null | undefined): boolean {
  return role === "admin" || role === "gerente";
}

/** Quem pode registrar relatos e editar o próprio texto na triagem. */
export function canWriteTriagem(role: string | null | undefined): boolean {
  return (
    role === "corretor" ||
    role === "treinee" ||
    role === "gerente" ||
    role === "admin"
  );
}

/**
 * Quem vê o lead no funil / monitoramento de atraso:
 * - admin: todos do tenant
 * - gerente: carteira própria + corretores da equipe + pool da equipe
 * - corretor/treinee: somente os próprios, nunca retrabalho
 * - retrabalho: só admin e gerente (permanece no funil)
 */
export function canSendWhatsappInbox(
  role: string | null | undefined,
  modules?: Record<string, boolean> | null,
): boolean {
  if (role === "admin" || role === "super_admin" || role === "gerente") {
    return true;
  }
  return modules?.whatsappStaffCanSend === true;
}

export function canSeeRetrabalhoLead(role: string | null | undefined): boolean {
  return role === "admin" || role === "gerente" || role === "super_admin";
}

export function isLeadInAtrasoScope(
  user: Pick<AuthUser, "id" | "name" | "role">,
  lead: {
    corretorId?: string | null;
    equipeId?: string | null;
    corretor?: string | null;
    origemAtrasoLiberacao?: "caca_lead" | "retrabalho" | null;
  },
  team?: { memberIds: Set<string>; equipeIds: Set<string> },
): boolean {
  if (lead.origemAtrasoLiberacao === "retrabalho") {
    if (user.role === "admin" || user.role === "super_admin") return true;
    if (user.role !== "gerente") return false;
    if (!lead.equipeId) return true;
    return Boolean(team?.equipeIds.has(lead.equipeId));
  }
  if (
    user.role === "admin" ||
    user.role === "super_admin" ||
    user.role === "analista"
  ) {
    return true;
  }
  if (isCorretorLike(user.role)) {
    return lead.corretorId === user.id || lead.corretor === user.name;
  }
  if (user.role === "gerente") {
    if (lead.corretorId === user.id) return true;
    if (lead.corretorId && team?.memberIds.has(lead.corretorId)) return true;
    if (
      !lead.corretorId &&
      lead.equipeId &&
      team?.equipeIds.has(lead.equipeId)
    ) {
      return true;
    }
    if (
      !lead.corretorId &&
      !lead.equipeId &&
      getGerenteVerLeadsGerais()
    ) {
      return true;
    }
    return false;
  }
  return false;
}
