import { apiFetch } from "@/lib/api";
import type {
  CentroDespesaResumo,
  DespesaLancamento,
  DespesaTipo,
  FluxoBucket,
  FluxoGranularidade,
  FluxoItem,
  MesResumo,
  MovimentoFinanceiro,
  NaturezaDespesa,
  ParceiroFinanceiro,
  PeriodoFiltro,
  TipoMovimento,
  TipoParceiro,
  TituloFinanceiro,
  DespesaPipelineItem,
} from "@/lib/financeiro-mock";

export type CreateParceiroInput = {
  nome: string;
  documento: string;
  tipo: TipoParceiro;
  email?: string;
  telefone?: string;
  cidade?: string;
  imobiliaria?: string;
  saldoAberto?: number;
  ativo?: boolean;
};

export type UpdateParceiroInput = Partial<CreateParceiroInput>;

export type CategoriaResumoItem = {
  id: string;
  nome: string;
  tipo: TipoMovimento | null;
  natureza?: NaturezaDespesa;
  ativo: boolean;
  createdAt: string;
  total: number;
  totalEntradas: number;
  totalSaidas: number;
  quantidade: number;
  emAberto: number;
  qtdAberto: number;
  percentual: number;
};

export type CategoriasResumo = {
  periodo: PeriodoFiltro;
  totalEntradas: number;
  totalSaidas: number;
  categorias: CategoriaResumoItem[];
};

/** Resumo analítico — categorias = nomes do Centro de despesas (despesa-tipos). */
export async function fetchCategoriasResumo(params?: {
  periodo?: PeriodoFiltro;
  tipo?: TipoMovimento;
}): Promise<CategoriasResumo> {
  const qs = new URLSearchParams();
  if (params?.periodo) qs.set("periodo", params.periodo);
  if (params?.tipo) qs.set("tipo", params.tipo);
  const suffix = qs.toString() ? `?${qs.toString()}` : "";
  return apiFetch<CategoriasResumo>(`/financeiro/categorias/resumo${suffix}`);
}

export type ComissaoStatus = "pendente" | "liberada" | "paga";

export type NotaFiscal = {
  id: string;
  numero: string;
  cliente: string;
  vgv: number | null;
  corretor: string;
  construtora: string;
  empreendimento: string;
  torreBloco: string;
  dataEmissao: string | null;
  arquivoUrl: string;
  arquivoNome: string;
  vinculada?: boolean;
};

export type ComissaoRelacionamento = {
  id?: string;
  nome?: string;
  name?: string;
};

export type Comissao = {
  id: string;
  documentacaoId: string | null;
  cliente?: string | ComissaoRelacionamento | null;
  empreendimento?: string | ComissaoRelacionamento | null;
  corretor?: string | ComissaoRelacionamento | null;
  gerente?: string | ComissaoRelacionamento | null;
  equipe?: string | ComissaoRelacionamento | null;
  construtora?: string | null;
  dataVenda: string;
  dataPrevistaRecebimento?: string | null;
  vgv: number;
  percentualImobiliaria?: number;
  comissaoBruta?: number;
  percentualIss?: number;
  valorIss?: number;
  percentualTributos?: number;
  valorTributos?: number;
  comissaoLiquida?: number;
  notaFiscalId?: string | null;
  notaFiscal?: NotaFiscal | null;
  percentualCorretor?: number;
  valorCorretor?: number;
  percentualGerente?: number;
  valorGerente?: number;
  percentualCaixa?: number;
  valorCaixa?: number;
  percentualSocios?: number;
  valorSocios?: number;
  valorPremiacao?: number;
  percentualPremiacaoCorretor?: number;
  valorPremiacaoCorretor?: number;
  percentualPremiacaoImposto?: number;
  valorPremiacaoImposto?: number;
  percentualPremiacaoImobiliaria?: number;
  valorPremiacaoImobiliaria?: number;
  percentualPremiacaoGerente?: number;
  valorPremiacaoGerente?: number;
  valorPremiacaoRestante?: number;
  fatias?: Array<{
    userId: string;
    papel: string;
    percentual: number;
    valor: number;
    nome: string;
  }>;
  participantesVenda?: Array<{
    userId: string;
    papel: string;
    percentualVgv: number;
    nome: string;
  }>;
  quantidadeParcelas?: number;
  parcelas?: Array<{
    numero: number;
    percentual: number;
    valor: number;
    percentualImobiliaria?: number;
    percentualIss?: number;
    percentualTributos?: number;
    percentualCorretor?: number;
    percentualGerente?: number;
    percentualCaixa?: number;
    percentualSocios?: number;
    valorCaixa?: number;
    valorSocios?: number;
    vencimento?: string | null;
    semPrevisao?: boolean;
    status?: "pendente" | "atrasado" | "paga";
    dataPagamento?: string | null;
  }>;
  pagamentos?: Array<{
    id: string;
    papel: string | null;
    valor: number;
    status: string;
    vencimento: string;
    dataPagamento?: string | null;
  }>;
  status: ComissaoStatus;
  observacao?: string;
  createdAt: string;
  updatedAt: string;
};

