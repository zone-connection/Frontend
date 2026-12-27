export const MAX_PARCELAS_COMISSAO = 60;

function roundMoney(value: number) {
  return Math.round(value * 100) / 100;
}

function roundPercent(value: number) {
  return Math.round(value * 10000) / 10000;
}

export function percentuaisIguaisParcelas(quantidade: number): string[] {
  const qtd = Math.max(1, Math.floor(quantidade) || 1);
  if (qtd === 1) return ["100"];
  const base = Math.floor(10000 / qtd) / 100;
  const percentuais = Array.from({ length: qtd }, () => base);
  const somaParcial = roundPercent(base * (qtd - 1));
  percentuais[qtd - 1] = roundPercent(100 - somaParcial);
  return percentuais.map((value) => String(value));
}

export function valoresDasParcelas(total: number, percentuais: number[]) {
  if (percentuais.length === 0) return [];
  const valores = percentuais.map((percentual) =>
    roundMoney((total * percentual) / 100),
  );
  const somaAnterior = valores
    .slice(0, -1)
    .reduce((acc, valor) => roundMoney(acc + valor), 0);
  valores[valores.length - 1] = roundMoney(total - somaAnterior);
  return valores;
}

export function quantidadeParcelasNumero(value: string) {
  const parsed = Number(String(value).replace(",", "."));
  if (!Number.isFinite(parsed)) return 1;
  return Math.min(MAX_PARCELAS_COMISSAO, Math.max(1, Math.floor(parsed)));
}

export function addMonthsIsoDate(iso: string, months: number) {
  const [y, m, d] = iso.slice(0, 10).split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1 + months, d));
  const yy = dt.getUTCFullYear();
  const mm = String(dt.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(dt.getUTCDate()).padStart(2, "0");
  return `${yy}-${mm}-${dd}`;
}

export function vencimentoPadraoParcela(
  baseIso: string | null | undefined,
  index: number,
) {
  if (!baseIso) return "";
  return addMonthsIsoDate(baseIso.slice(0, 10), index);
}

export function validarParcelasRecebimento(
  quantidade: number,
  percentuais: number[],
): string | null {
  if (!Number.isInteger(quantidade) || quantidade < 1) {
    return "Informe a quantidade de parcelas.";
  }
  if (quantidade > MAX_PARCELAS_COMISSAO) {
    return `A comissão pode ser recebida em no máximo ${MAX_PARCELAS_COMISSAO} parcelas.`;
  }
  if (quantidade === 1) return null;
  if (percentuais.length !== quantidade) {
    return "Informe o percentual de cada parcela do recebimento.";
  }
  if (
    percentuais.some(
      (percentual) =>
        !Number.isFinite(percentual) || percentual <= 0 || percentual > 100,
    )
  ) {
    return "Cada parcela precisa ter um percentual maior que 0 e até 100.";
  }
  const soma = percentuais.reduce((acc, percentual) => acc + percentual, 0);
  if (Math.abs(soma - 100) > 0.0001) {
    return "Os percentuais das parcelas devem somar exatamente 100%.";
  }
  return null;
}
