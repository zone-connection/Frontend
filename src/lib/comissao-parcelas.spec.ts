import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  percentuaisIguaisParcelas,
  validarParcelasRecebimento,
  valoresDasParcelas,
} from "./comissao-parcelas.ts";

describe("parcelas de recebimento da comissão", () => {
  it("calcula as parcelas sobre a comissão total", () => {
    assert.deepEqual(valoresDasParcelas(20000, [60, 40]), [12000, 8000]);
  });

  it("fecha 100% quando a divisão não é exata", () => {
    assert.deepEqual(percentuaisIguaisParcelas(3), ["33.33", "33.33", "33.34"]);
  });

  it("aceita uma parcela e recusa soma incompleta", () => {
    assert.equal(validarParcelasRecebimento(1, [100]), null);
    assert.equal(
      validarParcelasRecebimento(2, [60, 30]),
      "Os percentuais das parcelas devem somar exatamente 100%.",
    );
  });
});
