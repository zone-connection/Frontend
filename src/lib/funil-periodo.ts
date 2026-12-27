export type FunilPeriodo =
  | "todos"
  | "hoje"
  | "ontem"
  | "semana"
  | "semana_passada"
  | "7d"
  | "30d"
  | "mes"
  | "bimestre"
  | "trimestre"
  | "semestre"
  | "ano"
  | "data"
  | "personalizado";

export type FunilPeriodoFiltro = {
  periodo: FunilPeriodo;
  recorte: string;
  data: string;
  de: string;
  ate: string;
};

export type FunilPeriodoIntervalo = {
  de: string;
  ate: string;
};

export const FUNIL_PERIODO_OPTIONS: { value: FunilPeriodo; label: string }[] = [
  { value: "todos", label: "Todos os períodos" },
  { value: "hoje", label: "Hoje" },
  { value: "ontem", label: "Ontem" },
  { value: "semana", label: "Esta semana" },
  { value: "semana_passada", label: "Semana passada" },
  { value: "7d", label: "Últimos 7 dias" },
  { value: "30d", label: "Últimos 30 dias" },
  { value: "mes", label: "Mês" },
  { value: "bimestre", label: "Bimestre" },
  { value: "trimestre", label: "Trimestre" },
  { value: "semestre", label: "Semestre" },
  { value: "ano", label: "Ano" },
  { value: "data", label: "Data específica" },
  { value: "personalizado", label: "Personalizado" },
];

const PERIODO_SPAN_MESES: Partial<Record<FunilPeriodo, number>> = {
  mes: 1,
  bimestre: 2,
  trimestre: 3,
  semestre: 6,
  ano: 12,
};

const MESES_CURTOS = [
  "jan",
  "fev",
  "mar",
  "abr",
  "mai",
  "jun",
  "jul",
  "ago",
  "set",
  "out",
  "nov",
  "dez",
] as const;

export const FUNIL_PERIODO_RECORTE_LABEL: Partial<Record<FunilPeriodo, string>> = {
  mes: "Mês",
  bimestre: "Bimestre",
  trimestre: "Trimestre",
  semestre: "Semestre",
  ano: "Ano",
};

export function periodoFunilVazio(): FunilPeriodoFiltro {
  return {
    periodo: "todos",
    recorte: currentYearMonth(),
    data: "",
    de: "",
    ate: "",
  };
}

export function isRecorteFunilPeriodo(periodo: FunilPeriodo): boolean {
  return PERIODO_SPAN_MESES[periodo] != null;
}

export function pad2(n: number) {
  return String(n).padStart(2, "0");
}

