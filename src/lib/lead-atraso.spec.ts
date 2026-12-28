import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  isEtapaAnalise,
  leadSaiDoAtraso,
  slugsAPartirDeAnalise,
  slugsSemAtraso,
} from "./lead-atraso.ts";

const etapas = [
  { slug: "novo", label: "Novo lead", papel: null, sortOrder: 0 },
  { slug: "qualificacao", label: "Qualificação", papel: null, sortOrder: 2 },
  { slug: "em-analise", label: "Em análise", papel: null, sortOrder: 3 },
  { slug: "negociacao", label: "Negociação", papel: "proposta", sortOrder: 7 },
  { slug: "ganho-venda", label: "Ganho / Venda", papel: null, sortOrder: 9 },
  { slug: "perdido", label: "Perdido", papel: null, sortOrder: 10 },
];

describe("slugsAPartirDeAnalise", () => {
  it("reconhece análise pelo slug mesmo sem papel gravado", () => {
    assert.equal(isEtapaAnalise(etapas[2]!), true);
    assert.deepEqual(slugsAPartirDeAnalise(etapas), [
      "em-analise",
      "negociacao",
      "ganho-venda",
      "perdido",
    ]);
  });

  it("pré-análise ainda entra em atraso", () => {
    const comPre = [
      { slug: "pre-analise", label: "Pré-análise", papel: null, sortOrder: 1 },
      ...etapas,
    ];
    assert.equal(slugsAPartirDeAnalise(comPre).includes("pre-analise"), false);
  });
});

describe("leadSaiDoAtraso", () => {
  it("tira do atraso o lead em análise e na negociação", () => {
    assert.equal(
      leadSaiDoAtraso({ stage: "em-analise", etapas }),
      true,
    );
    assert.equal(
      leadSaiDoAtraso({ stage: "negociacao", etapas }),
      true,
    );
  });

  it("lead parado antes da análise continua elegível", () => {
    assert.equal(leadSaiDoAtraso({ stage: "novo", etapas }), false);
    assert.equal(leadSaiDoAtraso({ stage: "qualificacao", etapas }), false);
  });

  it("lead aprovado sai do atraso mesmo na etapa inicial", () => {
    assert.equal(
      leadSaiDoAtraso({ stage: "novo", etapas, aprovado: true }),
      true,
    );
  });

  it("lead com agendamento aberto sai do atraso", () => {
    assert.equal(
      leadSaiDoAtraso({ stage: "novo", etapas, temAgendamento: true }),
      true,
    );
  });

  it("venda e perdido também ficam fora", () => {
    assert.equal(slugsSemAtraso(etapas).includes("ganho-venda"), true);
    assert.equal(slugsSemAtraso(etapas).includes("perdido"), true);
  });
});
