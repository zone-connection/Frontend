import { ApiError, apiFetch } from "@/lib/api";
import { STATUS_CHIP_CLASS } from "@/lib/catalog-colors";

export type PropostaStatus =
  "rascunho" | "enviada" | "negociacao" | "aceita" | "recusada" | "expirada";

export const PROPOSTA_STATUS_LABEL: Record<PropostaStatus, string> = {
  rascunho: "Rascunho",
  enviada: "Enviada",
  negociacao: "Em negociação",
  aceita: "Aceita",
  recusada: "Recusada",
  expirada: "Expirada",
};

export function propostaStatusClass(status: PropostaStatus) {
  const size = STATUS_CHIP_CLASS;
  switch (status) {
    case "aceita":
      return `${size} border-transparent bg-emerald-500/15 text-emerald-700 dark:text-emerald-300`;
    case "enviada":
      return `${size} border-transparent bg-sky-500/15 text-sky-700 dark:text-sky-300`;
    case "negociacao":
      return `${size} border-transparent bg-amber-500/15 text-amber-800 dark:text-amber-300`;
    case "rascunho":
      return `${size} border-transparent bg-muted text-muted-foreground`;
    case "recusada":
      return `${size} border-transparent bg-destructive/15 text-destructive`;
    case "expirada":
      return `${size} border-transparent bg-orange-500/15 text-orange-800 dark:text-orange-300`;
    default:
      return `${size} border-transparent bg-secondary text-secondary-foreground`;
  }
}

export type Proposta = {
  id: string;
  codigo: string;
  leadId: string | null;
  clienteNome: string;
  clienteTelefone: string | null;
  clienteCpf: string | null;
  clienteRg: string | null;
  clienteRgOrgaoEmissor: string | null;
  clienteDataNascimento: string | null;
  clienteNacionalidade: string | null;
  clienteEstadoCivil: string | null;
  clienteRegimeBens: string | null;
  clienteDataCasamento: string | null;
  clienteNomePai: string | null;
  clienteNomeMae: string | null;
  clienteRenda: number | null;
  clienteTelefoneFixo: string | null;
  clienteEmail: string | null;
  clienteEnderecoResidencial: string | null;
  clienteBairroResidencial: string | null;
  clienteCidadeResidencial: string | null;
  clienteUfResidencial: string | null;
  clienteCepResidencial: string | null;
  clienteCobrancaResidencial: boolean | null;
  clienteEmpregador: string | null;
  clienteProfissao: string | null;
  clienteEnderecoComercial: string | null;
  clienteBairroComercial: string | null;
  clienteCidadeComercial: string | null;
  clienteUfComercial: string | null;
  clienteCepComercial: string | null;
  clienteCobrancaComercial: boolean | null;
  clienteSite: string | null;
  clienteTelefoneComercial1: string | null;
  clienteTelefoneComercial2: string | null;
  construtoraId: string | null;
  empreendimentoId: string | null;
  unidade: string | null;
  corretorId: string | null;
  autorId: string;
  valor: number;
  entrada: number | null;
  /** Sinais individuais. A soma continua em `entrada`. */
  sinais?: number[];
  sinaisDatas?: string[];
  sinaisNomes?: string[];
  preChavesDatas?: string[];
  posChavesDatas?: string[];
  intercaladasDatas?: string[];
  apartado: number | null;
  preChaves: number[];
  posChaves: number[];
  intercaladas: number[];
  /** semestrais | trimestrais | anuais. Vazio mantém Intercaladas. */
  intercaladasTipo?: string | null;
  fgts: number | null;
  moraBem: number | null;
  mcmv: number | null;
  parcelaCaixa: number | null;
  financiamento: number | null;
  /** Desconto do empreendimento (R$). */
  desconto: number | null;
  itbi?: number | null;
  itbiGratis?: boolean;
  registro?: number | null;
  registroGratis?: boolean;
  tac?: number | null;
  tacGratis?: boolean;
  escritura?: number | null;
  escrituraGratis?: boolean;
  taxaEngenharia?: number | null;
  taxaEngenhariaGratis?: boolean;
  propostaUsado?: boolean;
  /** Segundo proponente (cônjuge), quando houver. */
  proponente2?: {
    nome: string | null;
    cpf: string | null;
    rg: string | null;
    rgOrgaoEmissor: string | null;
    dataNascimento: string | null;
    nacionalidade: string | null;
    estadoCivil: string | null;
    renda: number | null;
    telefone: string | null;
    email: string | null;
    profissao: string | null;
    endereco: string | null;
    bairro: string | null;
    cidade: string | null;
    cep: string | null;
  } | null;
  incc?: number | null;
  evolucaoParcelas?: number | null;
  evolucaoInicial?: number | null;
  evolucaoFinal?: number | null;
  status: PropostaStatus;
  validade: string | null;
  enviadaEm: string | null;
  origemPublica?: boolean;
  aceitaEm?: string | null;
  observacao: string | null;
  createdAt: string;
  updatedAt: string;
  autor: { id: string; name: string };
  corretor: { id: string; name: string } | null;
  construtora: { id: string; nome: string; cor: string | null } | null;
  empreendimento: { id: string; nome: string; cidade: string | null } | null;
  lead: {
    id: string;
    tipo: string;
    nome: string;
    telefone: string | null;
    corretorId: string | null;
    equipe: { id: string; name: string } | null;
  } | null;
  vinculos?: PropostaVinculoResumo[];
};