export type VendaElegivelComissao = {
  documentacaoId: string;
  cliente?: string | ComissaoRelacionamento | null;
  empreendimento?: string | ComissaoRelacionamento | null;
  construtora?: string;
  torreBloco?: string;
  corretor?: string | ComissaoRelacionamento | null;
  gerente?: string | ComissaoRelacionamento | null;
  equipe?: string | ComissaoRelacionamento | null;
  dataVenda: string;
  vgv: number;
  origem?: "lancamento" | "usado";
  participantes?: Array<{
    userId: string;
    papel: "corretor" | "gerente" | string;
    percentualVgv: number;
    principal?: boolean;
    nome: string;
    equipeId: string | null;
    equipe: string;
    gerenteId: string | null;
    gerente: string;
  }>;
};

export type ComissaoPercentuais = {
  percentualImobiliaria: number;
  percentualTributos: number;
  percentualCorretor: number;
  percentualGerente: number;
  percentualCaixa: number;
  percentualSocios: number;
};

export type ComissaoPremiacao = {
  valorPremiacao?: number;
  percentualPremiacaoCorretor?: number;
  valorPremiacaoCorretor?: number;
  percentualPremiacaoImposto?: number;
  valorPremiacaoImposto?: number;
  percentualPremiacaoImobiliaria?: number;
  valorPremiacaoImobiliaria?: number;
  percentualPremiacaoGerente?: number;
  valorPremiacaoGerente?: number;
  valorPremiacaoRestante?: number;
};

export type ComissaoParcelasInput = {
  quantidadeParcelas?: number;
  parcelas?: Array<{
    percentual?: number;
    percentualImobiliaria?: number;
    percentualIss?: number;
    percentualTributos?: number;
    percentualCorretor?: number;
    percentualGerente?: number;
    percentualCaixa?: number;
    percentualSocios?: number;
    vencimento?: string;
    semPrevisao?: boolean;
  }>;
};

export type CreateComissaoInput = ComissaoPercentuais &
  ComissaoPremiacao &
  ComissaoParcelasInput & {
    documentacaoId: string;
    dataPrevistaRecebimento?: string;
    semPrevisao?: boolean;
    status?: ComissaoStatus;
    observacao?: string;
    fatias?: Array<{
      userId: string;
      papel: "corretor" | "gerente";
      percentual: number;
    }>;
    participantes?: Array<{
      userId: string;
      papel: "corretor" | "gerente";
      percentualVgv: number;
    }>;
  };

export type CreateComissaoVendaAvulsaInput = ComissaoPercentuais &
  ComissaoPremiacao &
  ComissaoParcelasInput & {
    clienteNome: string;
    vgv: number;
    dataVenda: string;
    corretorId: string;
    construtoraId?: string;
    empreendimentoId?: string;
    dataPrevistaRecebimento?: string;
    semPrevisao?: boolean;
    status?: ComissaoStatus;
    observacao?: string;
    registrarDocumentacao?: boolean;
  };

export type CreateTituloComissaoResponse = {
  comissao: Comissao;
  titulos: TituloFinanceiro[];
};

