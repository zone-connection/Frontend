import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  leadNoPeriodoFunil,
  listRecorteFunilOptions,
  resolveFunilPeriodo,
  type FunilPeriodoFiltro,
} from "./funil-periodo.ts";

const now = new Date(2026, 11, 23, 15, 0, 0);

function filtro(
  patch: Partial<FunilPeriodoFiltro> & Pick<FunilPeriodoFiltro, "periodo">,
): FunilPeriodoFiltro {
  return {
    recorte: "2026-12",
    data: "",
    de: "",
    ate: "",
    ...patch,
  };
}

describe("resolveFunilPeriodo", () => {
  it("não recorta o funil em todos os períodos", () => {
    assert.equal(resolveFunilPeriodo(filtro({ periodo: "todos" }), now), null);
  });

  it("fecha hoje, ontem e a semana de segunda a domingo", () => {
    assert.deepEqual(resolveFunilPeriodo(filtro({ periodo: "hoje" }), now), {
      de: "2026-12-23",
      ate: "2026-12-23",
    });
    assert.deepEqual(resolveFunilPeriodo(filtro({ periodo: "ontem" }), now), {
      de: "2026-12-22",
      ate: "2026-12-22",
    });
    assert.deepEqual(resolveFunilPeriodo(filtro({ periodo: "semana" }), now), {
      de: "2026-12-21",
      ate: "2026-12-27",
    });
    assert.deepEqual(
      resolveFunilPeriodo(filtro({ periodo: "semana_passada" }), now),
      { de: "2026-12-14", ate: "2026-12-20" },
    );
  });

  it("abre o mês, o trimestre e o ano escolhidos no recorte", () => {
    assert.deepEqual(
      resolveFunilPeriodo(filtro({ periodo: "mes", recorte: "2026-11" }), now),
      { de: "2026-11-01", ate: "2026-11-30" },
    );
    assert.deepEqual(
      resolveFunilPeriodo(
        filtro({ periodo: "trimestre", recorte: "2026-11" }),
        now,
      ),
      { de: "2026-10-01", ate: "2026-12-31" },
    );
    assert.deepEqual(
      resolveFunilPeriodo(filtro({ periodo: "ano", recorte: "2025-08" }), now),
      { de: "2025-01-01", ate: "2025-12-31" },
    );
  });

  it("usa a data específica e inverte o intervalo personalizado", () => {
    assert.deepEqual(
      resolveFunilPeriodo(
        filtro({ periodo: "data", data: "2026-12-20" }),
        now,
      ),
      { de: "2026-12-20", ate: "2026-12-20" },
    );
    assert.deepEqual(
      resolveFunilPeriodo(
        filtro({
          periodo: "personalizado",
          de: "2026-12-20",
          ate: "2026-12-10",
        }),
        now,
      ),
      { de: "2026-12-10", ate: "2026-12-20" },
    );
  });
});

describe("leadNoPeriodoFunil", () => {
  it("mantém o lead cuja chegada cai no intervalo", () => {
    assert.equal(
      leadNoPeriodoFunil("2026-12-20T12:00:00", null, {
        de: "2026-12-20",
        ate: "2026-12-20",
      }),
      true,
    );
    assert.equal(
      leadNoPeriodoFunil("2026-12-19T12:00:00", null, {
        de: "2026-12-20",
        ate: "2026-12-20",
      }),
      false,
    );
  });
});

describe("listRecorteFunilOptions", () => {
  it("inclui o mês atual e meses antigos dos leads", () => {
    const options = listRecorteFunilOptions(
      "mes",
      ["2024-03-10T12:00:00"],
      now,
    );
    assert.equal(options[0]?.value, "2026-12");
    assert.ok(options.some((item) => item.value === "2024-03"));
  });
});
