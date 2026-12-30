import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { Comissao } from "../lib/financeiro-api.ts";
import {
  eventosCalendarioComissao,
  filterComissoesCalendario,
} from "../lib/comissao-calendario-eventos.ts";

function item(partial: Partial<Comissao> & Pick<Comissao, "id">): Comissao {
  return {
    documentacaoId: "d1",
    dataVenda: "2026-09-01",
    vgv: 100,
    status: "pendente",
    createdAt: "2026-09-01",
    updatedAt: "2026-09-01",
    ...partial,
  };
}

describe("filterComissoesCalendario", () => {
  const rows = [
    item({
      id: "1",
      status: "pendente",
      cliente: "Ana",
      equipe: "Alpha",
      dataPrevistaRecebimento: "2026-09-10",
    }),
    item({
      id: "2",
      status: "paga",
      cliente: "Bruno",
      equipe: "Beta",
      dataPrevistaRecebimento: "2026-09-12",
    }),
  ];

  it("mantém todas no filtro padrão", () => {
    assert.equal(
      filterComissoesCalendario(rows, {
        search: "",
        recebimento: "todos",
        equipe: "todos",
      }).length,
      2,
    );
  });

  it("separa recebidas e não recebidas como a lista antiga", () => {
    assert.deepEqual(
      filterComissoesCalendario(rows, {
        search: "",
        recebimento: "nao_recebidas",
        equipe: "todos",
      }).map((row) => row.id),
      ["1"],
    );
    assert.deepEqual(
      filterComissoesCalendario(rows, {
        search: "",
        recebimento: "recebidas",
        equipe: "todos",
      }).map((row) => row.id),
      ["2"],
    );
  });

  it("filtra equipe e busca sem esconder o restante do recorte", () => {
    assert.equal(
      filterComissoesCalendario(rows, {
        search: "bruno",
        recebimento: "todos",
        equipe: "todos",
      }).length,
      1,
    );
    assert.equal(
      filterComissoesCalendario(rows, {
        search: "",
        recebimento: "todos",
        equipe: "Alpha",
      })[0]?.id,
      "1",
    );
  });
});

describe("eventosCalendarioComissao", () => {
  it("coloca a parcela paga no dia do pagamento e a aberta no vencimento", () => {
    const eventos = eventosCalendarioComissao(
      item({
        id: "paga",
        status: "pendente",
        dataPrevistaRecebimento: null,
        parcelas: [
          {
            numero: 1,
            percentual: 50,
            valor: 500,
            vencimento: "2026-12-10",
            status: "paga",
            dataPagamento: "2026-12-20",
          },
          {
            numero: 2,
            percentual: 50,
            valor: 500,
            vencimento: "2027-01-10",
            status: "pendente",
            dataPagamento: null,
          },
        ],
      }),
      1000,
    );
    assert.deepEqual(
      eventos.map((evento) => [evento.dateKey, evento.paga, evento.valor]),
      [
        ["2026-12-20", true, 500],
        ["2027-01-10", false, 500],
      ],
    );
  });

  it("mantém a comissão paga no calendário mesmo sem data prevista", () => {
    const eventos = eventosCalendarioComissao(
      item({
        id: "sem-previsao",
        status: "paga",
        dataPrevistaRecebimento: null,
        parcelas: [
          {
            numero: 1,
            percentual: 100,
            valor: 800,
            vencimento: "2026-12-29",
            status: "paga",
            dataPagamento: "2026-12-29",
          },
        ],
      }),
      800,
    );
    assert.equal(eventos[0]?.dateKey, "2026-12-29");
    assert.equal(eventos[0]?.paga, true);
  });
});
