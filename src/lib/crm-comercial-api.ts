import { ApiError, apiFetch } from "@/lib/api";
import { crmComercialMockAtivo, mockCrm } from "@/lib/crm-comercial-mock";

async function localOr<T>(mock: () => T, real: () => Promise<T>): Promise<T> {
  if (!crmComercialMockAtivo()) return real();
  try {
    return mock();
  } catch (err) {
    throw new ApiError(err instanceof Error ? err.message : "Não foi possível usar o exemplo local.", 404);
  }
}

export type Potencial = "baixo" | "medio" | "alto";
export type StageKind = "aberto" | "convertido" | "perdido";
export type ActivityStatus = "pendente" | "concluida" | "cancelada";

export type CatalogItem = {
  id: string;
  nome: string;
  ativo: boolean;
};

export type Stage = CatalogItem & {
  slug: string;
  ordem: number;
  cor: string;
  kind: StageKind;
};

export type Catalogos = {
  stages: Stage[];
  sources: CatalogItem[];
  lossReasons: CatalogItem[];
  activityTypes: CatalogItem[];
  objectionTypes: CatalogItem[];
};

export type Responsavel = { id: string; name: string; email: string };

export type Contact = {
  id: string;
  companyId: string;
  nome: string;
  cargo: string;
  telefone: string;
  whatsapp: string;
  email: string;
  observacoes: string;
  principal: boolean;
  decisor: boolean;
};

export type Activity = {
  id: string;
  companyId: string;
  contactId: string | null;
  typeId: string;
  titulo: string;
  descricao: string;
  data: string;
  horario: string;
  status: ActivityStatus;
  atrasada?: boolean;
  hoje?: boolean;
  type?: CatalogItem;
  company?: { id: string; nome: string; cidade: string; estado: string };
  contact?: { id: string; nome: string } | null;
  responsavel?: { id: string; name: string } | null;
};

export type CompanyListItem = {
  id: string;
  nome: string;
  cnpj: string | null;
  cidade: string;
  estado: string;
  sistemaAtual: string;
  potencial: Potencial;
  interesse: Potencial;
  qtdCorretores: number | null;
  source: CatalogItem | null;
  contatos: Contact[];
  temDecisor: boolean;
  proximaAtividade: Activity | null;
  oportunidade: {
    id: string;
    ultimoContatoEm: string | null;
    semProximaAcao: string;
    stage: Stage;
    responsavel: { id: string; name: string } | null;
  } | null;
};

export type CompanyDetail = CompanyListItem & {
  createdAt?: string;
  site: string;
  instagram: string;
  observacoes: string;
  interacoes: Array<{
    id: string;
    tipo: string;
    descricao: string;
    ocorreuEm: string;
    autor: { id: string; name: string } | null;
    contact: { id: string; nome: string } | null;
  }>;
  atividades: Activity[];
  objecoes: Array<{
    id: string;
    descricao: string;
    observacoes: string;
    createdAt: string;
    type: CatalogItem | null;
    contact: { id: string; nome: string } | null;
    autor: { id: string; name: string } | null;
  }>;
};

export type PageResult<T> = {
  page: number;
  pageSize: number;
  total: number;
  items: T[];
};

export type Dashboard = {
  indicadores: {
    totalImobiliarias: number;
    oportunidadesEmAndamento: number;
    demonstracoesMes: number;
    convertidosMes: number;
    atividadesPendentes: number;
    followUpsAtrasados: number;
    taxaConversao: number;
    contatosRealizados: number;
    semRetorno: number;
    receitaMensal: number;
    receitaDisponivel: boolean;
  };
  porOrigem: Array<{ id: string | null; nome: string; total: number }>;
  motivosPerda: Array<{ id: string | null; nome: string; total: number }>;
  porEtapa: Array<{ id: string; nome: string; total: number }>;
  objecoes: Array<{ id: string | null; nome: string; total: number }>;
  conversoesPorMes: Array<{ mes: string; total: number }>;
  conquistasPorMes: Array<{ mes: string; total: number }>;
};

