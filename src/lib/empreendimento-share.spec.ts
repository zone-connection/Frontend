import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  empreendimentoEmailShareUrl,
  empreendimentoShareText,
  empreendimentoShareUrl,
  empreendimentoWhatsAppShareUrl,
  slugifyCorretorPublico,
} from "./empreendimentos-api";

describe("compartilhamento do empreendimento", () => {
  it("coloca o nome do corretor no link", () => {
    assert.equal(
      slugifyCorretorPublico("Maria Souza", "USR04"),
      "maria-souza-usr04",
    );
    const url = empreendimentoShareUrl("open-haus-negocios-imobiliarios", "Aflitos Smart Home", {
      name: "Maria Souza",
      codigo: "USR04",
    });
    assert.match(
      url,
      /\/publico\/empreendimento\/open-haus-negocios-imobiliarios\/maria-souza-usr04\/aflitos-smart-home$/,
    );
  });

  it("usa o nome de quem compartilhou no texto", () => {
    const text = empreendimentoShareText(
      "Aflitos Smart Home",
      "Maria Souza",
      "open-haus-negocios-imobiliarios",
      { name: "Maria Souza", codigo: "USR04" },
    );
    assert.match(text, /^Aflitos Smart Home \| Maria Souza - /);
    assert.equal(text.includes("Open Haus"), false);
  });

  it("monta WhatsApp e e-mail com o mesmo texto", () => {
    const text = "Aflitos Smart Home | Maria Souza - https://exemplo.com/imovel";
    assert.equal(
      empreendimentoWhatsAppShareUrl(text),
      `https://wa.me/?text=${encodeURIComponent(text)}`,
    );
    assert.equal(
      empreendimentoEmailShareUrl("Aflitos Smart Home", text),
      `mailto:?subject=${encodeURIComponent("Aflitos Smart Home")}&body=${encodeURIComponent(text)}`,
    );
  });
});
