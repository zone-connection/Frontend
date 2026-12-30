import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  participantesIniciais,
  percentuaisPadraoVgv,
  validarParticipantesForm,
} from "../lib/venda-participantes-vgv.ts";

describe("rateio de VGV da venda", () => {
  it("mantém 100% para corretor e gerente da mesma equipe", () => {
    assert.deepEqual(
      percentuaisPadraoVgv([{ papel: "corretor" }, { papel: "gerente" }]),
      [100, 100],
    );
    assert.deepEqual(
      participantesIniciais({
        corretorId: "c1",
        gerenteId: "g1",
      }).map((item) => item.percentualVgv),
      ["100", "100"],
    );
  });

  it("divide o VGV entre as equipes", () => {
    assert.deepEqual(
      percentuaisPadraoVgv([
        { papel: "corretor" },
        { papel: "gerente" },
        { papel: "corretor" },
        { papel: "gerente" },
      ]),
      [25, 25, 25, 25],
    );
  });

  it("deixa 50% com o corretor e 25% para cada gerente", () => {
    assert.deepEqual(
      percentuaisPadraoVgv([
        { papel: "corretor" },
        { papel: "gerente" },
        { papel: "gerente" },
      ]),
      [50, 25, 25],
    );
  });

  it("normaliza o rateio antigo de 50% na mesma equipe", () => {
    assert.deepEqual(
      participantesIniciais({
        salvos: [
          { userId: "c1", papel: "corretor", percentualVgv: 50 },
          { userId: "g1", papel: "gerente", percentualVgv: 50 },
        ],
      }).map((item) => item.percentualVgv),
      ["100", "100"],
    );
  });

  it("aceita a mesma equipe com 100%", () => {
    assert.equal(
      validarParticipantesForm([
        { userId: "c1", papel: "corretor", percentualVgv: "100" },
        { userId: "g1", papel: "gerente", percentualVgv: "100" },
      ]),
      null,
    );
  });
});
