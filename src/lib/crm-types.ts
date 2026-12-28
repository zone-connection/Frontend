/**
 * Tipos e helpers compartilhados das telas conectadas à API.
 * Dados mock foram removidos — use a API ou o componente SemConexao.
 */

import { STATUS_CHIP_CLASS } from "@/lib/catalog-colors";
import type { LeadMonitoramento } from "@/lib/lead-monitoramento";
import type { LeadProspeccao } from "@/lib/lead-prospeccao";

export type StageId = string;

export type ContatoTipo = "lead" | "cliente";

export type LeadConjuge = {
  nome?: string | null;
  telefone?: string | null;
  email?: string | null;
  cpf?: string | null;
  rg?: string | null;
  estadoCivil?: string | null;
  tipoRenda?: string | null;
  renda?: number | null;
};

export type LeadCanalPortais = "Facebook" | "Instagram" | "OLX";

function textoCanal(lead: {
  origem?: string | null;
  tags?: string[] | null;
}): string {
  return `${lead.origem ?? ""} ${(lead.tags ?? []).join(" ")}`
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase();
}

/** Canal do anúncio (Facebook, Instagram ou OLX) para badge no funil. */
export function leadCanalPortais(lead: {
  origem?: string | null;
  tags?: string[] | null;
}): LeadCanalPortais | null {
  const text = textoCanal(lead);
  if (text.includes("olx") || text.includes("grupozap") || text.includes("vivareal")) {
    return "OLX";
  }
  if (text.includes("instagram")) return "Instagram";
  if (text.includes("facebook")) return "Facebook";
  return null;
}

/** Lead de anúncio dos portais OLX (ZAP/VivaReal), tratado como entrada de usados. */
export function isLeadEntradaUsados(lead: {
  origem?: string | null;
  tags?: string[] | null;
}): boolean {
  return leadCanalPortais(lead) === "OLX";
}

export type AnaliseStatus =
  "pendente" | "em_analise" | "aprovado" | "reprovado";

export type InteresseEmpreendimentoStatus =
  | "ativo"
  | "pausado"
  | "convertido"
  | "descartado";

export type LeadEmpreendimentoInteresse = {
  id: string;
  empreendimentoId: string | null;
  imovelId?: string | null;
  status: InteresseEmpreendimentoStatus;
  observacoes: string;
  corretorId: string | null;
  corretor: { id: string; name: string } | null;
  dataInteresse: string;
  ultimaInteracao: string | null;
  removidoEm: string | null;
  empreendimento: { id: string; nome: string; cidade: string | null } | null;
  imovel?: {
    id: string;
    logradouro: string;
    numero: string;
    bairro: string;
    cidade: string;
  } | null;
};

export function rotuloInteresseAlvo(item: LeadEmpreendimentoInteresse) {
  if (item.imovel) {
    const endereco = [item.imovel.logradouro, item.imovel.numero]
      .filter(Boolean)
      .join(", ");
    const local = [item.imovel.bairro, item.imovel.cidade]
      .filter(Boolean)
      .join(" · ");
    return [endereco || "Imóvel de captação", local].filter(Boolean).join(" — ");
  }
  return item.empreendimento?.nome ?? "Empreendimento";
}

export function interessesAtivos(
  interesses: LeadEmpreendimentoInteresse[] | undefined,
) {
  return (interesses ?? []).filter(
    (item) => !item.removidoEm && item.status !== "descartado",
  );
}

export function interessesHistorico(
  interesses: LeadEmpreendimentoInteresse[] | undefined,
) {
  return (interesses ?? []).filter(
    (item) => Boolean(item.removidoEm) || item.status === "descartado",
  );
}

export function splitPendingInteresseKeys(keys: string[]) {
  const empreendimentoIds: string[] = [];
  const imovelIds: string[] = [];
  for (const raw of keys) {
    if (raw.startsWith("i:")) imovelIds.push(raw.slice(2));
    else empreendimentoIds.push(raw.startsWith("e:") ? raw.slice(2) : raw);
  }
  return { empreendimentoIds, imovelIds };
}

