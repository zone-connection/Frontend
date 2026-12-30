import type { Comissao } from "@/lib/financeiro-api";

function relationName(
  value?: string | { nome?: string; name?: string } | null,
  fallback = "—",
) {
  if (typeof value === "string") return value || fallback;
  return value?.nome || value?.name || fallback;
}

export function filterComissoesCalendario(
  items: Comissao[],
  opts: {
    search: string;
    recebimento: "todos" | "nao_recebidas" | "recebidas";
    equipe: string;
  },
) {
  const query = opts.search.trim().toLowerCase();
  return items.filter((item) => {
    if (item.status === "rascunho") return false;
    if (opts.recebimento === "recebidas" && item.status !== "paga") return false;
    if (opts.recebimento === "nao_recebidas" && item.status === "paga")
      return false;
    if (opts.equipe !== "todos" && relationName(item.equipe) !== opts.equipe)
      return false;
    if (!query) return true;
    return [
      item.corretor,
      item.cliente,
      item.empreendimento,
      item.equipe,
      item.observacao ?? "",
    ]
      .map((value) => relationName(value, "").toLowerCase())
      .some((value) => value.includes(query));
  });
}

function dayKey(iso: string | null | undefined) {
  const day = String(iso ?? "").slice(0, 10);
  return /^\d{4}-\d{2}-\d{2}$/.test(day) ? day : null;
}

export type EventoCalendarioComissao = {
  key: string;
  item: Comissao;
  parcelaNumero: number;
  parcelaTotal: number;
  dateKey: string;
  paga: boolean;
  dataPagamento: string | null;
  vencimento: string | null;
  valor: number;
};

export function eventosCalendarioComissao(
  item: Comissao,
  amount: number,
): EventoCalendarioComissao[] {
  const parcelas =
    item.parcelas && item.parcelas.length > 0
      ? item.parcelas
      : [
          {
            numero: 1,
            percentual: 100,
            valor: amount,
            vencimento: item.dataPrevistaRecebimento ?? null,
            semPrevisao: !item.dataPrevistaRecebimento,
            status:
              item.status === "paga" ? ("paga" as const) : ("pendente" as const),
            dataPagamento: null,
          },
        ];
  const total = parcelas.length;
  return parcelas.flatMap((parcela) => {
    const paga =
      parcela.status === "paga" || (total === 1 && item.status === "paga");
    const dataPagamento = dayKey(parcela.dataPagamento);
    const vencimento = parcela.semPrevisao ? null : dayKey(parcela.vencimento);
    const dateKey =
      (paga ? dataPagamento : null) ||
      vencimento ||
      dayKey(item.dataPrevistaRecebimento);
    if (!dateKey) return [];
    const percentual = Number(parcela.percentual);
    const valor =
      total > 1 && percentual > 0
        ? Math.round(amount * percentual) / 100
        : total > 1
          ? Math.round((amount / total) * 100) / 100
          : amount;
    return [
      {
        key: `${item.id}:${parcela.numero}`,
        item,
        parcelaNumero: parcela.numero,
        parcelaTotal: total,
        dateKey,
        paga,
        dataPagamento,
        vencimento,
        valor,
      },
    ];
  });
}