export type Funil = {
  stages: Array<
    Stage & {
      cards: Array<{
        id: string;
        companyId: string;
        nome: string;
        cidade: string;
        estado: string;
        potencial: Potencial;
        contatoPrincipal: string;
        telefone: string;
        whatsapp: string;
        sistemaAtual: string;
        responsavel: { id: string; name: string } | null;
        ultimoContatoEm: string | null;
        proximaAtividade: Activity | null;
        semProximaAcao: string;
        origem: string;
      }>;
    }
  >;
};

export type GoalView = {
  periodo: string;
  meta: {
    prospectadas: number;
    primeirosContatos: number;
    demonstracoes: number;
    propostas: number;
    convertidos: number;
  };
  realizado: {
    prospectadas: number;
    primeirosContatos: number;
    demonstracoes: number;
    propostas: number;
    convertidos: number;
  };
};

export const POTENCIAL_LABEL: Record<Potencial, string> = {
  baixo: "Baixo",
  medio: "Médio",
  alto: "Alto",
};

export const INTERACAO_LABEL: Record<string, string> = {
  primeiro_contato: "Primeiro contato",
  whatsapp: "WhatsApp",
  ligacao: "Ligação",
  reuniao: "Reunião",
  demonstracao: "Demonstração",
  envio_proposta: "Envio de proposta",
  retorno: "Retorno comercial",
  etapa: "Mudança de etapa",
  atividade: "Atividade",
  objecao: "Objeção",
  cadastro: "Cadastro",
  outra: "Outra",
};

function qs(params: Record<string, string | number | undefined>) {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === "") continue;
    search.set(key, String(value));
  }
  const text = search.toString();
  return text ? `?${text}` : "";
}

export const fetchCatalogos = () =>
  localOr(() => mockCrm.catalogos(), () => apiFetch<Catalogos>("/crm-comercial/catalogos"));
export const fetchResponsaveis = () =>
  localOr(() => mockCrm.responsaveis(), () => apiFetch<Responsavel[]>("/crm-comercial/responsaveis"));
export const fetchDashboard = (de?: string, ate?: string) =>
  localOr(() => mockCrm.dashboard(), () => apiFetch<Dashboard>(`/crm-comercial/dashboard${qs({ de, ate })}`));
export type EmpresasResumo = {
  total: number;
  potencialAlto: number;
  semDecisor: number;
  semProxima: number;
  naoContatadas: number;
  semRetorno: number;
  perdidas: number;
};

export type AtividadesResumo = {
  pendentes: number;
  hoje: number;
  atrasadas: number;
  concluidas: number;
};

export const fetchEmpresasResumo = () =>
  localOr(() => mockCrm.empresasResumo(), () => apiFetch<EmpresasResumo>("/crm-comercial/empresas/resumo"));
export const fetchAtividadesResumo = () =>
  localOr(() => mockCrm.atividadesResumo(), () => apiFetch<AtividadesResumo>("/crm-comercial/atividades/resumo"));
export const fetchEmpresas = (params: Record<string, string | number | undefined>) =>
  localOr(() => mockCrm.empresas(params), () => apiFetch<PageResult<CompanyListItem>>(`/crm-comercial/empresas${qs(params)}`));
export const fetchEmpresa = (id: string) =>
  localOr(() => mockCrm.empresa(id), () => apiFetch<CompanyDetail>(`/crm-comercial/empresas/${id}`));
export const createEmpresa = (body: Record<string, unknown>) =>
  localOr(() => mockCrm.createEmpresa(body), () => apiFetch<CompanyDetail>("/crm-comercial/empresas", { method: "POST", body }));
export const updateEmpresa = (id: string, body: Record<string, unknown>) =>
  localOr(() => mockCrm.updateEmpresa(id, body), () => apiFetch<CompanyDetail>(`/crm-comercial/empresas/${id}`, { method: "PATCH", body }));
export const deleteEmpresa = (id: string) =>
  localOr(() => mockCrm.deleteEmpresa(id), () => apiFetch<{ ok: boolean }>(`/crm-comercial/empresas/${id}`, { method: "DELETE" }));