export type UpdateComissaoInput = Partial<ComissaoPercentuais> &
  Partial<ComissaoPremiacao> &
  ComissaoParcelasInput & {
    dataPrevistaRecebimento?: string;
    semPrevisao?: boolean;
    status?: ComissaoStatus;
    observacao?: string;
    notaFiscalId?: string | null;
    fatias?: Array<{
      userId: string;
      papel: "corretor" | "gerente";
      percentual: number;
    }>;
    participantes?: Array<{
      userId: string;
      papel: "corretor" | "gerente";
      percentualVgv: number;
    }>;
  };

export type VisaoGeralResponse = {
  kpis: {
    saldoAtual: number;
    receitasMes: number;
    despesasMes: number;
    despesasFixaMes?: number;
    despesasVariavelMes?: number;
    despesasOutrosMes?: number;
    comissoesAReceberMes?: number;
    aReceber: number;
    aPagar: number;
    inadimplente: number;
    inadimplenteReceber: number;
    inadimplentePagar: number;
    resultadoMes: number;
    evolucaoReceitas: number | null;
    evolucaoDespesas: number | null;
    evolucaoResultado: number | null;
  };
  mesesResumo: MesResumo[];
  centros: CentroDespesaResumo[];
  despesasPipeline?: {
    fixas: DespesaPipelineItem[];
    variaveis: DespesaPipelineItem[];
    outros: DespesaPipelineItem[];
    comissoes?: DespesaPipelineItem[];
  };
};

export async function fetchParceiros(): Promise<ParceiroFinanceiro[]> {
  return apiFetch<ParceiroFinanceiro[]>("/financeiro/parceiros");
}

export async function createParceiro(
  input: CreateParceiroInput,
): Promise<ParceiroFinanceiro> {
  return apiFetch<ParceiroFinanceiro>("/financeiro/parceiros", {
    method: "POST",
    body: input,
  });
}

export async function updateParceiro(
  id: string,
  input: UpdateParceiroInput,
): Promise<ParceiroFinanceiro> {
  return apiFetch<ParceiroFinanceiro>(`/financeiro/parceiros/${id}`, {
    method: "PATCH",
    body: input,
  });
}

export async function deleteParceiro(id: string): Promise<void> {
  await apiFetch<{ ok: boolean }>(`/financeiro/parceiros/${id}`, {
    method: "DELETE",
  });
}

export async function fetchMovimentos(): Promise<MovimentoFinanceiro[]> {
  return apiFetch<MovimentoFinanceiro[]>("/financeiro/movimentos");
}

export type CreateMovimentoInput = {
  data: string;
  descricao: string;
  parceiroId?: string;
  parceiroNome?: string;
  categoria: string;
  centro?: string;
  tipo: "entrada" | "saida";
  valor: number;
  status?: "aberto" | "pago" | "atrasado" | "cancelado";
  formaPagamento?: string;
  natureza?: NaturezaDespesa;
};

export type UpdateMovimentoInput = Omit<
  Partial<CreateMovimentoInput>,
  "parceiroId" | "parceiroNome"
> & {
  parceiroId?: string | null;
  parceiroNome?: string | null;
};

export async function createMovimento(
  input: CreateMovimentoInput,
): Promise<MovimentoFinanceiro> {
  return apiFetch<MovimentoFinanceiro>("/financeiro/movimentos", {
    method: "POST",
    body: input,
  });
}

export async function updateMovimento(
  id: string,
  input: UpdateMovimentoInput,
): Promise<MovimentoFinanceiro> {
  return apiFetch<MovimentoFinanceiro>(`/financeiro/movimentos/${id}`, {
    method: "PATCH",
    body: input,
  });
}

export async function deleteMovimento(id: string): Promise<void> {
  await apiFetch<{ ok: boolean }>(`/financeiro/movimentos/${id}`, {
    method: "DELETE",
  });
}