export type PropostaVinculoResumo = {
  id: string;
  imovelId?: string | null;
  empreendimentoId?: string | null;
  proprietario?: { id: string; nome: string } | null;
  imovel: {
    id: string;
    logradouro: string;
    numero: string;
    bairro: string;
    cidade: string;
  } | null;
  empreendimento: { id: string; nome: string; cidade: string | null } | null;
};

export type PropostaVinculoNotificacao = {
  id: string;
  email: string;
  status: "enviado" | "falhou" | "sem_email" | string;
  detalhe: string;
  enviadoEm: string;
};

export type PropostaVinculo = PropostaVinculoResumo & {
  propostaId: string;
  proprietarioId: string | null;
  corretorId: string | null;
  corretorNome: string;
  vinculadoEm: string;
  removidoEm: string | null;
  removidoPorNome: string | null;
  proprietario: { id: string; nome: string; email: string } | null;
  imovel: {
    id: string;
    logradouro: string;
    numero: string;
    complemento: string;
    bairro: string;
    cidade: string;
    estado: string;
    tipo: string;
    proprietario: { id: string; nome: string; email: string };
  } | null;
  notificacoes: PropostaVinculoNotificacao[];
};

export function rotuloPropostaVinculo(vinculo: PropostaVinculoResumo) {
  if (vinculo.imovel) {
    const endereco = [vinculo.imovel.logradouro, vinculo.imovel.numero]
      .filter(Boolean)
      .join(", ");
    const local = [vinculo.imovel.bairro, vinculo.imovel.cidade]
      .filter(Boolean)
      .join(" · ");
    return [endereco || "Imóvel", local].filter(Boolean).join(" — ");
  }
  if (vinculo.empreendimento) {
    return [vinculo.empreendimento.nome, vinculo.empreendimento.cidade]
      .filter(Boolean)
      .join(" · ");
  }
  return "Vínculo";
}

/** Rótulo curto para a lista: só o imóvel (rua e número). */
export function rotuloPropostaVinculoCurto(vinculo: PropostaVinculoResumo) {
  if (vinculo.imovel) {
    return (
      [vinculo.imovel.logradouro, vinculo.imovel.numero]
        .filter(Boolean)
        .join(", ") || "Imóvel"
    );
  }
  if (vinculo.empreendimento) {
    return vinculo.empreendimento.nome;
  }
  return "Vínculo";
}

/** Campos simples (um valor). */
export const PROPOSTA_SIMPLES_KEYS = [
  "entrada",
  "fgts",
  "moraBem",
  "mcmv",
  "parcelaCaixa",
  "financiamento",
] as const;

export type PropostaSimplesKey = (typeof PROPOSTA_SIMPLES_KEYS)[number];
/** Campos exibidos na composição financeira, mas fora do valor negociado. */
export const PROPOSTA_INFORMATIVA_KEYS = ["parcelaCaixa"] as const;

/** Campos com várias parcelas. */
export const PROPOSTA_LISTA_KEYS = [
  "preChaves",
  "posChaves",
  "intercaladas",
] as const;

export type PropostaListaKey = (typeof PROPOSTA_LISTA_KEYS)[number];

export const PROPOSTA_COMPOSICAO_LABEL: Record<
  PropostaSimplesKey | PropostaListaKey,
  string
> = {
  entrada: "Sinal",
  preChaves: "Pré-chaves",
  posChaves: "Pós-chaves",
  intercaladas: "Intercaladas",
  fgts: "FGTS",
  moraBem: "Morar Bem",
  mcmv: "MCMV",
  parcelaCaixa: "Parcela de Financiamento (informativo)",
  financiamento: "Financiamento",
};

