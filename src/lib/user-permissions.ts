import type { Role } from "@/lib/auth";

export type UserPermissions = {
  modules: Record<string, boolean>;
  actions: Record<string, boolean>;
};

export const PERMISSION_GROUPS = [
  { id: "operacao", label: "Lançamentos" },
  { id: "captacao", label: "Captação" },
  { id: "usados", label: "Venda de Usados" },
  { id: "fechamento", label: "Fechamento" },
  { id: "catalogo", label: "Catálogo" },
  { id: "gestao", label: "Gestão" },
  { id: "financeiro", label: "Financeiro" },
] as const;

export const PERMISSION_MODULES = [
  { key: "dashboard", label: "Dashboard", routes: ["/dashboard"], group: "operacao" },
  { key: "leads", label: "Leads", routes: ["/leads", "/leads-frios", "/whatsapp"], group: "operacao" },
  { key: "funil", label: "Funil", routes: ["/funil"], group: "operacao" },
  { key: "triagem", label: "Triagem", routes: ["/triagem"], group: "operacao" },
  { key: "agenda", label: "Agenda", routes: ["/agenda"], group: "operacao" },
  {
    key: "clientes",
    label: "Clientes",
    routes: ["/clientes", "/funil-clientes"],
    group: "operacao",
  },
  {
    key: "leadsPerdidos",
    label: "Leads perdidos",
    routes: ["/leads-perdidos"],
    group: "operacao",
  },
  {
    key: "clientesPerdidos",
    label: "Perda de cliente",
    routes: ["/clientes-perdidos"],
    group: "operacao",
  },
  {
    key: "treinamento",
    label: "Treinamento",
    routes: ["/treinamento"],
    group: "operacao",
  },
  {
    key: "captacao",
    label: "Captação de imóveis",
    routes: ["/captacao"],
    group: "captacao",
  },
  {
    key: "imoveisUsados",
    label: "Venda de imóveis usados",
    routes: ["/imoveis-usados"],
    group: "usados",
  },
  {
    key: "documentacao",
    label: "Documentação",
    routes: ["/documentacao", "/processos"],
    group: "fechamento",
  },
  { key: "propostas", label: "Propostas", routes: ["/propostas"], group: "fechamento" },
  { key: "contratos", label: "Contratos", routes: ["/contratos"], group: "fechamento" },
  { key: "vendas", label: "Vendas", routes: ["/vendas"], group: "fechamento" },
  {
    key: "construtoras",
    label: "Construtoras",
    routes: ["/construtoras"],
    group: "catalogo",
  },
  { key: "imoveis", label: "Imóveis", routes: ["/imoveis"], group: "catalogo" },
  { key: "corretores", label: "Ranking", routes: ["/corretores"], group: "gestao" },
  { key: "atrasos", label: "Atrasos", routes: ["/atrasos"], group: "gestao" },
  { key: "presenca", label: "Presença", routes: ["/presenca"], group: "gestao" },
  {
    key: "muralChaves",
    label: "Mural de chaves",
    routes: ["/mural-chaves"],
    group: "gestao",
  },
  { key: "metas", label: "Metas", routes: ["/metas"], group: "gestao" },
  { key: "analise", label: "Análise", routes: ["/resultado"], group: "gestao" },
  {
    key: "taxaConversao",
    label: "Taxa de conversão",
    routes: ["/taxa-conversao"],
    group: "gestao",
  },
  { key: "equipes", label: "Equipes", routes: ["/equipes"], group: "gestao" },
  { key: "usuarios", label: "Usuários", routes: ["/usuarios"], group: "gestao" },
  { key: "permissoes", label: "Permissões", routes: ["/permissoes"], group: "gestao" },
  {
    key: "configuracoes",
    label: "Configurações",
    routes: ["/configuracoes"],
    group: "gestao",
  },
  {
    key: "conexoes",
    label: "Conexões Facebook e OLX",
    routes: ["/conexoes"],
    group: "gestao",
  },
  {
    key: "financeiro",
    label: "Financeiro",
    routes: ["/financeiro"],
    group: "financeiro",
  },
  {
    key: "comissao",
    label: "Comissões",
    routes: ["/financeiro/comissao", "/financeiro/gestao-nf"],
    group: "financeiro",
  },
] as const;

export type PermissionModuleKey = (typeof PERMISSION_MODULES)[number]["key"];