export async function fetchTitulos(
  tipo?: "receber" | "pagar",
  grupoParcelasId?: string,
  origem?: "normal" | "contrato" | "comissao" | "sem_comissao",
): Promise<TituloFinanceiro[]> {
  const params = new URLSearchParams();
  if (tipo) params.set("tipo", tipo);
  if (grupoParcelasId) params.set("grupoParcelasId", grupoParcelasId);
  if (origem) params.set("origem", origem);
  const qs = params.toString();
  return apiFetch<TituloFinanceiro[]>(
    `/financeiro/titulos${qs ? `?${qs}` : ""}`,
  );
}

export type CreateTituloInput = {
  tipo: "receber" | "pagar";
  descricao: string;
  parceiroId?: string;
  parceiroNome?: string;
  categoria?: string;
  centro?: string;
  vencimento: string;
  valor: number;
  status?: "aberto" | "pago" | "atrasado" | "cancelado";
  parcela?: string;
  natureza?: NaturezaDespesa;
};

export type CreateTitulosParceladoInput = {
  tipo: "receber" | "pagar";
  descricao: string;
  parceiroId?: string;
  parceiroNome?: string;
  categoria?: string;
  centro?: string;
  parcelas: { vencimento: string; valor: number }[];
  platformContratoId?: string;
  indeterminado?: boolean;
  natureza?: NaturezaDespesa;
};

export type UpdateTituloInput = Omit<
  Partial<CreateTituloInput>,
  "parceiroId" | "parceiroNome"
> & {
  parceiroId?: string | null;
  parceiroNome?: string | null;
};

export async function createTitulo(
  input: CreateTituloInput,
): Promise<TituloFinanceiro> {
  return apiFetch<TituloFinanceiro>("/financeiro/titulos", {
    method: "POST",
    body: input,
  });
}

export async function createTitulosParcelado(
  input: CreateTitulosParceladoInput,
): Promise<TituloFinanceiro[]> {
  return apiFetch<TituloFinanceiro[]>("/financeiro/titulos/parcelado", {
    method: "POST",
    body: input,
  });
}

export async function updateTitulo(
  id: string,
  input: UpdateTituloInput,
): Promise<TituloFinanceiro> {
  return apiFetch<TituloFinanceiro>(`/financeiro/titulos/${id}`, {
    method: "PATCH",
    body: input,
  });
}

export type UpdateTitulosGrupoInput = {
  descricao?: string;
  parceiroId?: string | null;
  parceiroNome?: string | null;
  categoria?: string;
  centro?: string;
  natureza?: NaturezaDespesa;
  parcelas?: {
    id: string;
    vencimento?: string;
    valor?: number;
    status?: "aberto" | "atrasado" | "cancelado";
  }[];
};

export async function updateTitulosGrupo(
  grupoParcelasId: string,
  input: UpdateTitulosGrupoInput,
): Promise<{
  updated: number;
  skippedPago: number;
  titulos: TituloFinanceiro[];
}> {
  return apiFetch(`/financeiro/titulos/grupo/${grupoParcelasId}`, {
    method: "PATCH",
    body: input,
  });
}

export async function baixarTitulo(
  id: string,
  input: { dataPagamento: string; formaPagamento?: string },
): Promise<TituloFinanceiro> {
  return apiFetch<TituloFinanceiro>(`/financeiro/titulos/${id}/baixar`, {
    method: "POST",
    body: input,
  });
}

export async function deleteTitulo(id: string): Promise<void> {
  await apiFetch<{ ok: boolean }>(`/financeiro/titulos/${id}`, {
    method: "DELETE",
  });
}

export async function deleteTitulosGrupo(
  grupoParcelasId: string,
): Promise<{ ok: boolean; deleted: number }> {
  return apiFetch(`/financeiro/titulos/grupo/${grupoParcelasId}`, {
    method: "DELETE",
  });
}

export async function fetchComissoes(): Promise<Comissao[]> {
  return apiFetch<Comissao[]>("/financeiro/comissoes");
}

export async function fetchVendasElegiveisComissao(): Promise<
  VendaElegivelComissao[]
> {
  return apiFetch<VendaElegivelComissao[]>(
    "/financeiro/comissoes/vendas-elegiveis",
  );
}

export async function fetchVendasElegiveisTituloComissao(): Promise<
  VendaElegivelComissao[]