function sumList(values: number[] | null | undefined): number {
  if (!values?.length) return 0;
  return values.reduce((sum, n) => sum + (Number.isFinite(n) ? n : 0), 0);
}

export function propostaComposicaoTotal(
  p: Pick<Proposta, PropostaSimplesKey | PropostaListaKey>,
): number {
  const simples = PROPOSTA_SIMPLES_KEYS.reduce(
    (sum, key) =>
      PROPOSTA_INFORMATIVA_KEYS.includes(
        key as (typeof PROPOSTA_INFORMATIVA_KEYS)[number],
      )
        ? sum
        : sum + (p[key] ?? 0),
    0,
  );
  const listas = PROPOSTA_LISTA_KEYS.reduce(
    (sum, key) => sum + sumList(p[key]),
    0,
  );
  return simples + listas;
}

/** Valor de venda menos desconto do empreendimento. */
export const PROPOSTA_INCC_TEXTO =
  "Durante a obra, o saldo devedor será corrigido pelo INCC, conforme previsto em contrato.";

export const PROPOSTA_IGPM_TEXTO =
  "Após a entrega das chaves, o saldo devedor será corrigido pelo IGP-M, acrescido de juros de 1% ao mês, conforme previsto em contrato.";

export const PROPOSTA_EVOLUCAO_OBSERVACAO =
  "Observação: Os valores de evolução de obra apresentados são apenas uma estimativa teórica. Os valores reais são definidos e cobrados pela Caixa Econômica Federal, conforme o andamento da obra e as regras do contrato de financiamento.";

export type PropostaDespesas = Pick<
  Proposta,
  | "itbi"
  | "itbiGratis"
  | "registro"
  | "registroGratis"
  | "tac"
  | "tacGratis"
  | "escritura"
  | "escrituraGratis"
  | "taxaEngenharia"
  | "taxaEngenhariaGratis"
  | "propostaUsado"
  | "incc"
  | "evolucaoParcelas"
  | "evolucaoInicial"
  | "evolucaoFinal"
>;

export const PROPOSTA_DESPESA_DESCRICAO = {
  escritura:
    "Em compras à vista, é o documento lavrado no cartório de notas que formaliza a transferência do imóvel do vendedor para o comprador.",
  itbi: "Imposto de Transmissão de Bens Imóveis, pago diretamente à prefeitura do município onde o imóvel está localizado. Sem o pagamento, a transferência não é registrada.",
  registro:
    "Valor pago ao cartório de registro de imóveis para registrar a compra em seu nome. É o registro que torna você, oficialmente, o proprietário do imóvel.",
  taxaEngenharia:
    "Cobrada apenas em compras financiadas, pela avaliação técnica do imóvel feita pelo banco. Em muitos casos não está embutida no financiamento e é paga à parte.",
  tac: "Taxa de Abertura de Crédito, paga ao banco no dia da assinatura do contrato de financiamento.",
} as const;

export function itensDespesasProposta(p: PropostaDespesas) {
  const itens: Array<{
    label: string;
    descricao: string;
    gratis: boolean;
    valor: number | null | undefined;
  }> = [];
  const incluir = (
    label: string,
    descricao: string,
    gratis: boolean | undefined,
    valor: number | null | undefined,
  ) => {
    if (gratis || (valor != null && valor > 0)) {
      itens.push({ label, descricao, gratis: !!gratis, valor });
    }
  };
  incluir(
    "Escritura",
    PROPOSTA_DESPESA_DESCRICAO.escritura,
    p.escrituraGratis,
    p.escritura,
  );
  incluir("ITBI", PROPOSTA_DESPESA_DESCRICAO.itbi, p.itbiGratis, p.itbi);
  incluir(
    "Registro",
    PROPOSTA_DESPESA_DESCRICAO.registro,
    p.registroGratis,
    p.registro,
  );
  incluir(
    "Taxa de engenharia",
    PROPOSTA_DESPESA_DESCRICAO.taxaEngenharia,
    p.taxaEngenhariaGratis,
    p.taxaEngenharia,
  );
  incluir("TAC", PROPOSTA_DESPESA_DESCRICAO.tac, p.tacGratis, p.tac);
  return itens;
}

export function propostaTemDespesas(p: PropostaDespesas): boolean {
  const preenchido = (n?: number | null) => n != null && n > 0;
  return (
    itensDespesasProposta(p).length > 0 ||
    preenchido(p.evolucaoParcelas) ||
    preenchido(p.evolucaoInicial) ||
    preenchido(p.evolucaoFinal)
  );
}

