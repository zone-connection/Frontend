import { apiFetch } from "@/lib/api";
import { withConjugePreview } from "@/lib/lead-conjuge-preview";
import type {
  AnaliseStatus,
  ContatoTipo,
  Lead,
  LeadAquisicao,
  LeadEmpreendimentoInteresse,
  StageId,
} from "@/lib/crm-types";
import type { LeadProspeccao } from "@/lib/lead-prospeccao";
import type {
  LeadMonitoramento,
  LeadPrazoAdiamento,
  MonitoramentoAtrasos,
  MonitoramentoFiltro,
  PrazoUnidade,
} from "@/lib/lead-monitoramento";

/** Shape retornado pelo backend (Prisma select). */
export interface ApiLead {
  id: string;
  tipo: ContatoTipo;
  nome: string;
  telefone: string;
  email: string;
  origem: string;
  interesse: Lead["interesse"];
  cidade: string;
  bairro: string;
  stage: StageId;
  funilId?: string | null;
  prioridade: Lead["prioridade"];
  renda: number | null;
  tipoRenda: string | null;
  estadoCivil: string | null;
  temConjuge?: boolean;
  conjuge?: Lead["conjuge"];
  cpf?: string | null;
  rg?: string | null;
  endereco?: string | null;
  cep?: string | null;
  orcamentoMax: number | null;
  quartosMin: number | null;
  vagasMin: number | null;
  prospeccao?: LeadProspeccao | null;
  tags: string[];
  corretorId: string | null;
  corretor: {
    id: string;
    name: string;
    email?: string | null;
    phone?: string | null;
    creci?: string | null;
    cpf?: string | null;
    rg?: string | null;
    endereco?: string | null;
    cep?: string | null;
  } | null;
  equipeId?: string | null;
  equipe?: { id: string; name: string } | null;
  construtoraId?: string | null;
  construtora?: { id: string; nome: string } | null;
  empreendimentoId?: string | null;
  empreendimento?: { id: string; nome: string; cidade: string | null } | null;
  interessesEmpreendimento?: LeadEmpreendimentoInteresse[];
  analise?: {
    id?: string;
    status: AnaliseStatus;
    parecer: string | null;
    analistaId?: string | null;
  } | null;
  documentacoes?: Array<{
    id: string;
    status1: string;
    status2: string;
    vgv?: number | null;
    updatedAt: string;
  }>;
  /** Status 1 da documentação mais recente (já achatado pelo backend). */
  documentacaoStatus1?: string | null;
  documentacaoStatus2?: string | null;
  documentacaoVgv?: number | null;
  propostasCount?: number;
  podeRedistribuir?: boolean;
  perdidoAt?: string | null;
  motivoPerda?: string | null;
  perdidoPorId?: string | null;
  perdidoPor?: { id: string; name: string; role?: string } | null;
  origemAtrasoLiberacao?: "caca_lead" | "retrabalho" | null;
  atrasoLiberadoAt?: string | null;
  triagemOrigemHerdada?: "caca_lead" | "retrabalho" | null;
  roletaRedistribuido?: boolean;
  historicoPendente?: boolean;
  origemBaseFria?: boolean;
  baseFria?: boolean;
  baseFriaEm?: string | null;
  createdAt: string;
  updatedAt: string;
  reatribuicoes?: Array<{ actor: { role: string } | null }>;
  agendamentos?: Array<{ id: string }>;
  monitoramento?: LeadMonitoramento | null;
  metaLink?: {
    campaignId?: string | null;
    campaignName?: string | null;
    adId?: string | null;
    adName?: string | null;
    formId?: string | null;
    formName?: string | null;
    costPerLead?: string | number | null;
    costCurrency?: string | null;
  } | null;
  grupoZapLink?: {
    leadOrigin?: string | null;
    originListingId?: string | null;
    clientListingId?: string | null;
    leadType?: string | null;
  } | null;
}

export interface PaginatedLeads {
  data: ApiLead[];
  meta: { total: number; page: number; limit: number; totalPages: number };
}