> {
  return apiFetch<VendaElegivelComissao[]>(
    "/financeiro/titulos/vendas-elegiveis",
  );
}

export async function createComissao(
  input: CreateComissaoInput,
): Promise<Comissao> {
  return apiFetch<Comissao>("/financeiro/comissoes", {
    method: "POST",
    body: input,
  });
}

export async function createTituloComissao(
  input: CreateComissaoInput,
): Promise<CreateTituloComissaoResponse> {
  return apiFetch<CreateTituloComissaoResponse>(
    "/financeiro/titulos/comissao",
    {
      method: "POST",
      body: input,
    },
  );
}

export async function createComissaoComVendaAvulsa(
  input: CreateComissaoVendaAvulsaInput,
): Promise<Comissao> {
  return apiFetch<Comissao>("/financeiro/comissoes/com-venda-avulsa", {
    method: "POST",
    body: input,
  });
}

export async function createTituloComissaoAvulsa(
  input: CreateComissaoVendaAvulsaInput,
): Promise<CreateTituloComissaoResponse> {
  return apiFetch<CreateTituloComissaoResponse>(
    "/financeiro/titulos/comissao-avulsa",
    {
      method: "POST",
      body: input,
    },
  );
}

export async function updateComissao(
  id: string,
  input: UpdateComissaoInput,
): Promise<Comissao> {
  return apiFetch<Comissao>(`/financeiro/comissoes/${id}`, {
    method: "PATCH",
    body: input,
  });
}

export async function deleteComissao(id: string): Promise<void> {
  await apiFetch<{ ok: boolean }>(`/financeiro/comissoes/${id}`, {
    method: "DELETE",
  });
}

export async function pagarParcelaComissao(
  id: string,
  numero: number,
  input: { dataPagamento: string; formaPagamento?: string },
): Promise<Comissao> {
  return apiFetch<Comissao>(
    `/financeiro/comissoes/${id}/parcelas/${numero}/pagar`,
    {
      method: "POST",
      body: input,
    },
  );
}

export async function pagarObrigacaoComissao(
  id: string,
  papel: string,
  input: { dataPagamento: string; formaPagamento?: string },
): Promise<Comissao> {
  return apiFetch<Comissao>(`/financeiro/comissoes/${id}/pagamentos/${papel}`, {
    method: "POST",
    body: input,
  });
}

export async function fetchVisaoGeral(params?: {
  ano?: number;
  mes?: number;
}): Promise<VisaoGeralResponse> {
  const qs = new URLSearchParams();
  if (params?.ano) qs.set("ano", String(params.ano));
  if (params?.mes) qs.set("mes", String(params.mes));
  const query = qs.toString();
  return apiFetch<VisaoGeralResponse>(
    `/financeiro/visao-geral${query ? `?${query}` : ""}`,
  );
}

export async function fetchFluxoCaixa(params?: {
  from?: string;
  to?: string;
  granularidade?: FluxoGranularidade;
}): Promise<FluxoBucket[]> {
  const qs = new URLSearchParams();
  if (params?.from) qs.set("from", params.from);
  if (params?.to) qs.set("to", params.to);
  if (params?.granularidade) qs.set("granularidade", params.granularidade);
  const query = qs.toString();
  return apiFetch<FluxoBucket[]>(
    `/financeiro/fluxo-caixa${query ? `?${query}` : ""}`,
  );
}

export async function fetchFluxoCaixaItens(params: {
  from: string;
  to?: string;
}): Promise<FluxoItem[]> {
  const qs = new URLSearchParams({ from: params.from });
  if (params.to) qs.set("to", params.to);
  return apiFetch<FluxoItem[]>(`/financeiro/fluxo-caixa/itens?${qs}`);
}

export async function fetchCentrosDespesa(): Promise<CentroDespesaResumo[]> {
  return apiFetch<CentroDespesaResumo[]>("/financeiro/centros-despesa");
}

export type CreateDespesaTipoInput = {
  nome: string;
  natureza: NaturezaDespesa;
  orcadoMensal?: number;
  ativo?: boolean;
};