export const PERMISSION_ACTIONS = [
  {
    key: "conexoes.somente",
    label: "Somente visualizar Facebook e OLX",
    module: "conexoes",
  },
  { key: "leads.view", label: "Visualizar leads", module: "leads" },
  { key: "leads.create", label: "Criar leads", module: "leads" },
  { key: "leads.edit", label: "Editar leads", module: "leads" },
  { key: "leads.delete", label: "Excluir leads", module: "leads" },
  { key: "leads.viewLost", label: "Visualizar leads perdidos", module: "leads" },
  {
    key: "leads.viewOthers",
    label: "Visualizar leads de outros corretores",
    module: "leads",
  },
  { key: "leads.changeOwner", label: "Alterar responsável pelo lead", module: "leads" },
  { key: "leads.export", label: "Exportar leads", module: "leads" },
  { key: "vendas.importar", label: "Importar planilha de vendas", module: "vendas" },
  { key: "financeiro.access", label: "Acessar Financeiro", module: "financeiro" },
  {
    key: "financeiro.pagar.view",
    label: "Visualizar contas a pagar",
    module: "financeiro",
  },
  {
    key: "financeiro.pagar.create",
    label: "Criar contas a pagar",
    module: "financeiro",
  },
  {
    key: "financeiro.pagar.edit",
    label: "Editar contas a pagar",
    module: "financeiro",
  },
  {
    key: "financeiro.pagar.delete",
    label: "Excluir contas a pagar",
    module: "financeiro",
  },
  {
    key: "financeiro.receber.view",
    label: "Visualizar contas a receber",
    module: "financeiro",
  },
  {
    key: "financeiro.receber.create",
    label: "Criar contas a receber",
    module: "financeiro",
  },
  {
    key: "financeiro.receber.edit",
    label: "Editar contas a receber",
    module: "financeiro",
  },
  {
    key: "financeiro.receber.delete",
    label: "Excluir contas a receber",
    module: "financeiro",
  },
  { key: "financeiro.fluxo", label: "Visualizar fluxo de caixa", module: "financeiro" },
  { key: "financeiro.comissao", label: "Acessar comissões", module: "financeiro" },
  {
    key: "financeiro.export",
    label: "Exportar informações financeiras",
    module: "financeiro",
  },
  {
    key: "muralChaves.gerenciar",
    label: "Gerenciar chaves (cadastro, retirada manual e devolução)",
    module: "muralChaves",
  },
  {
    key: "muralChaves.identificador",
    label: "Alterar identificador da chave",
    module: "muralChaves",
  },
  {
    key: "arquivos.tags.gerir",
    label: "Criar e editar tags de documentos",
    module: "configuracoes",
  },
  {
    key: "arquivos.zip",
    label: "Baixar todos os documentos (ZIP)",
    module: "configuracoes",
  },
  {
    key: "arquivos.compartilhar",
    label: "Compartilhar documentos por e-mail",
    module: "configuracoes",
  },
] as const;

const ROLE_DEFAULT_ROUTES: Record<Role, readonly string[]> = {
  super_admin: [
    "/perfil",
    "/tenants",
    "/guia",
    "/dashboard",
    "/leads",
    "/leads-frios",
    "/whatsapp",
    "/caca-lead",
    "/funil",
    "/agenda",
    "/metas",
    "/treinamento",
    "/contratos",
    "/vendas",
    "/configuracoes",
    "/financeiro",
    "/presenca",
    "/mural-chaves",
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
    "/financeiro/comissao",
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
    "/clientes",
    "/clientes-perdidos",
    "/mural-chaves",
    "/metas",
    "/triagem",
    "/documentacao",
    "/processos",
    "/contratos",
    "/vendas",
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
    "/propostas",
    "/financeiro/comissao",
    "/construtoras",
    "/configuracoes",
    "/perfil",
  ],
  assistente: ["/perfil", "/caca-lead", "/presenca", "/mural-chaves"],
};

const GERENTE_BRONZE_ROUTES = [
  "/dashboard",
  "/leads",
  "/leads-frios",
  "/caca-lead",
  "/funil",
  "/agenda",
  "/imoveis",
  "/treinamento",
  "/triagem",
  "/construtoras",
  "/documentacao",
  "/processos",
  "/vendas",
  "/presenca",
  "/mural-chaves",
  "/contratos",
  "/financeiro/comissao",
  "/configuracoes",
  "/perfil",
] as const;

function routesForRole(role: Role, plano?: string | null): readonly string[] {
  if (role === "gerente" && plano === "bronze") return GERENTE_BRONZE_ROUTES;
  if (role === "corretor" && plano === "solo") {
    return [...ROLE_DEFAULT_ROUTES.corretor, "/leads-perdidos", "/configuracoes"];
  }
  return ROLE_DEFAULT_ROUTES[role];
}

function roleHasRoute(role: Role, route: string, plano?: string | null): boolean {
  return routesForRole(role, plano).some(
    (allowed) => route === allowed || route.startsWith(`${allowed}/`),
  );
}