export interface Lead {
  id: string;
  /** lead = captação; cliente = carteira pessoal do corretor. */
  tipo: ContatoTipo;
  nome: string;
  telefone: string;
  email: string;
  origem: string;
  interesse: "Comprar";
  cidade: string;
  bairro: string;
  /** Nome do corretor (exibição). */
  corretor: string;
  /** UUID do corretor no backend. */
  corretorId?: string | null;
  /** UUID da equipe (pool ou herdada). */
  equipeId?: string | null;
  /** Liberado por automação de atraso. */
  origemAtrasoLiberacao?: "caca_lead" | "retrabalho" | null;
  atrasoLiberadoAt?: string | null;
  /** Destaque na triagem após herdar o lead (caça-lead / retrabalho). */
  triagemOrigemHerdada?: "caca_lead" | "retrabalho" | null;
  /** Passou para outro integrante porque o prazo da roleta esgotou. */
  roletaRedistribuido?: boolean;
  historicoPendente?: boolean;
  /** Veio da base de leads frios. */
  origemBaseFria?: boolean;
  /** Está agora na base fria. Puxado, volta para a tabela de leads. */
  baseFria?: boolean;
  /** Nome da equipe para exibição. */
  equipe?: string | null;
  construtoraId?: string | null;
  construtora?: { id: string; nome: string } | null;
  empreendimentoId?: string | null;
  empreendimento?: { id: string; nome: string; cidade?: string | null } | null;
  stage: StageId;
  /** Funil comercial ao qual este contato pertence. */
  funilId?: string | null;
  prioridade: "Alta" | "Média" | "Baixa";
  /** Renda mensal do cliente (opcional). */
  renda: number | null;
  /** Tipo de renda (CLT, autônomo, etc.) — opcional. */
  tipoRenda: string | null;
  /** Estado civil do cliente (opcional). */
  estadoCivil: string | null;
  /** Cônjuge ativo como segundo proponente. */
  temConjuge?: boolean;
  /** Dados do cônjuge / Proponente 2. */
  conjuge?: LeadConjuge | null;
  cpf?: string | null;
  rg?: string | null;
  endereco?: string | null;
  cep?: string | null;
  corretorPerfil?: {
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
  /** Orçamento máximo para imóvel (opcional). */
  orcamentoMax: number | null;
  /** Mínimo de quartos desejado (opcional). */
  quartosMin: number | null;
  /** Mínimo de vagas desejado (opcional). */
  vagasMin: number | null;
  /** Prospecção B2B (tenant da plataforma). */
  prospeccao?: LeadProspeccao | null;
  interesses?: LeadEmpreendimentoInteresse[];
  /** Quem cadastrou: corretor/treinee, gerente ou a imobiliária. */
  cadastroOrigem?: "corretor" | "gerente" | "imobiliaria";
  /** Data de cadastro (ISO). */
  createdAt?: string;
  updatedAt: string;
  /** Timestamp ISO da última atualização (quando a API envia). */
  updatedAtIso?: string;
  tags: string[];
  /** Ficha de análise, se existir. */
  analise?: {
    id?: string;
    status: AnaliseStatus;
    parecer: string | null;
    analistaId?: string | null;
  } | null;
  /**
   * Parecer de crédito da documentação mais recente (Status 1).
   * Ex.: Aprovado, Reprovado, Aprovado c/ restrição.
   */
  documentacaoStatus1?: string | null;
  documentacaoStatus2?: string | null;
  /** VGV da documentação mais recente, em reais. */
  documentacaoVgv?: number | null;
  /** Quantidade de propostas comerciais deste contato. */
  propostasCount?: number;
  /** false quando o lead virou venda ou já tem VGV. */
  podeRedistribuir?: boolean;
  /** Compromissos ainda abertos. A API manda no máximo um, só para a isenção de atraso. */
  agendamentos?: Array<{ id: string }>;
  monitoramento?: LeadMonitoramento | null;
  /** Campanha/anúncio de origem (Facebook, Instagram ou OLX). */
  aquisicao?: LeadAquisicao | null;
}

export type LeadAquisicao = {
  canal: "Facebook" | "Instagram" | "OLX";
  campanha: string | null;
  anuncio: string | null;
  formulario: string | null;
  custo: number | null;
  custoMoeda: string | null;
  custoDisponivel: boolean;
  custoNota: string | null;
};

/** Lead da carteira pessoal do usuário (ex.: gerente), não da equipe. */
export function isLeadCarteiraPropria(
  lead: Pick<Lead, "corretorId">,
  userId: string | null | undefined,
): boolean {
  return Boolean(userId && lead.corretorId === userId);
}

export function brl(n: number) {
  return n.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

/** Faixa vinda do formulário da Meta, quando a renda não é um valor único. */
export function rendaFaixaLead(tags: string[] | null | undefined) {
  const tag = (tags ?? []).find((item) => item.startsWith("Faixa de renda:"));
  if (!tag) return null;
  return formatarFaixaRenda(tag.slice("Faixa de renda:".length).trim());
}

/** "R$ 2.850_à_4.700" e "R$ 2.850 a R$ 4.700" viram "R$ 2.850 a R$ 4.700". */
export function formatarFaixaRenda(raw: string) {
  const limpa = raw.replace(/_/g, " ").replace(/\s+/g, " ").trim();
  const partes = limpa.match(/\d{1,3}(?:\.\d{3})+|\d+/g) ?? [];
  if (partes.length >= 2) {
    const nums = partes
      .slice(0, 2)
      .map((parte) => Number(parte.replace(/\./g, "")));
    if (nums.every((n) => Number.isFinite(n) && n > 0)) {
      return `${reaisInteiros(nums[0]!)} a ${reaisInteiros(nums[1]!)}`;
    }
  }
  return limpa;
}

function reaisInteiros(n: number) {
  return `R$ ${Math.trunc(n).toLocaleString("pt-BR")}`;
}

/**
 * Leads antigos da Meta gravaram "R$ 4.700 a R$ 6.000" como 47006000.
 * Separa de novo em dois valores mensais plausíveis.
 */
export function partirRendaColada(renda: number | null | undefined) {
  if (renda == null || renda < 1_000_000) return null;
  const digits = String(Math.trunc(renda));
  if (digits.length < 7 || digits.length > 12) return null;
  for (let corte = 3; corte <= digits.length - 3; corte += 1) {
    if (digits[corte] === "0") continue;
    const menor = Number(digits.slice(0, corte));
    const maior = Number(digits.slice(corte));
    if (menor < 500 || maior < 500 || menor > 200_000 || maior > 200_000) continue;
    if (menor > maior) continue;
    return { menor, maior };
  }
  return null;
}

export function faixaRendaColada(renda: number | null | undefined) {
  const partes = partirRendaColada(renda);
  if (!partes) return null;
  return `${reaisInteiros(partes.menor)} a ${reaisInteiros(partes.maior)}`;
}

/** Valor usado na soma da coluna: teto da faixa, ou a renda única. */
export function rendaParaTotal(renda: number | null | undefined) {
  const partes = partirRendaColada(renda);
  if (partes) return partes.maior;
  return renda != null && renda > 0 ? renda : 0;
}

export function rendaExibicao(lead: { renda?: number | null; tags?: string[] | null }) {
  return (
    rendaFaixaLead(lead.tags) ??
    faixaRendaColada(lead.renda) ??
    (lead.renda != null ? brl(lead.renda) : "—")
  );
}

/** VGV da venda ligada ao lead, em reais. */
export function vgvVendaLead(lead: { documentacaoVgv?: number | string | null }) {
  const n = Number(lead.documentacaoVgv);
  return Number.isFinite(n) && n > 0 ? n : 0;
}

export function vgvVendaExibicao(lead: {
  documentacaoVgv?: number | string | null;
}) {
  const n = vgvVendaLead(lead);
  return n > 0 ? brl(n) : "—";
}

/** Classes Tailwind para badge/chip de prioridade do lead. */
export function prioridadeBadgeClass(prioridade: Lead["prioridade"]): string {
  const size = STATUS_CHIP_CLASS;
  switch (prioridade) {
    case "Alta":
      return `${size} border-transparent bg-[#F04464] text-white hover:bg-[#F04464]`;
    case "Média":
      return `${size} border-transparent bg-[#F79009] text-white hover:bg-[#F79009]`;
    case "Baixa":
      return `${size} border-transparent bg-[#2E90FA] text-white hover:bg-[#2E90FA]`;
    default:
      return `${size} border-transparent bg-secondary text-secondary-foreground`;
  }
}