export function propostaValorLiquido(
  p: Pick<Proposta, "valor" | "desconto">,
): number {
  return Math.max(0, p.valor - (p.desconto ?? 0));
}

export function propostaDiferenca(
  p: Pick<
    Proposta,
    "valor" | "desconto" | PropostaSimplesKey | PropostaListaKey
  >,
): number {
  return propostaValorLiquido(p) - propostaComposicaoTotal(p);
}

export type CreatePropostaInput = {
  leadId?: string | null;
  clienteNome: string;
  clienteTelefone?: string | null;
  clienteCpf?: string | null;
  clienteRg?: string | null;
  clienteRgOrgaoEmissor?: string | null;
  clienteDataNascimento?: string | null;
  clienteNacionalidade?: string | null;
  clienteEstadoCivil?: string | null;
  clienteRegimeBens?: string | null;
  clienteDataCasamento?: string | null;
  clienteNomePai?: string | null;
  clienteNomeMae?: string | null;
  clienteRenda?: number | null;
  clienteTelefoneFixo?: string | null;
  clienteEmail?: string | null;
  clienteEnderecoResidencial?: string | null;
  clienteBairroResidencial?: string | null;
  clienteCidadeResidencial?: string | null;
  clienteUfResidencial?: string | null;
  clienteCepResidencial?: string | null;
  clienteCobrancaResidencial?: boolean | null;
  clienteEmpregador?: string | null;
  clienteProfissao?: string | null;
  clienteEnderecoComercial?: string | null;
  clienteBairroComercial?: string | null;
  clienteCidadeComercial?: string | null;
  clienteUfComercial?: string | null;
  clienteCepComercial?: string | null;
  clienteCobrancaComercial?: boolean | null;
  clienteSite?: string | null;
  clienteTelefoneComercial1?: string | null;
  clienteTelefoneComercial2?: string | null;
  construtoraId?: string | null;
  empreendimentoId?: string | null;
  unidade?: string | null;
  corretorId?: string | null;
  valor: number;
  entrada?: number | null;
  sinais?: number[];
  sinaisDatas?: string[];
  sinaisNomes?: string[];
  preChavesDatas?: string[];
  posChavesDatas?: string[];
  intercaladasDatas?: string[];
  apartado?: number | null;
  preChaves?: number[];
  posChaves?: number[];
  intercaladas?: number[];
  intercaladasTipo?: string | null;
  fgts?: number | null;
  moraBem?: number | null;
  mcmv?: number | null;
  parcelaCaixa?: number | null;
  financiamento?: number | null;
  desconto?: number | null;
  itbi?: number | null;
  itbiGratis?: boolean;
  registro?: number | null;
  registroGratis?: boolean;
  tac?: number | null;
  tacGratis?: boolean;
  escritura?: number | null;
  escrituraGratis?: boolean;
  taxaEngenharia?: number | null;
  taxaEngenhariaGratis?: boolean;
  propostaUsado?: boolean;
  incc?: number | null;
  evolucaoParcelas?: number | null;
  evolucaoInicial?: number | null;
  evolucaoFinal?: number | null;
  status?: PropostaStatus;
  validade?: string | null;
  observacao?: string | null;
};

export type UpdatePropostaInput = Partial<CreatePropostaInput>;

export type EnderecoCep = {
  cep: string;
  endereco: string;
  complemento: string;
  bairro: string;
  cidade: string;
  uf: string;
};

export async function fetchEnderecoPorCep(cep: string): Promise<EnderecoCep> {
  const digits = cep.replace(/\D/g, "");
  return apiFetch<EnderecoCep>(`/propostas/cep/${digits}`);
}

const PROPOSTA_EXTRA_KEY = "crm-proposta-valores-extra";

type PropostaExtraLocal = {
  intercaladasTipo?: string;
};

function isLocalhost() {
  if (typeof window === "undefined") return false;
  return (
    window.location.hostname === "localhost" ||
    window.location.hostname === "127.0.0.1"
  );
}

