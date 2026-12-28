import type { Comissao } from "@/lib/financeiro-api";
import type { TituloFinanceiro } from "@/lib/financeiro-mock";

export const MOCK_ARVORE_PREFIX = "mock-arvore-";

export function mocksArvoreAtivos() {
  if (!import.meta.env.DEV || typeof window === "undefined") return false;
  return ["127.0.0.1", "localhost"].includes(window.location.hostname);
}

export function isMockArvoreId(id?: string | null) {
  return Boolean(id?.startsWith(MOCK_ARVORE_PREFIX));
}

function parcela(
  numero: number,
  percentual: number,
  valor: number,
  vencimento: string,
  status: "pendente" | "atrasado" | "paga" = "pendente",
) {
  return {
    numero,
    percentual,
    valor,
    percentualImobiliaria: 4,
    percentualIss: 0,
    percentualTributos: 12,
    percentualCorretor: 40,
    percentualGerente: 10,
    percentualCaixa: 30,
    percentualSocios: 20,
    vencimento,
    status,
  };
}

export const MOCK_COMISSOES_ARVORE: Comissao[] = [
  {
    id: `${MOCK_ARVORE_PREFIX}comissao-icaro`,
    documentacaoId: null,
    cliente: { nome: "Ícaro Bezerra" },
    corretor: { name: "Marina Alves" },
    gerente: { name: "Camila Borges" },
    equipe: { name: "Equipe Atlântico" },
    empreendimento: { nome: "Reserva Boa Viagem" },
    construtora: "Moura Dubeux",
    dataVenda: "2026-10-27",
    dataPrevistaRecebimento: "2026-12-26",
    vgv: 615000,
    percentualImobiliaria: 4,
    comissaoBruta: 24600,
    percentualIss: 0,
    valorIss: 0,
    percentualTributos: 12,
    valorTributos: 2952,
    comissaoLiquida: 21648,
    percentualCorretor: 40,
    valorCorretor: 8659.2,
    percentualGerente: 10,
    valorGerente: 2164.8,
    percentualCaixa: 30,
    valorCaixa: 6494.4,
    percentualSocios: 20,
    valorSocios: 4329.6,
    quantidadeParcelas: 2,
    parcelas: [
      parcela(1, 50, 12300, "2026-12-26", "atrasado"),
      parcela(2, 50, 12300, "2027-01-26"),
    ],
    status: "pendente",
    observacao: "Mock localhost para ver a árvore de parcelas.",
    createdAt: "2026-12-20T12:00:00.000Z",
    updatedAt: "2026-12-20T12:00:00.000Z",
  },
  {
    id: `${MOCK_ARVORE_PREFIX}comissao-helena`,
    documentacaoId: null,
    cliente: { nome: "Helena Castro" },
    corretor: { name: "Sofia Ramos" },
    gerente: { name: "Henrique Vasconcelos" },
    equipe: { name: "Equipe Litoral" },
    empreendimento: { nome: "Edifício Casa Forte Prime" },
    construtora: "Rio Ave",
    dataVenda: "2026-12-05",
    dataPrevistaRecebimento: "2026-12-18",
    vgv: 890000,
    percentualImobiliaria: 5,
    comissaoBruta: 44500,
    percentualIss: 0,
    valorIss: 0,
    percentualTributos: 12,
    valorTributos: 5340,
    comissaoLiquida: 39160,
    percentualCorretor: 40,
    valorCorretor: 15664,
    percentualGerente: 10,
    valorGerente: 3916,
    percentualCaixa: 30,
    valorCaixa: 11748,
    percentualSocios: 20,
    valorSocios: 7832,
    quantidadeParcelas: 3,
    parcelas: [
      parcela(1, 40, 17800, "2026-12-18", "paga"),
      parcela(2, 30, 13350, "2026-12-28"),
      parcela(3, 30, 13350, "2027-01-28"),
    ],
    status: "liberada",
    observacao: "Mock localhost com três parcelas.",
    createdAt: "2026-12-21T12:00:00.000Z",
    updatedAt: "2026-12-21T12:00:00.000Z",
  },
];

