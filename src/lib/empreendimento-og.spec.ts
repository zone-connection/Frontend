import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  applyEmpreendimentoOg,
  empreendimentoPublicApiPath,
} from "./empreendimento-og.ts";

describe("prévia do empreendimento", () => {
  it("lê o link com o nome do corretor", () => {
    assert.equal(
      empreendimentoPublicApiPath(
        "/publico/empreendimento/open-haus/maria-souza-usr04/aflitos-smart-home",
      ),
      "/api/publico/empreendimentos/open-haus/maria-souza-usr04/aflitos-smart-home",
    );
  });

  it("coloca a capa na prévia", () => {
    const html = `<html><head><title>Zone</title><meta property="og:image" content="https://www.zoneconnection.com.br/og-default.png"/><meta property="og:image:type" content="image/png"/></head></html>`;
    const next = applyEmpreendimentoOg(
      html,
      {
        nome: "Aflitos Smart Home",
        cidade: "Recife",
        imagens: ["https://cdn.exemplo.com/capa.jpg"],
        compartilhador: { nome: "Maria Souza" },
      },
      "https://www.zoneconnection.com.br/publico/empreendimento/open-haus/maria-souza-usr04/aflitos-smart-home",
    );
    assert.match(next, /<title>Aflitos Smart Home \| Maria Souza<\/title>/);
    assert.match(next, /property="og:image" content="https:\/\/cdn.exemplo.com\/capa.jpg"/);
    assert.equal(next.includes("og-default.png"), false);
    assert.equal(next.includes("og:image:type"), false);
  });
});