export function toIsoDay(d: Date) {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

export function currentYearMonth(now = new Date()) {
  return `${now.getFullYear()}-${pad2(now.getMonth() + 1)}`;
}

export function diaLocal(iso: string | null | undefined) {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso.slice(0, 10);
  return toIsoDay(d);
}

function snapMonth(month: number, span: number) {
  return Math.floor((month - 1) / span) * span + 1;
}

export function snapYearMonth(ym: string, periodo: FunilPeriodo): string {
  const span = PERIODO_SPAN_MESES[periodo];
  if (!span) return ym;
  const [y, m] = ym.split("-").map(Number);
  const year = y || new Date().getFullYear();
  const start = snapMonth(m || 1, span);
  return `${year}-${pad2(start)}`;
}

function formatMesLabel(ym: string): string {
  const [y, m] = ym.split("-").map(Number);
  if (!y || !m) return ym;
  const label = new Date(y, m - 1, 1).toLocaleDateString("pt-BR", {
    month: "long",
    year: "numeric",
  });
  return label.charAt(0).toUpperCase() + label.slice(1);
}

export function formatRecorteFunilLabel(periodo: FunilPeriodo, ym: string): string {
  const [y, m] = ym.split("-").map(Number);
  const year = y || new Date().getFullYear();
  const span = PERIODO_SPAN_MESES[periodo] ?? 1;
  const start = snapMonth(m || 1, span);
  if (periodo === "ano") return String(year);
  if (periodo === "mes") return formatMesLabel(`${year}-${pad2(start)}`);
  const end = start + span - 1;
  const idx = Math.floor((start - 1) / span) + 1;
  const noun =
    periodo === "bimestre"
      ? "bimestre"
      : periodo === "trimestre"
        ? "trimestre"
        : "semestre";
  return `${idx}º ${noun} (${MESES_CURTOS[start - 1]}–${MESES_CURTOS[end - 1]}) ${year}`;
}

export function listRecorteFunilOptions(
  periodo: FunilPeriodo,
  createdAts: Array<string | null | undefined>,
  now = new Date(),
): { value: string; label: string }[] {
  const span = PERIODO_SPAN_MESES[periodo] ?? 1;
  const set = new Set<string>();
  let year = now.getFullYear();
  let month = snapMonth(now.getMonth() + 1, span);
  const steps = Math.max(8, Math.ceil(24 / span));
  for (let i = 0; i < steps; i++) {
    set.add(`${year}-${pad2(month)}`);
    month -= span;
    while (month < 1) {
      month += 12;
      year -= 1;
    }
  }
  for (const createdAt of createdAts) {
    const day = diaLocal(createdAt);
    if (day.length < 7) continue;
    const y = Number(day.slice(0, 4));
    const m = Number(day.slice(5, 7));
    if (!y || !m) continue;
    set.add(`${y}-${pad2(snapMonth(m, span))}`);
  }
  return [...set]
    .sort((a, b) => b.localeCompare(a))
    .map((value) => ({
      value,
      label: formatRecorteFunilLabel(periodo, value),
    }));
}

function startOfWeek(day: Date) {
  const start = new Date(day);
  const offset = start.getDay() === 0 ? -6 : 1 - start.getDay();
  start.setDate(start.getDate() + offset);
  return start;
}

export function resolveFunilPeriodo(
  filtro: FunilPeriodoFiltro,
  now = new Date(),
): FunilPeriodoIntervalo | null {
  const today = new Date(now);
  today.setHours(12, 0, 0, 0);
  const { periodo } = filtro;

  if (periodo === "todos") return null;

  if (periodo === "hoje") {
    const day = toIsoDay(today);
    return { de: day, ate: day };
  }

  if (periodo === "ontem") {
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    const day = toIsoDay(yesterday);
    return { de: day, ate: day };
  }

  if (periodo === "semana" || periodo === "semana_passada") {
    const start = startOfWeek(today);
    if (periodo === "semana_passada") start.setDate(start.getDate() - 7);
    const end = new Date(start);
    end.setDate(start.getDate() + 6);
    return { de: toIsoDay(start), ate: toIsoDay(end) };
  }

  if (periodo === "7d" || periodo === "30d") {
    const from = new Date(today);
    from.setDate(from.getDate() - (periodo === "7d" ? 6 : 29));
    return { de: toIsoDay(from), ate: toIsoDay(today) };
  }

  if (periodo === "data") {
    if (!filtro.data) return null;
    return { de: filtro.data, ate: filtro.data };
  }

  if (periodo === "personalizado") {
    if (!filtro.de && !filtro.ate) return null;
    const de = filtro.de || filtro.ate;
    const ate = filtro.ate || filtro.de;
    return de <= ate ? { de, ate } : { de: ate, ate: de };
  }

  const span = PERIODO_SPAN_MESES[periodo] ?? 1;
  const [y, m] = snapYearMonth(filtro.recorte || currentYearMonth(today), periodo)
    .split("-")
    .map(Number);
  const year = y || today.getFullYear();
  const month = m || today.getMonth() + 1;
  const from = new Date(year, month - 1, 1, 12);
  const to = new Date(year, month - 1 + span, 0, 12);
  return { de: toIsoDay(from), ate: toIsoDay(to) };
}

export function leadNoPeriodoFunil(
  createdAt: string | null | undefined,
  updatedAtIso: string | null | undefined,
  intervalo: FunilPeriodoIntervalo | null,
) {
  if (!intervalo) return true;
  const day = diaLocal(createdAt) || diaLocal(updatedAtIso);
  if (!day) return false;
  return day >= intervalo.de && day <= intervalo.ate;
}

export function periodoFunilAtivo(filtro: FunilPeriodoFiltro) {
  return resolveFunilPeriodo(filtro) != null;
}