export type UpdateDespesaTipoInput = Partial<CreateDespesaTipoInput>;

export type CreateDespesaInput = {
  tipoId: string;
  descricao: string;
  valor: number;
  data: string;
  competencia?: string;
  recorrente?: boolean;
  observacao?: string;
  ativo?: boolean;
};

export type UpdateDespesaInput = Partial<CreateDespesaInput>;

export type RenovarDespesasResult = {
  competencia: string;
  criadas: number;
  ignoradas: number;
  despesas: DespesaLancamento[];
};

export async function fetchDespesaTipos(
  natureza?: NaturezaDespesa,
): Promise<DespesaTipo[]> {
  const qs = natureza ? `?natureza=${natureza}` : "";
  return apiFetch<DespesaTipo[]>(`/financeiro/despesa-tipos${qs}`);
}

export async function createDespesaTipo(
  input: CreateDespesaTipoInput,
): Promise<DespesaTipo> {
  return apiFetch<DespesaTipo>("/financeiro/despesa-tipos", {
    method: "POST",
    body: input,
  });
}

export async function updateDespesaTipo(
  id: string,
  input: UpdateDespesaTipoInput,
): Promise<DespesaTipo> {
  return apiFetch<DespesaTipo>(`/financeiro/despesa-tipos/${id}`, {
    method: "PATCH",
    body: input,
  });
}

export async function deleteDespesaTipo(id: string): Promise<void> {
  await apiFetch<{ ok: boolean }>(`/financeiro/despesa-tipos/${id}`, {
    method: "DELETE",
  });
}

export async function fetchDespesas(
  natureza?: NaturezaDespesa,
): Promise<DespesaLancamento[]> {
  const qs = natureza ? `?natureza=${natureza}` : "";
  return apiFetch<DespesaLancamento[]>(`/financeiro/despesas${qs}`);
}

export async function createDespesa(
  input: CreateDespesaInput,
): Promise<DespesaLancamento> {
  return apiFetch<DespesaLancamento>("/financeiro/despesas", {
    method: "POST",
    body: input,
  });
}

export async function updateDespesa(
  id: string,
  input: UpdateDespesaInput,
): Promise<DespesaLancamento> {
  return apiFetch<DespesaLancamento>(`/financeiro/despesas/${id}`, {
    method: "PATCH",
    body: input,
  });
}

export async function deleteDespesa(id: string): Promise<void> {
  await apiFetch<{ ok: boolean }>(`/financeiro/despesas/${id}`, {
    method: "DELETE",
  });
}

export async function renovarDespesasMes(
  competencia: string,
): Promise<RenovarDespesasResult> {
  return apiFetch<RenovarDespesasResult>("/financeiro/despesas/renovar-mes", {
    method: "POST",
    body: { competencia },
  });
}

// ─── Centro de recebimentos ────────────────────────────────────

export type CreateRecebimentoTipoInput = CreateDespesaTipoInput;
export type UpdateRecebimentoTipoInput = UpdateDespesaTipoInput;
export type CreateRecebimentoInput = CreateDespesaInput;
export type UpdateRecebimentoInput = UpdateDespesaInput;

export type RenovarRecebimentosResult = {
  competencia: string;
  criadas: number;
  ignoradas: number;
  recebimentos: DespesaLancamento[];
};

export async function fetchRecebimentoTipos(
  natureza?: NaturezaDespesa,
): Promise<DespesaTipo[]> {
  const qs = natureza ? `?natureza=${natureza}` : "";
  return apiFetch<DespesaTipo[]>(`/financeiro/recebimento-tipos${qs}`);
}

export async function createRecebimentoTipo(
  input: CreateRecebimentoTipoInput,
): Promise<DespesaTipo> {
  return apiFetch<DespesaTipo>("/financeiro/recebimento-tipos", {
    method: "POST",
    body: input,
  });
}

export async function updateRecebimentoTipo(
  id: string,
  input: UpdateRecebimentoTipoInput,
): Promise<DespesaTipo> {
  return apiFetch<DespesaTipo>(`/financeiro/recebimento-tipos/${id}`, {
    method: "PATCH",
    body: input,
  });
}