export const createContato = (companyId: string, body: Record<string, unknown>) =>
  localOr(() => mockCrm.createContato(companyId, body), () => apiFetch<Contact>(`/crm-comercial/empresas/${companyId}/contatos`, { method: "POST", body }));
export const updateContato = (id: string, body: Record<string, unknown>) =>
  localOr(() => mockCrm.updateContato(id, body), () => apiFetch<Contact>(`/crm-comercial/contatos/${id}`, { method: "PATCH", body }));
export const deleteContato = (id: string) =>
  localOr(() => mockCrm.deleteContato(id), () => apiFetch<{ ok: boolean }>(`/crm-comercial/contatos/${id}`, { method: "DELETE" }));
export const createInteracao = (companyId: string, body: Record<string, unknown>) =>
  localOr(() => mockCrm.createInteracao(companyId, body), () => apiFetch(`/crm-comercial/empresas/${companyId}/interacoes`, { method: "POST", body }));
export const createObjecao = (companyId: string, body: Record<string, unknown>) =>
  localOr(() => mockCrm.createObjecao(companyId, body), () => apiFetch(`/crm-comercial/empresas/${companyId}/objecoes`, { method: "POST", body }));
export const fetchFunil = () => localOr(() => mockCrm.funil(), () => apiFetch<Funil>("/crm-comercial/funil"));
export const moveOportunidade = (id: string, body: Record<string, unknown>) =>
  localOr(() => mockCrm.move(id, body), () => apiFetch<CompanyDetail>(`/crm-comercial/oportunidades/${id}/etapa`, { method: "PATCH", body }));
export const fetchAtividades = (params: Record<string, string | number | undefined>) =>
  localOr(() => mockCrm.atividades(params), () => apiFetch<PageResult<Activity>>(`/crm-comercial/atividades${qs(params)}`));
export const createAtividade = (body: Record<string, unknown>) =>
  localOr(() => mockCrm.createAtividade(body), () => apiFetch<Activity>("/crm-comercial/atividades", { method: "POST", body }));
export const updateAtividade = (id: string, body: Record<string, unknown>) =>
  localOr(() => mockCrm.updateAtividade(id, body), () => apiFetch<Activity>(`/crm-comercial/atividades/${id}`, { method: "PATCH", body }));
export const concluirAtividade = (id: string) =>
  localOr(() => mockCrm.setActivityStatus(id, "concluida"), () => apiFetch(`/crm-comercial/atividades/${id}/concluir`, { method: "POST" }));
export const cancelarAtividade = (id: string) =>
  localOr(() => mockCrm.setActivityStatus(id, "cancelada"), () => apiFetch(`/crm-comercial/atividades/${id}/cancelar`, { method: "POST" }));
export const fetchMeta = (periodo: string) =>
  localOr(() => mockCrm.meta(periodo), () => apiFetch<GoalView>(`/crm-comercial/metas${qs({ periodo })}`));
export const saveMeta = (body: Record<string, unknown>) =>
  localOr(() => mockCrm.saveMeta(body), () => apiFetch("/crm-comercial/metas", { method: "PUT", body }));
export const createCatalogItem = (path: string, body: Record<string, unknown>) =>
  localOr(() => mockCrm.createCatalogItem(path, body), () => apiFetch(`/crm-comercial/catalogos/${path}`, { method: "POST", body }));
export const updateCatalogItem = (path: string, id: string, body: Record<string, unknown>) =>
  localOr(() => mockCrm.updateCatalogItem(path, id, body), () => apiFetch(`/crm-comercial/catalogos/${path}/${id}`, { method: "PATCH", body }));
export const reorderEtapas = (ids: string[]) =>
  localOr(() => mockCrm.reorderEtapas(ids), () => apiFetch<Stage[]>("/crm-comercial/catalogos/etapas/ordem", { method: "PATCH", body: { ids } }));
export const restoreEtapasPadrao = () =>
  localOr(() => mockCrm.restoreEtapasPadrao(), () => apiFetch<Stage[]>("/crm-comercial/catalogos/etapas/padrao", { method: "POST" }));

export function formatDate(value?: string | null) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("pt-BR");
}

export function formatDateTime(value?: string | null) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" });
}