export type CreateLeadInput = {
  /** lead (padrão) ou cliente da carteira pessoal. */
  tipo?: ContatoTipo;
  nome: string;
  telefone: string;
  email: string;
  origem: string;
  interesse: Lead["interesse"];
  cidade: string;
  bairro: string;
  stage?: StageId;
  prioridade?: Lead["prioridade"];
  renda?: number | null;
  tipoRenda?: string | null;
  estadoCivil?: string | null;
  temConjuge?: boolean;
  conjuge?: Lead["conjuge"];
  cpf?: string | null;
  rg?: string | null;
  endereco?: string | null;
  cep?: string | null;
  orcamentoMax?: number | null;
  quartosMin?: number | null;
  vagasMin?: number | null;
  tags?: string[];
  prospeccao?: LeadProspeccao | null;
  /** UUID do corretor dono. null = pool da equipe. */
  corretorId?: string | null;
  /** UUID da equipe/gerente (pool). */
  equipeId?: string | null;
  /** Data de cadastro retroativa (YYYY-MM-DD ou ISO). */
  createdAt?: string | null;
  empreendimentoIds?: string[];
  imovelIds?: string[];
};

export type UpdateLeadInput = Partial<CreateLeadInput>;

function mapLeadConjuge(value: Lead["conjuge"]): Lead["conjuge"] {
  if (!value || typeof value !== "object") return null;
  const renda =
    typeof value.renda === "number" && Number.isFinite(value.renda)
      ? value.renda
      : null;
  return {
    nome: value.nome ?? null,
    telefone: value.telefone ?? null,
    email: value.email ?? null,
    cpf: value.cpf ?? null,
    rg: value.rg ?? null,
    estadoCivil: value.estadoCivil ?? null,
    tipoRenda: value.tipoRenda ?? null,
    renda,
  };
}