export async function deleteRecebimentoTipo(id: string): Promise<void> {
  await apiFetch<{ ok: boolean }>(`/financeiro/recebimento-tipos/${id}`, {
    method: "DELETE",
  });
}

export async function fetchRecebimentos(
  natureza?: NaturezaDespesa,
): Promise<DespesaLancamento[]> {
  const qs = natureza ? `?natureza=${natureza}` : "";
  return apiFetch<DespesaLancamento[]>(`/financeiro/recebimentos${qs}`);
}

export async function createRecebimento(
  input: CreateRecebimentoInput,
): Promise<DespesaLancamento> {
  return apiFetch<DespesaLancamento>("/financeiro/recebimentos", {
    method: "POST",
    body: input,
  });
}

export async function updateRecebimento(
  id: string,
  input: UpdateRecebimentoInput,
): Promise<DespesaLancamento> {
  return apiFetch<DespesaLancamento>(`/financeiro/recebimentos/${id}`, {
    method: "PATCH",
    body: input,
  });
}

export async function deleteRecebimento(id: string): Promise<void> {
  await apiFetch<{ ok: boolean }>(`/financeiro/recebimentos/${id}`, {
    method: "DELETE",
  });
}

export async function renovarRecebimentosMes(
  competencia: string,
): Promise<RenovarRecebimentosResult> {
  return apiFetch<RenovarRecebimentosResult>(
    "/financeiro/recebimentos/renovar-mes",
    {
      method: "POST",
      body: { competencia },
    },
  );
}

export type NotasFiscaisFiltro = {
  q?: string;
  periodo?: "mes" | "trimestre" | "ano" | "tudo";
  de?: string;
  ate?: string;
  corretor?: string;
  construtora?: string;
  empreendimento?: string;
  arquivo?: "com" | "sem";
};

export async function fetchNotasFiscais(
  filtro: NotasFiscaisFiltro = {},
): Promise<NotaFiscal[]> {
  const qs = new URLSearchParams();
  for (const [key, value] of Object.entries(filtro)) {
    if (value && value !== "todos" && value !== "tudo") qs.set(key, value);
  }
  const query = qs.toString() ? `?${qs.toString()}` : "";
  return apiFetch<NotaFiscal[]>(`/financeiro/notas-fiscais${query}`);
}

export async function fetchNotasFiscaisOpcoes(): Promise<{
  corretores: string[];
  construtoras: string[];
  empreendimentos: string[];
}> {
  return apiFetch("/financeiro/notas-fiscais/opcoes");
}

export type NotaFiscalPdfLeitura = {
  numero: string | null;
  dataEmissao: string | null;
  cliente: string | null;
  vgv: string | null;
  corretor: string | null;
  construtora: string | null;
  empreendimento: string | null;
  torreBloco: string | null;
};

export async function lerNotaFiscalPdf(
  file: File,
): Promise<NotaFiscalPdfLeitura> {
  const body = new FormData();
  body.set("file", file);
  return apiFetch<NotaFiscalPdfLeitura>("/financeiro/notas-fiscais/ler-pdf", {
    method: "POST",
    body,
  });
}

export async function saveNotaFiscal(
  input: Partial<NotaFiscal> & { numero: string; file?: File | null },
  id?: string,
): Promise<NotaFiscal> {
  const body = new FormData();
  body.set("numero", input.numero);
  body.set("cliente", input.cliente ?? "");
  body.set("corretor", input.corretor ?? "");
  body.set("construtora", input.construtora ?? "");
  body.set("empreendimento", input.empreendimento ?? "");
  body.set("torreBloco", input.torreBloco ?? "");
  if (input.vgv != null && !Number.isNaN(input.vgv))
    body.set("vgv", String(input.vgv));
  if (input.dataEmissao) body.set("dataEmissao", input.dataEmissao);
  if (input.file) body.set("file", input.file);
  return apiFetch<NotaFiscal>(
    id ? `/financeiro/notas-fiscais/${id}` : "/financeiro/notas-fiscais",
    { method: id ? "PATCH" : "POST", body },
  );
}