export function emptyPermissions(): UserPermissions {
  return { modules: {}, actions: {} };
}

export function sanitizeUserPermissions(raw: unknown): UserPermissions {
  const next = emptyPermissions();
  if (!raw || typeof raw !== "object") return next;
  const obj = raw as { modules?: unknown; actions?: unknown };
  if (obj.modules && typeof obj.modules === "object") {
    const modules = obj.modules as Record<string, unknown>;
    for (const item of PERMISSION_MODULES) {
      if (typeof modules[item.key] === "boolean") {
        next.modules[item.key] = modules[item.key] as boolean;
      }
    }
  }
  if (obj.actions && typeof obj.actions === "object") {
    const actions = obj.actions as Record<string, unknown>;
    for (const item of PERMISSION_ACTIONS) {
      if (typeof actions[item.key] === "boolean") {
        next.actions[item.key] = actions[item.key] as boolean;
      }
    }
  }
  return next;
}

export function defaultsFromRole(
  role: Role,
  plano?: string | null,
): UserPermissions {
  const roleRoutes = routesForRole(role, plano);
  const modules: Record<string, boolean> = {};
  for (const item of PERMISSION_MODULES) {
    if (item.key === "financeiro") {
      modules.financeiro = roleRoutes.some(
        (route) =>
          route === "/financeiro" ||
          (route.startsWith("/financeiro/") && route !== "/financeiro/comissao"),
      );
      continue;
    }
    if (item.key === "comissao") {
      modules.comissao = roleHasRoute(role, "/financeiro/comissao", plano);
      continue;
    }
    modules[item.key] = item.routes.some((route) =>
      roleHasRoute(role, route, plano),
    );
  }

  const gestor = role === "admin" || role === "gerente";
  const finUser =
    role === "admin" ||
    role === "gerente" ||
    role === "super_admin" ||
    role === "financeiro";

  const actions: Record<string, boolean> = {
    "leads.view": Boolean(modules.leads),
    "leads.create": Boolean(modules.leads),
    "leads.edit": Boolean(modules.leads),
    "leads.delete": role === "admin" || role === "super_admin",
    "leads.viewLost": Boolean(modules.leadsPerdidos),
    "leads.viewOthers":
      role === "admin" ||
      role === "super_admin" ||
      role === "gerente" ||
      role === "analista",
    "leads.changeOwner": gestor,
    "leads.export": gestor,
    "financeiro.access": Boolean(modules.financeiro),
    "financeiro.pagar.view": finUser && Boolean(modules.financeiro),
    "financeiro.pagar.create": finUser && Boolean(modules.financeiro),
    "financeiro.pagar.edit": finUser && Boolean(modules.financeiro),
    "financeiro.pagar.delete": finUser && Boolean(modules.financeiro),
    "financeiro.receber.view": finUser && Boolean(modules.financeiro),
    "financeiro.receber.create": finUser && Boolean(modules.financeiro),
    "financeiro.receber.edit": finUser && Boolean(modules.financeiro),
    "financeiro.receber.delete": finUser && Boolean(modules.financeiro),
    "financeiro.fluxo": finUser && Boolean(modules.financeiro),
    "financeiro.comissao": Boolean(modules.comissao),
    "vendas.importar":
      role === "admin" || role === "gerente" || role === "super_admin",
    "financeiro.export": role === "admin",
    "muralChaves.gerenciar":
      role === "admin" || role === "gerente" || role === "super_admin",
    "muralChaves.identificador": role === "admin" || role === "super_admin",
  };

  for (const item of PERMISSION_MODULES) {
    if (modules[item.key] !== true) continue;
    const view = `${item.key}.view`;
    const create = `${item.key}.create`;
    const edit = `${item.key}.edit`;
    const remove = `${item.key}.delete`;
    if (actions[view] === undefined) actions[view] = true;
    if (actions[create] === undefined) actions[create] = true;
    if (actions[edit] === undefined) actions[edit] = true;
    if (actions[remove] === undefined) {
      actions[remove] = role === "admin" || role === "super_admin";
    }
  }

  return { modules, actions };
}

export function mergePermissions(
  base: UserPermissions,
  override?: UserPermissions | null,
): UserPermissions {
  return {
    modules: { ...base.modules, ...(override?.modules ?? {}) },
    actions: { ...base.actions, ...(override?.actions ?? {}) },
  };
}