function tituloMock(
  partial: Omit<TituloFinanceiro, "parceiroId" | "dataPagamento" | "diasAtraso" | "multa" | "juros" | "valorAtraso" | "valorAtualizado"> &
    Partial<TituloFinanceiro>,
): TituloFinanceiro {
  return {
    parceiroId: null,
    dataPagamento: null,
    ...partial,
  };
}

export function mockTitulosArvore(tipo: "receber" | "pagar"): TituloFinanceiro[] {
  if (tipo === "receber") {
    const grupo = `${MOCK_ARVORE_PREFIX}grupo-receber`;
    return [
      tituloMock({
        id: `${MOCK_ARVORE_PREFIX}receber-1`,
        tipo: "receber",
        descricao: "Comissão — Reserva Boa Viagem (Ícaro Bezerra)",
        parceiro: "Moura Dubeux",
        categoria: "Comissão de venda",
        centro: "Comissão de venda",
        vencimento: "2026-12-26",
        valor: 12300,
        status: "atrasado",
        parcela: "1/2",
        grupoParcelasId: grupo,
      }),
      tituloMock({
        id: `${MOCK_ARVORE_PREFIX}receber-2`,
        tipo: "receber",
        descricao: "Comissão — Reserva Boa Viagem (Ícaro Bezerra)",
        parceiro: "Moura Dubeux",
        categoria: "Comissão de venda",
        centro: "Comissão de venda",
        vencimento: "2026-12-30",
        valor: 12300,
        status: "aberto",
        parcela: "2/2",
        grupoParcelasId: grupo,
      }),
    ];
  }

  const grupo = `${MOCK_ARVORE_PREFIX}grupo-pagar`;
  return [
    tituloMock({
      id: `${MOCK_ARVORE_PREFIX}pagar-1`,
      tipo: "pagar",
      descricao: "Assinaturas de software — mock árvore",
      parceiro: "Agência Criativa Marketing",
      categoria: "Software / SaaS",
      centro: "Software / SaaS",
      vencimento: "2026-12-10",
      valor: 3200,
      status: "pago",
      dataPagamento: "2026-12-10",
      parcela: "1/3",
      grupoParcelasId: grupo,
    }),
    tituloMock({
      id: `${MOCK_ARVORE_PREFIX}pagar-2`,
      tipo: "pagar",
      descricao: "Assinaturas de software — mock árvore",
      parceiro: "Agência Criativa Marketing",
      categoria: "Software / SaaS",
      centro: "Software / SaaS",
      vencimento: "2026-12-20",
      valor: 3200,
      status: "aberto",
      parcela: "2/3",
      grupoParcelasId: grupo,
    }),
    tituloMock({
      id: `${MOCK_ARVORE_PREFIX}pagar-3`,
      tipo: "pagar",
      descricao: "Assinaturas de software — mock árvore",
      parceiro: "Agência Criativa Marketing",
      categoria: "Software / SaaS",
      centro: "Software / SaaS",
      vencimento: "2026-12-28",
      valor: 3200,
      status: "aberto",
      parcela: "3/3",
      grupoParcelasId: grupo,
    }),
  ];
}

export function withMockComissoes(items: Comissao[]) {
  if (!mocksArvoreAtivos()) return items;
  const ids = new Set(items.map((item) => item.id));
  return [
    ...MOCK_COMISSOES_ARVORE.filter((item) => !ids.has(item.id)),
    ...items,
  ];
}

export function withMockTitulos(
  tipo: "receber" | "pagar",
  items: TituloFinanceiro[],
) {
  if (!mocksArvoreAtivos()) return items;
  const ids = new Set(items.map((item) => item.id));
  return [
    ...mockTitulosArvore(tipo).filter((item) => !ids.has(item.id)),
    ...items,
  ];
}
