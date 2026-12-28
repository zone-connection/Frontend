export type EtapaAtrasoInput = {
  slug: string;
  label: string;
  papel?: string | null;
  sortOrder: number;
};

function foldEtapaNome(value: string | null | undefined) {
  return (value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase();
}

function nomeEtapa(etapa: Pick<EtapaAtrasoInput, "label" | "slug">) {
  return `${foldEtapaNome(etapa.label)} ${foldEtapaNome(etapa.slug)}`;
}

/** Pré-análise fica antes da análise e ainda pode atrasar. */
export function isEtapaPreAnalise(
  etapa: Pick<EtapaAtrasoInput, "label" | "slug">,
): boolean {
  return /pre[\s-]?analise/.test(nomeEtapa(etapa));
}

export function isEtapaAnalise(etapa: EtapaAtrasoInput): boolean {
  if (isEtapaPreAnalise(etapa)) return false;
  if (etapa.papel === "analise") return true;
  return /analise/.test(nomeEtapa(etapa));
}

export function isEtapaAtrasoTerminal(etapa: EtapaAtrasoInput): boolean {
  if (
    etapa.papel === "venda" ||
    etapa.papel === "captado" ||
    etapa.papel === "perdido"
  ) {
    return true;
  }
  const nome = foldEtapaNome(etapa.label);
  const id = foldEtapaNome(etapa.slug);
  if (
    nome === "venda" ||
    nome === "vendido" ||
    nome === "vendida" ||
    nome === "ganho / venda" ||
    id === "venda" ||
    id === "vendido" ||
    id === "vendida" ||
    id === "ganho-venda" ||
    id === "imovel-captado" ||
    id === "captado"
  ) {
    return true;
  }
  return /perdid|perda/.test(nome) || /perdid|perda/.test(id);
}

/**
 * Etapa de análise e todas as posteriores no funil.
 * Sem etapa de análise, cai no papel/nome de análise.
 */
export function slugsAPartirDeAnalise(
  etapas: readonly EtapaAtrasoInput[],
): string[] {
  const analises = etapas.filter(isEtapaAnalise);
  if (analises.length === 0) {
    return etapas.filter(isEtapaAnalise).map((etapa) => etapa.slug);
  }
  const inicio = Math.min(...analises.map((etapa) => etapa.sortOrder));
  return etapas
    .filter((etapa) => etapa.sortOrder >= inicio)
    .map((etapa) => etapa.slug);
}

export function slugsPapelAprovado(
  etapas: readonly EtapaAtrasoInput[],
): string[] {
  return etapas
    .filter((etapa) => {
      if (etapa.papel === "aprovado") return true;
      const nome = foldEtapaNome(etapa.label);
      const id = foldEtapaNome(etapa.slug);
      return nome.startsWith("aprov") || id.startsWith("aprov");
    })
    .map((etapa) => etapa.slug);
}

export function slugsSemAtraso(etapas: readonly EtapaAtrasoInput[]): string[] {
  return [
    ...new Set([
      ...etapas.filter(isEtapaAtrasoTerminal).map((etapa) => etapa.slug),
      ...slugsAPartirDeAnalise(etapas),
      ...slugsPapelAprovado(etapas),
    ]),
  ];
}

export function isStatusAprovadoLead(
  status1: string | null | undefined,
  analiseStatus?: string | null,
): boolean {
  if (analiseStatus === "aprovado") return true;
  const raw = foldEtapaNome(status1);
  return raw.startsWith("aprov");
}

export function leadSaiDoAtraso(input: {
  stage: string;
  etapas: readonly EtapaAtrasoInput[];
  aprovado?: boolean;
  temAgendamento?: boolean;
}): boolean {
  if (slugsSemAtraso(input.etapas).includes(input.stage)) return true;
  if (input.aprovado) return true;
  if (input.temAgendamento) return true;
  return false;
}

export function etapasDoFunilParaAtraso(
  etapas: ReadonlyArray<{
    slug?: string | null;
    id?: string;
    label?: string;
    name?: string;
    papel?: string | null;
    sortOrder?: number;
    active?: boolean;
  }>,
): EtapaAtrasoInput[] {
  return etapas
    .filter((etapa) => etapa.active !== false)
    .map((etapa, index) => ({
      slug: etapa.slug || etapa.id || "",
      label: etapa.label || etapa.name || etapa.slug || etapa.id || "",
      papel: etapa.papel ?? null,
      sortOrder: etapa.sortOrder ?? index,
    }))
    .filter((etapa) => etapa.slug);
}