function grantActionsOfExtraModules(
  role: Role,
  stored: UserPermissions | null | undefined,
  merged: UserPermissions,
  plano?: string | null,
) {
  if (!stored?.modules) return;
  const defaults = defaultsFromRole(role, plano);
  for (const item of PERMISSION_MODULES) {
    if (stored.modules[item.key] !== true) continue;
    if (defaults.modules[item.key] === true) continue;
    merged.modules[item.key] = true;
    for (const action of PERMISSION_ACTIONS) {
      const sameModule = action.module === item.key;
      const comissao =
        item.key === "comissao" && action.key === "financeiro.comissao";
      const financeiro =
        item.key === "financeiro" && action.module === "financeiro";
      if (sameModule || comissao || financeiro) {
        if (action.key === "vendas.importar") continue;
        if (stored.actions?.[action.key] === false) continue;
        merged.actions[action.key] = true;
      }
    }
  }
}

export function effectivePermissions(
  role: Role,
  stored?: UserPermissions | null,
  plano?: string | null,
): UserPermissions {
  const merged = mergePermissions(defaultsFromRole(role, plano), stored);
  if (role === "corretor" && stored?.modules?.presenca !== true) {
    merged.modules.presenca = false;
  }
  grantActionsOfExtraModules(role, stored, merged, plano);
  return merged;
}

/** Planilha de vendas: permissão explícita, ou módulo Vendas ligado sem essa ação desligada. */
export function canImportVendasPlanilha(
  role: Role,
  stored: UserPermissions | null | undefined,
): boolean {
  if (stored?.actions?.["vendas.importar"] === false) return false;
  if (stored?.actions?.["vendas.importar"] === true) return true;
  if (role === "admin" || role === "gerente" || role === "super_admin") return true;
  return stored?.modules?.vendas === true && stored?.actions?.["vendas.create"] !== false;
}

export function canUserAction(
  role: Role,
  stored: UserPermissions | null | undefined,
  action: string,
  plano?: string | null,
): boolean {
  return effectivePermissions(role, stored, plano).actions[action] === true;
}

/** Igual ao backend: false explícito bloqueia; módulo salvo como ligado libera o verbo. */
export function hasModuleVerb(
  role: Role,
  stored: UserPermissions | null | undefined,
  moduleKey: string,
  verb: "view" | "create" | "edit" | "delete",
  plano?: string | null,
): boolean {
  if (moduleKey === "conexoes" && verb !== "view") return false;
  const key = `${moduleKey}.${verb}`;
  if (stored?.actions?.[key] === false) return false;
  const effective = effectivePermissions(role, stored, plano);
  if (effective.actions[key] === true) return true;
  if (moduleKey === "documentacao" && stored?.modules?.documentacao === true) {
    return true;
  }
  if (effective.actions[key] === false) return false;
  if (verb === "view" && effective.modules[moduleKey] === true) return true;
  return stored?.modules?.[moduleKey] === true;
}

export function hasUserModule(
  role: Role,
  stored: UserPermissions | null | undefined,
  moduleKey: string,
  plano?: string | null,
): boolean {
  return effectivePermissions(role, stored, plano).modules[moduleKey] === true;
}

/** Verbo do módulo para a sessão atual. Super admin da plataforma passa. */
export function sessionHasModuleVerb(
  user:
    | {
        role: Role;
        permissions?: UserPermissions | null;
        tenant?: { plano?: string | null } | null;
      }
    | null
    | undefined,
  moduleKey: string,
  verb: "view" | "create" | "edit" | "delete",
): boolean {
  if (!user) return false;
  if (user.role === "super_admin") return true;
  return hasModuleVerb(
    user.role,
    user.permissions,
    moduleKey,
    verb,
    user.tenant?.plano,
  );
}

export function moduleForPath(pathname: string): PermissionModuleKey | null {
  const path = pathname.split("?")[0].replace(/\/$/, "") || "/";
  const ranked = [...PERMISSION_MODULES].sort(
    (a, b) =>
      Math.max(...b.routes.map((r) => r.length)) -
      Math.max(...a.routes.map((r) => r.length)),
  );
  for (const item of ranked) {
    if (item.routes.some((route) => path === route || path.startsWith(`${route}/`))) {
      return item.key;
    }
  }
  return null;
}

export function actionForFinancePath(pathname: string): string | null {
  const path = pathname.split("?")[0].replace(/\/$/, "") || "/";
  if (path.startsWith("/financeiro/contas-a-pagar")) return "financeiro.pagar.view";
  if (path.startsWith("/financeiro/contas-a-receber"))
    return "financeiro.receber.view";
  if (path.startsWith("/financeiro/fluxo-caixa")) return "financeiro.fluxo";
  if (path.startsWith("/financeiro/comissao")) return "financeiro.comissao";
  if (path.startsWith("/financeiro/gestao-nf")) return "financeiro.access";
  if (path.startsWith("/financeiro")) return "financeiro.access";
  return null;
}
