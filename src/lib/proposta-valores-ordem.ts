import { ApiError, apiFetch } from "@/lib/api";

export const PROPOSTA_VALOR_CHAVES = [
  "financiamento",
  "mcmv",
  "moraBem",
  "intercaladas",
  "preChaves",
  "posChaves",
  "entrada",
  "fgts",
  "parcelaCaixa",
] as const;

export type PropostaValorChave = (typeof PROPOSTA_VALOR_CHAVES)[number];

export const PROPOSTA_VALOR_ORDEM_PADRAO: PropostaValorChave[] = [
  "financiamento",
  "mcmv",
  "moraBem",
  "intercaladas",
  "preChaves",
  "posChaves",
  "entrada",
  "fgts",
  "parcelaCaixa",
];

export const PROPOSTA_VALOR_LABEL: Record<PropostaValorChave, string> = {
  financiamento: "Financiamento",
  mcmv: "MCMV",
  moraBem: "Morar Bem",
  intercaladas: "Intercaladas",
  preChaves: "Pré-chaves",
  posChaves: "Pós-chaves",
  entrada: "Sinal",
  fgts: "FGTS",
  parcelaCaixa: "Parcela de Financiamento (informativo)",
};

export const INTERCALADAS_TIPOS = [
  "semestrais",
  "trimestrais",
  "anuais",
] as const;

export type IntercaladasTipo = (typeof INTERCALADAS_TIPOS)[number];

export const INTERCALADAS_TIPO_LABEL: Record<IntercaladasTipo, string> = {
  semestrais: "Semestrais",
  trimestrais: "Trimestrais",
  anuais: "Anuais",
};

const LOCAL_KEY = "crm-proposta-valores-ordem";

let ordemAtual: PropostaValorChave[] = [...PROPOSTA_VALOR_ORDEM_PADRAO];

function isLocalhost() {
  if (typeof window === "undefined") return false;
  return (
    window.location.hostname === "localhost" ||
    window.location.hostname === "127.0.0.1"
  );
}

export function normalizarPropostaValoresOrdem(
  raw: unknown,
): PropostaValorChave[] {
  const seen = new Set<PropostaValorChave>();
  const ordem: PropostaValorChave[] = [];
  if (Array.isArray(raw)) {
    for (const item of raw) {
      if (
        typeof item === "string" &&
        (PROPOSTA_VALOR_CHAVES as readonly string[]).includes(item) &&
        !seen.has(item as PropostaValorChave)
      ) {
        const chave = item as PropostaValorChave;
        seen.add(chave);
        ordem.push(chave);
      }
    }
  }
  for (const chave of PROPOSTA_VALOR_ORDEM_PADRAO) {
    if (!seen.has(chave)) ordem.push(chave);
  }
  return ordem;
}

export function getPropostaValoresOrdem() {
  return ordemAtual;
}

export function setPropostaValoresOrdemCache(ordem: unknown) {
  ordemAtual = normalizarPropostaValoresOrdem(ordem);
  return ordemAtual;
}

export function labelIntercaladas(tipo?: string | null) {
  if (
    tipo &&
    (INTERCALADAS_TIPOS as readonly string[]).includes(tipo)
  ) {
    return INTERCALADAS_TIPO_LABEL[tipo as IntercaladasTipo];
  }
  const custom = tipo?.trim();
  if (custom && custom.toLowerCase() !== "intercaladas") return custom;
  return PROPOSTA_VALOR_LABEL.intercaladas;
}

export function labelValorProposta(
  chave: PropostaValorChave,
  intercaladasTipo?: string | null,
) {
  if (chave === "intercaladas") return labelIntercaladas(intercaladasTipo);
  return PROPOSTA_VALOR_LABEL[chave];
}

/** Sinal, MCMV e Morar Bem ganham fundo próprio no plano de pagamento. */
export function ehDestaqueComposicao(chave?: string | null) {
  return chave === "entrada" || chave === "mcmv" || chave === "moraBem";
}

export function valorParcelaCaixa(value: unknown) {
  const n = typeof value === "number" ? value : Number(value);
  return Number.isFinite(n) && n > 0 ? n : 0;
}

function lerOrdemLocal() {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(LOCAL_KEY);
    if (!raw) return null;
    return normalizarPropostaValoresOrdem(JSON.parse(raw));
  } catch {
    return null;
  }
}

function gravarOrdemLocal(ordem: PropostaValorChave[]) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(LOCAL_KEY, JSON.stringify(ordem));
}

export async function carregarPropostaValoresOrdem() {
  try {
    const data = await apiFetch<{ ordem: string[] }>(
      "/tenant/company/proposta-valores-ordem",
    );
    return setPropostaValoresOrdemCache(data.ordem);
  } catch {
    const local = isLocalhost() ? lerOrdemLocal() : null;
    return setPropostaValoresOrdemCache(local ?? PROPOSTA_VALOR_ORDEM_PADRAO);
  }
}

export async function salvarPropostaValoresOrdem(ordem: string[]) {
  const normalizada = normalizarPropostaValoresOrdem(ordem);
  try {
    const data = await apiFetch<{ ordem: string[] }>(
      "/tenant/company/proposta-valores-ordem",
      { method: "PATCH", body: { ordem: normalizada } },
    );
    return setPropostaValoresOrdemCache(data.ordem);
  } catch (err) {
    if (
      isLocalhost() &&
      err instanceof ApiError &&
      (err.status === 404 || err.status === 400)
    ) {
      gravarOrdemLocal(normalizada);
      return setPropostaValoresOrdemCache(normalizada);
    }
    throw err;
  }
}

export function indiceOrdemValor(chave: string) {
  const index = ordemAtual.indexOf(chave as PropostaValorChave);
  return index === -1 ? 99 : index;
}