function formatUpdatedAt(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}/${d.getFullYear()}`;
}

/** Converte a resposta da API para o tipo Lead usado pelas telas. */
export function mapApiLead(api: ApiLead): Lead {
  return {
    id: api.id,
    tipo: api.tipo === "cliente" ? "cliente" : "lead",
    nome: api.nome,
    telefone: api.telefone,
    email: api.email,
    origem: origemLeadExibicao(api),
    interesse: api.interesse,
    cidade: api.cidade,
    bairro: api.bairro,
    corretor: api.corretor?.name ?? "—",
    corretorId: api.corretorId,
    equipeId: api.equipeId ?? null,
    equipe: api.equipe?.name ?? null,
    origemAtrasoLiberacao: api.origemAtrasoLiberacao ?? null,
    atrasoLiberadoAt: api.atrasoLiberadoAt ?? null,
    triagemOrigemHerdada: api.triagemOrigemHerdada ?? null,
    roletaRedistribuido: api.roletaRedistribuido ?? false,
    historicoPendente: api.historicoPendente ?? false,
    origemBaseFria: api.origemBaseFria ?? false,
    baseFria: api.baseFria ?? false,
    construtoraId: api.construtoraId ?? null,
    construtora: api.construtora ?? null,
    empreendimentoId: api.empreendimentoId ?? null,
    empreendimento: api.empreendimento ?? null,
    interesses: api.interessesEmpreendimento ?? [],
    stage: api.stage,
    funilId: api.funilId ?? null,
    prioridade: api.prioridade,
    renda: api.renda ?? null,
    tipoRenda: api.tipoRenda ?? null,
    estadoCivil: api.estadoCivil ?? null,
    ...(() => {
      const preview = withConjugePreview({
        id: api.id,
        temConjuge: api.temConjuge === true,
        conjuge: mapLeadConjuge(api.conjuge),
      });
      return {
        temConjuge: preview.temConjuge === true,
        conjuge: preview.conjuge ?? null,
      };
    })(),
    cpf: api.cpf ?? null,
    rg: api.rg ?? null,
    endereco: api.endereco ?? null,
    cep: api.cep ?? null,
    corretorPerfil: api.corretor
      ? {
          id: api.corretor.id,
          name: api.corretor.name,
          email: api.corretor.email ?? null,
          phone: api.corretor.phone ?? null,
          creci: api.corretor.creci ?? null,
          cpf: api.corretor.cpf ?? null,
          rg: api.corretor.rg ?? null,
          endereco: api.corretor.endereco ?? null,
          cep: api.corretor.cep ?? null,
        }
      : null,
    orcamentoMax: api.orcamentoMax ?? null,
    quartosMin: api.quartosMin ?? null,
    vagasMin: api.vagasMin ?? null,
    prospeccao: api.prospeccao ?? null,
    createdAt: api.createdAt,
    cadastroOrigem: (() => {
      const papel = api.reatribuicoes?.[0]?.actor?.role;
      if (papel === "corretor" || papel === "treinee") return "corretor";
      if (papel === "gerente") return "gerente";
      return "imobiliaria";
    })(),
    updatedAt: formatUpdatedAt(api.updatedAt),
    updatedAtIso: api.updatedAt,
    tags: api.tags ?? [],
    analise: api.analise ?? null,
    documentacaoStatus1:
      api.documentacaoStatus1 ?? api.documentacoes?.[0]?.status1 ?? null,
    documentacaoStatus2:
      api.documentacaoStatus2 ?? api.documentacoes?.[0]?.status2 ?? null,
    documentacaoVgv:
      api.documentacaoVgv ?? api.documentacoes?.[0]?.vgv ?? null,
    propostasCount: api.propostasCount ?? 0,
    podeRedistribuir: api.podeRedistribuir,
    agendamentos: api.agendamentos ?? [],
    monitoramento: api.monitoramento ?? null,
    aquisicao: (() => {
      try {
        return mapLeadAquisicao(api);
      } catch {
        return null;
      }
    })(),
  };
}

function tagCampanha(tags: string[] | undefined): string | null {
  for (const tag of tags ?? []) {
    const campanha = tag.match(/^Campanha:\s*(.+)$/i)?.[1]?.trim();
    if (campanha) return campanha;
    const form = tag.match(/^Form:\s*(.+)$/i)?.[1]?.trim();
    if (form && !/^\d+$/.test(form)) return form;
  }
  return null;
}

function origemLeadExibicao(api: ApiLead): string {
  const aquisicao = (() => {
    try {
      return mapLeadAquisicao(api);
    } catch {
      return null;
    }
  })();
  return (
    aquisicao?.campanha ||
    aquisicao?.formulario ||
    tagCampanha(api.tags) ||
    api.origem ||
    "—"
  );
}

function mapLeadAquisicao(api: ApiLead): LeadAquisicao | null {
  if (api.metaLink) {
    const cost = Number(api.metaLink.costPerLead);
    const hasCost = Number.isFinite(cost) && cost > 0;
    const instagram = `${api.origem ?? ""} ${(api.tags ?? []).join(" ")}`
      .toLowerCase()
      .includes("instagram");
    const campanha =
      api.metaLink.campaignName?.trim() ||
      api.metaLink.formName?.trim() ||
      tagCampanha(api.tags);
    return {
      canal: instagram ? "Instagram" : "Facebook",
      campanha,
      anuncio: api.metaLink.adName ?? null,
      formulario: api.metaLink.formName ?? null,
      custo: hasCost ? cost : null,
      custoMoeda: api.metaLink.costCurrency ?? "BRL",
      custoDisponivel: hasCost,
      custoNota: hasCost
        ? "Custo médio por lead nesta campanha (Meta Ads)."
        : "A Meta não devolveu o custo desta campanha.",
    };
  }
  if (api.grupoZapLink) {
    const listing =
      api.grupoZapLink.originListingId || api.grupoZapLink.clientListingId;
    return {
      canal: "OLX",
      campanha: api.grupoZapLink.leadOrigin || "Grupo OLX",
      anuncio: listing ? `Anúncio ${listing}` : null,
      formulario: api.grupoZapLink.leadType || null,
      custo: null,
      custoMoeda: null,
      custoDisponivel: false,
      custoNota: "A OLX não envia o valor pago no anúncio.",
    };
  }
  return null;
}

export type LeadAssignee = {
  id: string;
  name: string;
  role?: string;
  cor?: string | null;
  /** Gerente da equipe do corretor (quando vinculado). */
  gerenteId?: string | null;
  gerente?: { id: string; name: string } | null;
};

export function notifyLeadsChanged() {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event("crm-leads-changed"));
}

function touchLeads<T>(request: Promise<T>): Promise<T> {
  return request.then((value) => {
    notifyLeadsChanged();
    return value;
  });
}

/** Usuários ativos para o select de corretor (admin/gerente: equipe; corretor: só ele). */
export async function fetchLeadAssignees(): Promise<LeadAssignee[]> {
  return apiFetch<LeadAssignee[]>("/leads/assignees");
}

export async function fetchCacaLeads(): Promise<ApiLead[]> {
  return apiFetch<ApiLead[]>("/leads/caca-lead");
}

export async function pegarCacaLead(id: string): Promise<ApiLead> {
  return touchLeads(
    apiFetch<ApiLead>(`/leads/${id}/pegar`, { method: "POST" }),
  );
}

export async function fetchLeadById(id: string): Promise<ApiLead> {
  return apiFetch<ApiLead>(`/leads/${id}`);
}

export type LeadImovelCompativel = {
  id: string;
  nome: string;
  cidade: string | null;
  endereco: string | null;
  tipo: string | null;
  quartos: number | null;
  valorReferencia: number | null;
  rendaAPartirDe: number | null;
  imagemUrl: string | null;
  construtora: string | null;
};

export async function fetchLeadImoveisCompativeis(id: string): Promise<{
  rendaLead: number | null;
  imoveis: LeadImovelCompativel[];
}> {
  return apiFetch(`/leads/${id}/imoveis-compativeis`);
}

export async function fetchLeads(params?: {
  search?: string;
  tipo?: ContatoTipo;
  stage?: string;
  interesse?: string;
  prioridade?: string;
  origem?: string;
  corretorId?: string;
  page?: number;
  limit?: number;
  sort?: string;
  monitoramento?: MonitoramentoFiltro;
}): Promise<PaginatedLeads> {
  const qs = new URLSearchParams();
  if (params?.search) qs.set("search", params.search);
  if (params?.tipo) qs.set("tipo", params.tipo);
  if (params?.stage) qs.set("stage", params.stage);
  if (params?.interesse) qs.set("interesse", params.interesse);
  if (params?.prioridade) qs.set("prioridade", params.prioridade);
  if (params?.origem) qs.set("origem", params.origem);
  if (params?.corretorId) qs.set("corretorId", params.corretorId);
  if (params?.sort) qs.set("sort", params.sort);
  if (params?.monitoramento && params.monitoramento !== "todos") {
    qs.set("monitoramento", params.monitoramento);
  }
  qs.set("page", String(params?.page ?? 1));
  qs.set("limit", String(params?.limit ?? 100));
  const query = qs.toString();
  return apiFetch<PaginatedLeads>(`/leads?${query}`);
}

/** Ids de contatos do tipo pedido, percorrendo todas as páginas. */
export async function fetchIdsLeads(tipo: ContatoTipo): Promise<Set<string>> {
  const limit = 200;
  const ids = new Set<string>();
  const add = (rows: ApiLead[]) => {
    for (const lead of rows) {
      if (lead.tipo === "cliente") continue;
      ids.add(lead.id);
    }
  };
  const first = await fetchLeads({ page: 1, limit, tipo, sort: "created_desc" });
  add(first.data);
  const totalPages = Math.max(1, first.meta.totalPages);
  let next = 2;
  const worker = async () => {
    while (next <= totalPages) {
      const page = next;
      next += 1;
      const result = await fetchLeads({ page, limit, tipo, sort: "created_desc" });
      add(result.data);
    }
  };
  await Promise.all([worker(), worker()]);
  return ids;
}

export async function createLead(input: CreateLeadInput): Promise<ApiLead> {
  const { tipo, ...rest } = input;
  // APIs sem `tipo` no DTO (forbidNonWhitelisted) rejeitam `tipo: "lead"`.
  // O backend assume lead quando o campo é omitido.
  const body = tipo && tipo !== "lead" ? { tipo, ...rest } : rest;
  return touchLeads(apiFetch<ApiLead>("/leads", { method: "POST", body }));
}

export type ImportLeadInput = {
  nome: string;
  telefone: string;
  email?: string | null;
  origem?: string;
  interesse?: Lead["interesse"];
  cidade?: string;
  bairro?: string;
  prioridade?: Lead["prioridade"];
  renda?: number | null;
  tipoRenda?: string | null;
  estadoCivil?: string | null;
  corretorId?: string;
  prospeccao?: LeadProspeccao | null;
};

export type ImportLeadsResult = {
  ok: boolean;
  total: number;
  created: number;
  failed: number;
  leads: ApiLead[];
  errors: Array<{ index: number; nome: string; message: string }>;
};

export async function checkImportDuplicates(input: {
  telefones: string[];
  emails?: string[];
  tipo?: ContatoTipo;
}): Promise<{ phones: Record<string, string>; emails: Record<string, string> }> {
  const data = await apiFetch<{
    phones?: Record<string, string>;
    emails?: Record<string, string>;
  }>("/leads/import/check", {
    method: "POST",
    body: input,
  });
  return {
    phones:
      data?.phones && typeof data.phones === "object" ? data.phones : {},
    emails:
      data?.emails && typeof data.emails === "object" ? data.emails : {},
  };
}

export async function importLeads(
  leads: ImportLeadInput[],
  opts?: { tipo?: ContatoTipo },
): Promise<ImportLeadsResult> {
  return touchLeads(
    apiFetch<ImportLeadsResult>("/leads/import", {
      method: "POST",
      body: {
        leads,
        ...(opts?.tipo ? { tipo: opts.tipo } : {}),
      },
    }),
  );
}

export type DistribuirCampanha = {
  chave: string;
  nome: string;
  canal: string;
  leads: number;
};

export type DistribuirResumo = {
  disponiveis: number;
  campanhas?: DistribuirCampanha[];
  equipes: Array<{
    equipeId: string;
    nome: string;
    gerente: string;
    corretores: number;
    status?: string;
  }>;
  corretores: Array<{
    id: string;
    nome: string;
    equipeNome: string | null;
    gerente?: boolean;
    online?: boolean;
  }>;
};

export type IndicadoresPeriodo = {
  recebidos: number;
  distribuidos: number;
  perdas: number;
};

/** inicio/fim em ISO, limites inclusivos no fuso do navegador. */
export async function fetchIndicadoresPeriodo(
  inicio: string,
  fim: string,
): Promise<IndicadoresPeriodo> {
  const query = new URLSearchParams({ inicio, fim });
  return apiFetch<IndicadoresPeriodo>(`/leads/indicadores-periodo?${query}`);
}

export async function fetchDistribuirResumo(): Promise<DistribuirResumo> {
  return apiFetch<DistribuirResumo>("/leads/distribuir/resumo");
}

export async function distribuirLeadsEquipes(
  alocacoes: Array<{
    equipeId: string;
    quantidade: number;
    porCampanha?: Array<{ chave: string; quantidade: number }>;
  }>,
): Promise<{
  ok: boolean;
  total: number;
  alocacoes: Array<{ equipeId: string; nome: string; quantidade: number }>;
}> {
  return apiFetch("/leads/distribuir/equipes", {
    method: "POST",
    body: { modo: "equipes", alocacoes },
  });
}

export async function distribuirLeadsCorretores(input: {
  alocacoes?: Array<{
    corretorId: string;
    quantidade: number;
    porCampanha?: Array<{ chave: string; quantidade: number }>;
  }>;
  porCorretor?: number;
  leadIds?: string[];
}): Promise<{
  ok: boolean;
  total: number;
  porCorretor: number | null;
  distribuicao: Array<{
    corretorId: string;
    nome: string;
    quantidade: number;
  }>;
}> {
  return apiFetch("/leads/distribuir/corretores", {
    method: "POST",
    body: { modo: "corretores", ...input },
  });
}

export async function desvincularCorretoresApi(ids: string[]): Promise<{
  updated: number;
  skipped: number;
}> {
  return touchLeads(
    apiFetch("/leads/desvincular", { method: "POST", body: { ids } }),
  );
}

export async function updateLeadApi(
  id: string,
  input: UpdateLeadInput,
): Promise<ApiLead> {
  return touchLeads(
    apiFetch<ApiLead>(`/leads/${id}`, { method: "PATCH", body: input }),
  );
}

export async function addLeadInteresseApi(
  leadId: string,
  input: {
    empreendimentoId?: string;
    imovelId?: string;
    observacoes?: string;
    status?: string;
    corretorId?: string | null;
    dataInteresse?: string | null;
  },
): Promise<ApiLead> {
  return apiFetch<ApiLead>(`/leads/${leadId}/interesses`, {
    method: "POST",
    body: input,
  });
}

export async function updateLeadInteresseApi(
  leadId: string,
  interesseId: string,
  input: {
    observacoes?: string;
    status?: string;
    corretorId?: string | null;
    dataInteresse?: string | null;
  },
): Promise<ApiLead> {
  return apiFetch<ApiLead>(`/leads/${leadId}/interesses/${interesseId}`, {
    method: "PATCH",
    body: input,
  });
}

export async function removeLeadInteresseApi(
  leadId: string,
  interesseId: string,
): Promise<ApiLead> {
  return apiFetch<ApiLead>(`/leads/${leadId}/interesses/${interesseId}`, {
    method: "DELETE",
  });
}

export async function tornarLeadClienteApi(id: string): Promise<ApiLead> {
  return touchLeads(
    apiFetch<ApiLead>(`/leads/${id}/tornar-cliente`, { method: "POST" }),
  );
}

export async function updateLeadStageApi(
  id: string,
  stage: StageId,
  extra?: {
    construtoraId?: string;
    empreendimentoId?: string;
    omitTriagem?: boolean;
    temEntrada?: boolean;
    valorEntrada?: number | null;
    temFgts?: boolean;
    valorFgts?: number | null;
    temDependente?: boolean;
  },
): Promise<ApiLead> {
  return touchLeads(
    apiFetch<ApiLead>(`/leads/${id}/stage`, {
    method: "PATCH",
    body: {
      stage,
      ...(extra?.construtoraId ? { construtoraId: extra.construtoraId } : {}),
      ...(extra?.empreendimentoId
        ? { empreendimentoId: extra.empreendimentoId }
        : {}),
      ...(extra?.omitTriagem ? { omitTriagem: true } : {}),
      ...(extra?.temEntrada !== undefined
        ? { temEntrada: extra.temEntrada }
        : {}),
      ...(extra?.valorEntrada !== undefined
        ? { valorEntrada: extra.valorEntrada }
        : {}),
      ...(extra?.temFgts !== undefined ? { temFgts: extra.temFgts } : {}),
      ...(extra?.valorFgts !== undefined ? { valorFgts: extra.valorFgts } : {}),
      ...(extra?.temDependente !== undefined
        ? { temDependente: extra.temDependente }
        : {}),
    },
    }),
  );
}

export async function markLeadLostApi(
  id: string,
  motivo: string,
): Promise<ApiLead> {
  return touchLeads(
    apiFetch<ApiLead>(`/leads/${id}/perder`, {
      method: "POST",
      body: { motivo },
    }),
  );
}

const BULK_CHUNK = 500;

export type MarkLeadsLostBulkResult = {
  ok: boolean;
  updated: number;
  skipped: number;
  ids: string[];
};

export async function markLeadsLostBulkApi(
  ids: string[],
  motivo: string,
): Promise<MarkLeadsLostBulkResult> {
  let updated = 0;
  let skipped = 0;
  const done: string[] = [];
  for (let i = 0; i < ids.length; i += BULK_CHUNK) {
    const chunk = ids.slice(i, i + BULK_CHUNK);
    const result = await apiFetch<MarkLeadsLostBulkResult>("/leads/perder", {
      method: "POST",
      body: { ids: chunk, motivo },
    });
    updated += result.updated ?? 0;
    skipped += result.skipped ?? 0;
    done.push(...(result.ids ?? []));
  }
  notifyLeadsChanged();
  return { ok: true, updated, skipped, ids: done };
}

export type RemoveLeadsBulkResult = {
  ok: boolean;
  deleted: number;
  failed: number;
  failedIds: string[];
};

export async function restaurarLeadApi(id: string, corretorId: string) {
  const lead = await apiFetch<ApiLead>(`/leads/${id}/restaurar`, {
    method: "POST",
    body: { corretorId },
  });
  notifyLeadsChanged();
  return lead;
}

export async function deleteLeadsBulkApi(
  ids: string[],
): Promise<RemoveLeadsBulkResult> {
  let deleted = 0;
  const failedIds: string[] = [];
  for (let i = 0; i < ids.length; i += BULK_CHUNK) {
    const chunk = ids.slice(i, i + BULK_CHUNK);
    const result = await apiFetch<RemoveLeadsBulkResult>(
      "/leads/perdidos/excluir",
      { method: "POST", body: { ids: chunk } },
    );
    deleted += result.deleted ?? 0;
    failedIds.push(...(result.failedIds ?? []));
  }
  notifyLeadsChanged();
  return {
    ok: true,
    deleted,
    failed: failedIds.length,
    failedIds,
  };
}

export async function fetchLostLeads(params?: {
  search?: string;
  page?: number;
  limit?: number;
  sort?: string;
}): Promise<PaginatedLeads> {
  const qs = new URLSearchParams();
  if (params?.search) qs.set("search", params.search);
  if (params?.sort) qs.set("sort", params.sort);
  qs.set("page", String(params?.page ?? 1));
  qs.set("limit", String(params?.limit ?? 100));
  return apiFetch<PaginatedLeads>(`/leads/perdidos?${qs.toString()}`);
}

export interface LostLeadMotivoKpi {
  motivo: string;
  count: number;
  pct: number;
}

export interface LostLeadsKpis {
  total: number;
  motivos: LostLeadMotivoKpi[];
}

export async function fetchLostLeadsKpis(): Promise<LostLeadsKpis> {
  return apiFetch<LostLeadsKpis>("/leads/perdidos-kpis");
}

/** Clientes perdidos — só corretor (própria carteira). */
export async function fetchLostClientes(params?: {
  search?: string;
  page?: number;
  limit?: number;
  sort?: string;
}): Promise<PaginatedLeads> {
  const qs = new URLSearchParams();
  if (params?.search) qs.set("search", params.search);
  if (params?.sort) qs.set("sort", params.sort);
  qs.set("page", String(params?.page ?? 1));
  qs.set("limit", String(params?.limit ?? 100));
  return apiFetch<PaginatedLeads>(`/leads/clientes-perdidos?${qs.toString()}`);
}

/** Exclusão definitiva (admin). */
export type LeadAtribuicaoItem = {
  id: string;
  acao: string;
  criadoEm: string;
  ator: string | null;
  atorPerfil: string | null;
  deCorretor: string | null;
  paraCorretor: string | null;
  deEquipe: string | null;
  paraEquipe: string | null;
};

export async function fetchLeadAtribuicoes(id: string): Promise<{
  leadId: string;
  cadastradoEm: string;
  itens: LeadAtribuicaoItem[];
}> {
  return apiFetch(`/leads/${id}/atribuicoes`);
}

export async function deleteLeadApi(id: string): Promise<void> {
  await touchLeads(apiFetch<void>(`/leads/${id}`, { method: "DELETE" }));
}

export async function fetchCorretoresMonitoramento(): Promise<MonitoramentoAtrasos> {
  return apiFetch<MonitoramentoAtrasos>("/leads/monitoramento/corretores");
}

export async function syncLeadMonitoramento(): Promise<{
  ok: boolean;
  created: number;
}> {
  return apiFetch("/leads/monitoramento/sync", { method: "POST" });
}

export async function adiarPrazoLead(
  id: string,
  input: { valor: number; unidade: PrazoUnidade; motivo?: string },
): Promise<ApiLead> {
  return apiFetch<ApiLead>(`/leads/${id}/prazo/adiar`, {
    method: "POST",
    body: input,
  });
}

export async function fetchPrazoAdiamentos(
  id: string,
): Promise<LeadPrazoAdiamento[]> {
  return apiFetch<LeadPrazoAdiamento[]>(`/leads/${id}/prazo/adiamentos`);
}

export type LeadWhatsappMessage = {
  id: string;
  direction: "in" | "out";
  kind?: "client" | "ai" | "agent" | "follow_up";
  text: string;
  at: string | null;
  source: string | null;
  mediaType?: string | null;
  mediaUrl?: string | null;
  delivery?: "pending" | "sent" | "delivered" | "read" | "failed" | null;
  deliveredAt?: string | null;
  readAt?: string | null;
  error?: string | null;
};

export type LeadWhatsappChat = {
  available: boolean;
  reason?: "not_linked" | "not_configured" | "ozap_error";
  error?: string;
  chatId: string | null;
  messages: LeadWhatsappMessage[];
};

export async function fetchLeadWhatsappChat(
  id: string,
): Promise<LeadWhatsappChat> {
  return apiFetch<LeadWhatsappChat>(`/leads/${id}/whatsapp-chat`);
}

export async function sendLeadWhatsappChat(
  id: string,
  content: string,
): Promise<{ ok: true }> {
  return apiFetch(`/leads/${id}/whatsapp-chat`, {
    method: "POST",
    body: { content },
  });
}
