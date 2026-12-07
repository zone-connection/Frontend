import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import {
  despesaNaturezaLabel,
  formatDate,
  statusLabel,
  tituloInadimplente,
  type TituloFinanceiro,
} from "@/lib/financeiro-mock";

/** Sócios da operação Zone Connection. Os 60% do líquido são divididos em partes iguais. */
const SOCIOS = ["Alexandre", "Eduardo", "Priscilla"] as const;

const PCT_SOCIOS = 60;
const PCT_EMPRESA = 40;

const MESES = [
  "Janeiro",
  "Fevereiro",
  "Março",
  "Abril",
  "Maio",
  "Junho",
  "Julho",
  "Agosto",
  "Setembro",
  "Outubro",
  "Novembro",
  "Dezembro",
] as const;

const INK: [number, number, number] = [11, 49, 72];
const MUTED: [number, number, number] = [92, 107, 118];
const HEAD: [number, number, number] = [7, 49, 72];
const TOTAL_BG: [number, number, number] = [243, 250, 253];

function toCents(value: number) {
  return Math.round((Number.isFinite(value) ? value : 0) * 100);
}

function fromCents(cents: number) {
  return cents / 100;
}

function pdfMoney(cents: number) {
  const negative = cents < 0;
  const formatted = Math.abs(fromCents(cents)).toLocaleString("pt-BR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return `${negative ? "-" : ""}R$ ${formatted}`;
}

function competencia(ano: number, mes: number) {
  return `${ano}-${String(mes).padStart(2, "0")}`;
}

function noMes(titulo: TituloFinanceiro, ano: number, mes: number) {
  return String(titulo.vencimento ?? "").slice(0, 7) === competencia(ano, mes);
}

function selecionarTitulos(
  titulos: TituloFinanceiro[],
  ano: number,
  mes: number,
  incluirInadimplencias: boolean,
) {
  return titulos
    .filter((titulo) => {
      const doMes = noMes(titulo, ano, mes);
      const inadimplente = tituloInadimplente(titulo);
      if (incluirInadimplencias) return doMes || inadimplente;
      return doMes && !inadimplente;
    })
    .sort(ordenar);
}

function entraNoResultado(titulo: TituloFinanceiro) {
  return titulo.status !== "cancelado";
}

function descricaoLinha(titulo: TituloFinanceiro) {
  const base = titulo.descricao?.trim() || "—";
  const parcela = titulo.parcela?.trim();
  if (!parcela || base.includes(parcela)) return base;
  return `${base} ${parcela}`;
}

function condicaoLinha(titulo: TituloFinanceiro) {
  if (titulo.status === "cancelado") return "Cancelado";
  const forma = titulo.formaPagamento?.trim();
  const status = tituloInadimplente(titulo)
    ? "Atrasado"
    : statusLabel(titulo.status);
  return forma ? `${forma} - ${status}` : status;
}

function ordenar(a: TituloFinanceiro, b: TituloFinanceiro) {
  return (
    String(a.vencimento).localeCompare(String(b.vencimento)) ||
    descricaoLinha(a).localeCompare(descricaoLinha(b), "pt-BR")
  );
}

export type ApuracaoMes = {
  entradasCents: number;
  despesasCents: number;
  liquidoCents: number;
  empresaCents: number;
  sociosTotalCents: number;
  socios: { nome: string; cents: number }[];
};

/** 60% do líquido para os sócios (33,33% para cada) e 40% para a empresa. */
export function apurarResultadoMes(
  entradas: number,
  despesas: number,
): ApuracaoMes {
  const entradasCents = toCents(entradas);
  const despesasCents = toCents(despesas);
  const liquidoCents = entradasCents - despesasCents;
  const empresaCents = Math.round((liquidoCents * PCT_EMPRESA) / 100);
  const sociosTotalCents = liquidoCents - empresaCents;
  const base = Math.trunc(sociosTotalCents / SOCIOS.length);
  let resto = sociosTotalCents - base * SOCIOS.length;
  const socios = SOCIOS.map((nome) => {
    let extra = 0;
    if (resto > 0) {
      extra = 1;
      resto -= 1;
    } else if (resto < 0) {
      extra = -1;
      resto += 1;
    }
    return { nome, cents: base + extra };
  });
  return {
    entradasCents,
    despesasCents,
    liquidoCents,
    empresaCents,
    sociosTotalCents,
    socios,
  };
}

function finalY(doc: jsPDF, fallback: number) {
  const last = (doc as jsPDF & { lastAutoTable?: { finalY: number } })
    .lastAutoTable;
  return last?.finalY ?? fallback;
}

function sectionTitle(doc: jsPDF, y: number, title: string) {
  let top = y;
  if (top > 262) {
    doc.addPage();
    top = 16;
  }
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.setTextColor(...INK);
  doc.text(title, 14, top);
  return top + 4;
}

function moneyTable(
  doc: jsPDF,
  y: number,
  head: string[],
  body: string[][],
  columnStyles?: Record<
    number,
    { halign?: "left" | "right"; cellWidth?: number }
  >,
  emphasizeLast = false,
) {
  autoTable(doc, {
    startY: y,
    margin: { left: 14, right: 14 },
    head: [head],
    body,
    styles: {
      fontSize: 8,
      cellPadding: 2.2,
      textColor: INK,
      lineColor: [226, 232, 236],
      lineWidth: 0.1,
    },
    headStyles: {
      fillColor: HEAD,
      textColor: [255, 255, 255],
      fontStyle: "bold",
    },
    columnStyles,
    didParseCell: (data) => {
      if (
        emphasizeLast &&
        data.section === "body" &&
        data.row.index === body.length - 1
      ) {
        data.cell.styles.fontStyle = "bold";
        data.cell.styles.fillColor = TOTAL_BG;
      }
    },
  });
  return finalY(doc, y) + 8;
}

export function downloadResumoFinanceiroMes(input: {
  ano: number;
  mes: number;
  incluirInadimplencias: boolean;
  entradas: TituloFinanceiro[];
  despesas: TituloFinanceiro[];
}) {
  const entradas = selecionarTitulos(
    input.entradas,
    input.ano,
    input.mes,
    input.incluirInadimplencias,
  );
  const despesas = selecionarTitulos(
    input.despesas.filter((titulo) => !titulo.comissaoId),
    input.ano,
    input.mes,
    input.incluirInadimplencias,
  );

  const totalEntradas = entradas
    .filter(entraNoResultado)
    .reduce((sum, titulo) => sum + titulo.valor, 0);
  const totalDespesas = despesas
    .filter(entraNoResultado)
    .reduce((sum, titulo) => sum + titulo.valor, 0);
  const apuracao = apurarResultadoMes(totalEntradas, totalDespesas);
  const mesLabel = MESES[input.mes - 1] ?? String(input.mes);
  const hoje = new Date().toLocaleDateString("pt-BR");
  const sociosIguais = apuracao.socios.every(
    (socio) => socio.cents === apuracao.socios[0]?.cents,
  );

  const doc = new jsPDF({ unit: "mm", format: "a4" });
  doc.setFillColor(...HEAD);
  doc.rect(0, 0, 210, 28, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(15);
  doc.text("RELATÓRIO FINANCEIRO - ZONE CONNECTION", 14, 12);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.text(
    `${mesLabel}/${input.ano} - ${hoje} - ${input.incluirInadimplencias ? "com inadimplências" : "sem inadimplências"}`,
    14,
    20,
  );

  let y = 38;
  y = sectionTitle(doc, y, "1. Resumo financeiro");
  const resumo: string[][] = [
    ["Total de entradas", pdfMoney(apuracao.entradasCents)],
    ["Total de despesas", pdfMoney(apuracao.despesasCents)],
    ["Resultado do mês", pdfMoney(apuracao.liquidoCents)],
    [
      "Total de distribuição para sócios (60%)",
      pdfMoney(apuracao.sociosTotalCents),
    ],
  ];
  if (sociosIguais) {
    resumo.push([
      "Lucro para cada sócio",
      pdfMoney(apuracao.socios[0]?.cents ?? 0),
    ]);
  } else {
    for (const socio of apuracao.socios) {
      resumo.push([`Lucro de ${socio.nome}`, pdfMoney(socio.cents)]);
    }
  }
  resumo.push([
    "Lucro para a empresa (40%)",
    pdfMoney(apuracao.empresaCents),
  ]);
  y = moneyTable(doc, y, ["Indicador", "Valor"], resumo, {
    1: { halign: "right", cellWidth: 42 },
  });

  y = sectionTitle(doc, y, "2. Entradas do mês");
  const entradasBody = entradas.map((titulo) => [
    formatDate(titulo.vencimento),
    titulo.parceiro?.trim() || "—",
    descricaoLinha(titulo),
    formatDate(titulo.dataPagamento ?? ""),
    pdfMoney(toCents(titulo.valor)),
    condicaoLinha(titulo),
  ]);
  entradasBody.push([
    "",
    "",
    "Total de entradas no mês",
    "",
    pdfMoney(apuracao.entradasCents),
    "",
  ]);
  y = moneyTable(
    doc,
    y,
    ["Data", "Cliente", "Descrição", "Recebimento", "Valor", "Condição"],
    entradasBody,
    { 4: { halign: "right", cellWidth: 28 } },
    true,
  );
  if (entradas.some((titulo) => titulo.status === "cancelado")) {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(...MUTED);
    doc.text(
      "Cancelados aparecem na lista e não entram no total nem no líquido.",
      14,
      y - 4,
    );
    y += 2;
  }

  y = sectionTitle(doc, y, "3. Gastos e despesas");
  const despesasBody = despesas.map((titulo) => [
    formatDate(titulo.vencimento),
    descricaoLinha(titulo),
    titulo.centro?.trim() || titulo.categoria?.trim() || "—",
    formatDate(titulo.dataPagamento ?? ""),
    pdfMoney(toCents(titulo.valor)),
    condicaoLinha(titulo),
    despesaNaturezaLabel(titulo.natureza) ?? "—",
  ]);
  despesasBody.push([
    "",
    "Total de gastos no mês",
    "",
    "",
    pdfMoney(apuracao.despesasCents),
    "",
    "",
  ]);
  y = moneyTable(
    doc,
    y,
    [
      "Data",
      "Descrição",
      "Categoria",
      "Pagamento",
      "Valor",
      "Condição",
      "Fixa/Variável",
    ],
    despesasBody,
    { 4: { halign: "right", cellWidth: 24 } },
    true,
  );
  if (despesas.some((titulo) => titulo.status === "cancelado")) {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(...MUTED);
    doc.text(
      "Cancelados aparecem na lista e não entram no total nem no líquido.",
      14,
      y - 4,
    );
    y += 2;
  }

  y = sectionTitle(doc, y, "4. Apuração dos sócios");
  if (y > 230) {
    doc.addPage();
    y = 16;
  }
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(...INK);
  const regra = doc.splitTextToSize(
    input.incluirInadimplencias
      ? "Considerando a regra de 60% para os sócios e 40% para a empresa, esses valores são distribuídos a partir do valor líquido do mês, com as inadimplências em aberto, inclusive as vencidas em outros meses. O valor dos sócios é dividido igualmente, 33,33% para cada."
      : "Considerando a regra de 60% para os sócios e 40% para a empresa, esses valores são distribuídos a partir do valor líquido do mês, sem as inadimplências. O valor dos sócios é dividido igualmente, 33,33% para cada.",
    182,
  );
  doc.text(regra, 14, y);
  y += regra.length * 4.4 + 4;
  doc.setFont("helvetica", "bold");
  doc.text(`Entradas: ${pdfMoney(apuracao.entradasCents)}`, 14, y);
  y += 5;
  doc.text(`Despesas: ${pdfMoney(apuracao.despesasCents)}`, 14, y);
  y += 7;
  doc.setFont("helvetica", "bold");
  doc.text("Valor líquido", 14, y);
  y += 5;
  doc.setFont("helvetica", "normal");
  doc.text("Entradas - despesas = valor líquido", 14, y);
  y += 5;
  doc.setFont("helvetica", "bold");
  doc.text(
    `${pdfMoney(apuracao.entradasCents)} - ${pdfMoney(apuracao.despesasCents)} = ${pdfMoney(apuracao.liquidoCents)}`,
    14,
    y,
  );
  y += 6;

  const pctSocio = (100 / SOCIOS.length).toLocaleString("pt-BR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  const destino: string[][] = [
    [
      "Caixa da empresa",
      `${PCT_EMPRESA}%`,
      pdfMoney(apuracao.empresaCents),
    ],
    ...apuracao.socios.map((socio) => [
      socio.nome,
      `${pctSocio}%`,
      pdfMoney(socio.cents),
    ]),
    [
      "Total distribuído para sócios",
      `${PCT_SOCIOS}%`,
      pdfMoney(apuracao.sociosTotalCents),
    ],
  ];
  if (y + 8 + destino.length * 8 > 280) {
    doc.addPage();
    y = 16;
  }
  moneyTable(
    doc,
    y,
    ["Destinação", "Percentual", "Valor"],
    destino,
    {
      1: { halign: "right", cellWidth: 28 },
      2: { halign: "right", cellWidth: 36 },
    },
    true,
  );

  const pages = doc.getNumberOfPages();
  for (let page = 1; page <= pages; page += 1) {
    doc.setPage(page);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(...MUTED);
    doc.text(`Zone Connection · ${page}/${pages}`, 14, 290);
  }

  doc.save(
    `relatorio-financeiro-zone-connection-${competencia(input.ano, input.mes)}-${input.incluirInadimplencias ? "com" : "sem"}-inadimplencias.pdf`,
  );
}