function lerExtrasLocais(): Record<string, PropostaExtraLocal> {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.sessionStorage.getItem(PROPOSTA_EXTRA_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, PropostaExtraLocal>;
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function gravarExtraLocal(id: string, extra: PropostaExtraLocal) {
  if (typeof window === "undefined") return;
  const atuais = lerExtrasLocais();
  atuais[id] = extra;
  window.sessionStorage.setItem(PROPOSTA_EXTRA_KEY, JSON.stringify(atuais));
}

function aplicarExtraLocal(proposta: Proposta): Proposta {
  const extra = lerExtrasLocais()[proposta.id];
  if (!extra) {
    return {
      ...proposta,
      intercaladasTipo: proposta.intercaladasTipo ?? "",
    };
  }
  return {
    ...proposta,
    intercaladasTipo: proposta.intercaladasTipo || extra.intercaladasTipo || "",
  };
}

function campoNovoRejeitado(err: unknown) {
  return (
    isLocalhost() &&
    err instanceof ApiError &&
    /should not exist|intercaladasTipo/i.test(err.message)
  );
}

function semCamposNovos<T extends CreatePropostaInput | UpdatePropostaInput>(
  input: T,
): T {
  const { intercaladasTipo: _tipo, ...rest } = input;
  return rest as T;
}

function extraDoInput(
  input: CreatePropostaInput | UpdatePropostaInput,
): PropostaExtraLocal {
  return {
    intercaladasTipo: input.intercaladasTipo ?? "",
  };
}

export async function fetchPropostas(params?: {
  corretorId?: string;
  status?: PropostaStatus;
  sort?: string;
}): Promise<Proposta[]> {
  const qs = new URLSearchParams();
  if (params?.corretorId) qs.set("corretorId", params.corretorId);
  if (params?.status) qs.set("status", params.status);
  if (params?.sort) qs.set("sort", params.sort);
  const query = qs.toString();
  const propostas = await apiFetch<Proposta[]>(
    `/propostas${query ? `?${query}` : ""}`,
  );
  return propostas.map(aplicarExtraLocal);
}

export async function fetchProposta(id: string): Promise<Proposta> {
  return aplicarExtraLocal(await apiFetch<Proposta>(`/propostas/${id}`));
}

export async function createProposta(
  input: CreatePropostaInput,
): Promise<Proposta> {
  try {
    return aplicarExtraLocal(
      await apiFetch<Proposta>("/propostas", { method: "POST", body: input }),
    );
  } catch (err) {
    if (!campoNovoRejeitado(err)) throw err;
    const criada = await apiFetch<Proposta>("/propostas", {
      method: "POST",
      body: semCamposNovos(input),
    });
    gravarExtraLocal(criada.id, extraDoInput(input));
    return aplicarExtraLocal(criada);
  }
}

export async function updateProposta(
  id: string,
  input: UpdatePropostaInput,
): Promise<Proposta> {
  try {
    return aplicarExtraLocal(
      await apiFetch<Proposta>(`/propostas/${id}`, {
        method: "PATCH",
        body: input,
      }),
    );
  } catch (err) {
    if (!campoNovoRejeitado(err)) throw err;
    const atualizada = await apiFetch<Proposta>(`/propostas/${id}`, {
      method: "PATCH",
      body: semCamposNovos(input),
    });
    if (input.intercaladasTipo !== undefined) {
      gravarExtraLocal(id, {
        ...lerExtrasLocais()[id],
        ...extraDoInput(input),
      });
    }
    return aplicarExtraLocal(atualizada);
  }
}

export async function deleteProposta(id: string): Promise<void> {
  await apiFetch<{ ok: boolean }>(`/propostas/${id}`, { method: "DELETE" });
}

export function fetchPropostasDoAlvo(params: {
  empreendimentoId?: string;
  imovelId?: string;
}) {
  const qs = new URLSearchParams();
  if (params.empreendimentoId) qs.set("empreendimentoId", params.empreendimentoId);
  if (params.imovelId) qs.set("imovelId", params.imovelId);
  return apiFetch<Proposta[]>(`/propostas/vinculadas?${qs.toString()}`);
}

export function fetchPropostaVinculos(propostaId: string) {
  return apiFetch<PropostaVinculo[]>(`/propostas/${propostaId}/vinculos`);
}

export function vincularProposta(
  propostaId: string,
  body: { imovelId?: string; empreendimentoId?: string },
) {
  return apiFetch<PropostaVinculo>(`/propostas/${propostaId}/vinculos`, {
    method: "POST",
    body,
  });
}

export function removerPropostaVinculo(propostaId: string, vinculoId: string) {
  return apiFetch<PropostaVinculo>(
    `/propostas/${propostaId}/vinculos/${vinculoId}`,
    { method: "DELETE" },
  );
}

export function formatPropostaDate(iso: string | null | undefined) {
  if (!iso) return "—";
  const day = iso.slice(0, 10);
  return new Date(day + "T12:00:00").toLocaleDateString("pt-BR");
}
