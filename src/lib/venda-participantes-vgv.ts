export type ParticipanteVendaForm = {
  userId: string;
  papel: "corretor" | "gerente";
  percentualVgv: string;
};

export type PessoaOpcao = { id: string; name: string };

export function somaPercentuaisVgv(participantes: ParticipanteVendaForm[]) {
  return participantes.reduce((total, item) => {
    const value = Number(String(item.percentualVgv).replace(",", "."));
    return total + (Number.isFinite(value) ? value : 0);
  }, 0);
}

export function vendaComUmaEquipe(participantes: Array<{ papel: string }>) {
  const corretores = participantes.filter((item) => item.papel !== "gerente").length;
  const gerentes = participantes.filter((item) => item.papel === "gerente").length;
  return corretores <= 1 && gerentes <= 1;
}

function dividirPercentual(total: number, quantidade: number) {
  if (quantidade <= 0) return [];
  const partes = Array.from({ length: quantidade }, () =>
    Math.floor((total / quantidade) * 100) / 100,
  );
  const usado = partes.slice(0, -1).reduce((soma, valor) => soma + valor, 0);
  partes[quantidade - 1] = Math.round((total - usado) * 100) / 100;
  return partes;
}

export function percentuaisPadraoVgv(
  participantes: Array<{ papel: "corretor" | "gerente" }>,
) {
  if (participantes.length === 0) return [];
  if (vendaComUmaEquipe(participantes)) {
    return participantes.map(() => 100);
  }
  const corretores = participantes.filter((item) => item.papel === "corretor").length;
  const gerentes = participantes.filter((item) => item.papel === "gerente").length;
  const pool = corretores > 0 && gerentes > 0 ? 50 : 100;
  const fatiasCorretor = dividirPercentual(pool, corretores);
  const fatiasGerente = dividirPercentual(pool, gerentes);
  let indiceCorretor = 0;
  let indiceGerente = 0;
  return participantes.map((item) =>
    item.papel === "gerente"
      ? fatiasGerente[indiceGerente++]
      : fatiasCorretor[indiceCorretor++],
  );
}

export function aplicarPercentuaisPadrao(
  participantes: ParticipanteVendaForm[],
): ParticipanteVendaForm[] {
  const percentuais = percentuaisPadraoVgv(participantes);
  return participantes.map((item, index) => ({
    ...item,
    percentualVgv: String(percentuais[index] ?? ""),
  }));
}

function participantesComPercentualNormalizado(
  participantes: ParticipanteVendaForm[],
) {
  if (!vendaComUmaEquipe(participantes)) return participantes;
  return participantes.map((item) => ({ ...item, percentualVgv: "100" }));
}

export function participantesIniciais(opts: {
  salvos?: Array<{
    userId: string;
    papel: string;
    percentualVgv: number | string;
  }>;
  corretorId?: string | null;
  gerenteId?: string | null;
  isSolo?: boolean;
}): ParticipanteVendaForm[] {
  const salvos = opts.salvos ?? [];
  if (salvos.length > 0) {
    return participantesComPercentualNormalizado(
      salvos.map((item) => ({
        userId: item.userId,
        papel: item.papel === "gerente" ? "gerente" : "corretor",
        percentualVgv: String(item.percentualVgv ?? ""),
      })),
    );
  }
  const atuais: ParticipanteVendaForm[] = [];
  if (opts.corretorId) {
    atuais.push({
      userId: opts.corretorId,
      papel: "corretor",
      percentualVgv: "100",
    });
  }
  if (opts.gerenteId && !opts.isSolo) {
    atuais.push({
      userId: opts.gerenteId,
      papel: "gerente",
      percentualVgv: "100",
    });
  }
  return atuais;
}

export function participantesParaApi(participantes: ParticipanteVendaForm[]) {
  return participantes.map((item) => ({
    userId: item.userId,
    papel: item.papel,
    percentualVgv: Number(String(item.percentualVgv).replace(",", ".")),
  }));
}

export function validarParticipantesForm(participantes: ParticipanteVendaForm[]) {
  if (participantes.length === 0) return "Informe os participantes da venda.";
  const ids = new Set<string>();
  for (const item of participantes) {
    if (!item.userId) return "Selecione todos os participantes.";
    const percentual = Number(String(item.percentualVgv).replace(",", "."));
    if (!Number.isFinite(percentual) || percentual <= 0) {
      return "O percentual de VGV deve ser maior que zero.";
    }
    if (ids.has(item.userId)) {
      return "A mesma pessoa não pode entrar duas vezes na venda.";
    }
    ids.add(item.userId);
  }
  if (vendaComUmaEquipe(participantes)) {
    if (
      participantes.some((item) => {
        const percentual = Number(String(item.percentualVgv).replace(",", "."));
        return Math.abs(percentual - 100) > 0.001;
      })
    ) {
      return "Na mesma equipe, cada participante fica com 100% do VGV.";
    }
    return null;
  }
  if (Math.abs(somaPercentuaisVgv(participantes) - 100) > 0.001) {
    return "Os percentuais de VGV devem somar 100%.";
  }
  return null;
}
