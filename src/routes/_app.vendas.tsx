import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import {
  Banknote,
  Building2,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  BarChart3,
  CircleUser,
  FileSignature,
  Filter,
  Globe,
  HardHat,
  Headset,
  KeyRound,
  Landmark,
  Ban,
  Check,
  ClipboardList,
  FileSpreadsheet,
  Loader2,
  PenLine,
  Pencil,
  Search,
  Upload,
  UserRound,
  Users,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import { PageHeader } from "@/components/app-shell";
import { UploadCard, UploadDropzone } from "@/components/upload-card";
import { DashDonut, DashDonutLegend } from "@/components/dash-donut";
import { dashCardTone, type FinanceKpiTone } from "@/components/finance-kpi-card";
import { PagePanel } from "@/components/page-panel";
import {
  FormDialogActions,
  FormDialogBody,
  FormDialogShell,
  FormSection,
} from "@/components/form-dialog";
import { SemConexao } from "@/components/sem-conexao";
import { DocumentosPanel } from "@/components/documentos-panel";
import {
  participantesIniciais,
  participantesParaApi,
  validarParticipantesForm,
  VendaParticipantesFields,
  type ParticipanteVendaForm,
} from "@/components/venda-participantes-fields";
import { VendaUsadoParticipantesDialog } from "@/components/venda-usado-participantes-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ApiError } from "@/lib/api";
import { getSession } from "@/lib/auth";
import {
  fetchVendasUsado,
  VENDA_STATUS_LABEL,
  type VendaUsado,
} from "@/lib/imoveis-usados-api";
import { canViewModule, isCorretorLike } from "@/lib/permissions";
import {
  canImportVendasPlanilha,
  sessionHasModuleVerb,
} from "@/lib/user-permissions";
import { isTenantOperationEnabled } from "@/lib/tenant-modules";
import { origemBadgeClass } from "@/lib/catalog-colors";
import { fetchConstrutoras, type Construtora } from "@/lib/construtoras-api";
import {
  displayFonte,
  fetchDocumentacaoCorretores,
  fetchDocumentacoes,
  importarVendasPlanilha,
  marcarJornadaVenda,
  updateDocumentacao,
  type Documentacao,
  type DocumentacaoCorretor,
} from "@/lib/documentacao-api";
import { isStatusVendido } from "@/lib/documentacao-status";
import { fetchPropostas, type Proposta } from "@/lib/propostas-api";
import {
  fetchEmpreendimentos,
  type Empreendimento,
} from "@/lib/empreendimentos-api";
import { fetchEquipes, type Equipe } from "@/lib/equipes-api";
import { baixarModeloVendas, lerPlanilhaVendas } from "@/lib/vendas-planilha";
import {
  formatMoneyInput,
  maskMoneyInput,
  parseOptionalMoneyInput,
} from "@/lib/money-input";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { CadastroVendasBronzePage } from "@/components/cadastro-vendas-bronze-page";
import { FILTRO_CAMPO, FiltrosPainel } from "@/components/filtros-painel";

type VendasSearch = {
  comVgv?: boolean;
  de?: string;
  ate?: string;
};

function parseComVgv(value: unknown): boolean | undefined {
  if (value === true || value === "1" || value === "true") return true;
  return undefined;
}

function parseIsoDay(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  return /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : undefined;
}

export const Route = createFileRoute("/_app/vendas")({
  head: () => ({ meta: [{ title: "Vendas — Zone Connection" }] }),
  validateSearch: (search: Record<string, unknown>): VendasSearch => {
    const comVgv = parseComVgv(search.comVgv);
    const de = parseIsoDay(search.de);
    const ate = parseIsoDay(search.ate);
    return {
      ...(comVgv ? { comVgv } : {}),
      ...(de && ate ? { de, ate } : {}),
    };
  },
  component: VendasPage,
});

function brl(value: number) {
  return value.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

const ETAPAS_JORNADA = [
  { id: "contrato", nome: "Contrato", icon: FileSignature },
  { id: "assinatura", nome: "Assinatura", icon: PenLine },
  { id: "obra", nome: "Obra", icon: HardHat },
  { id: "chaves", nome: "Entrega de chaves", icon: KeyRound },
  { id: "posVenda", nome: "Pós-venda", icon: Headset },
] as const;

type EtapaJornadaId = (typeof ETAPAS_JORNADA)[number]["id"];

function iconePlano(nome: string): LucideIcon {
  if (nome === "FGTS") return Landmark;
  if (nome === "Financiamento") return Building2;
  if (nome.startsWith("Parcelas até")) return KeyRound;
  if (nome.startsWith("Parcelas depois")) return CalendarDays;
  return Wallet;
}

function dataMarcada(valor: string | null) {
  if (!valor) return "";
  const data = new Date(valor);
  if (Number.isNaN(data.getTime())) return "";
  return data.toLocaleDateString("pt-BR");
}

function normalize(value: string | null | undefined) {
  return (value ?? "")
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{M}/gu, "");
}

function dateDay(value: string | null | undefined) {
  return value?.slice(0, 10) ?? "";
}

function dateBr(value: string | null | undefined) {
  if (!value) return "—";
  const [year, month, day] = value.slice(0, 10).split("-");
  return year && month && day ? `${day}/${month}/${year}` : "—";
}

type VendaEditForm = {
  nome: string;
  construtoraId: string;
  empreendimentoId: string;
  corretorId: string;
  gerenteId: string;
  dataVenda: string;
  vgv: string;
};

function emptyVendaEditForm(): VendaEditForm {
  return {
    nome: "",
    construtoraId: "",
    empreendimentoId: "",
    corretorId: "",
    gerenteId: "",
    dataVenda: "",
    vgv: "",
  };
}

function toVendaEditForm(doc: Documentacao): VendaEditForm {
  return {
    nome: doc.nome ?? "",
    construtoraId: doc.construtoraId ?? "",
    empreendimentoId: doc.empreendimentoId ?? "",
    corretorId: doc.corretorId ?? doc.lead?.corretorId ?? "",
    gerenteId: doc.gerenteId ?? "",
    dataVenda: dateDay(doc.dataVenda),
    vgv: doc.vgv != null ? formatMoneyInput(doc.vgv) : "",
  };
}

const APPLY_FILTERS_BTN =
  "h-9 rounded-lg border-0 bg-[#079ED4] px-3.5 text-[13.5px] font-medium text-white shadow-none before:hidden hover:bg-[#0689b8] hover:brightness-100";

const VENDA_PANEL = "!rounded-lg border-[#E2E8EC] !shadow-none";

const BRAND_RAMP = ["#079ED4", "#0C7C86", "#0B3148", "#4FB6DE", "#164866", "#8B98A3"];

function isoDay(date: Date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function rangeForPeriod(period: "30" | "90" | "365" | "all") {
  if (period === "all") return { dataDe: "", dataAte: "" };
  const ate = new Date();
  const de = new Date();
  de.setDate(ate.getDate() - (Number(period) - 1));
  return { dataDe: isoDay(de), dataAte: isoDay(ate) };
}

function previousRange(dataDe: string, dataAte: string) {
  if (!dataDe || !dataAte) return null;
  const start = new Date(`${dataDe}T12:00:00`);
  const end = new Date(`${dataAte}T12:00:00`);
  const days = Math.round((end.getTime() - start.getTime()) / 86400000) + 1;
  const prevEnd = new Date(start);
  prevEnd.setDate(prevEnd.getDate() - 1);
  const prevStart = new Date(prevEnd);
  prevStart.setDate(prevStart.getDate() - (days - 1));
  return { dataDe: isoDay(prevStart), dataAte: isoDay(prevEnd) };
}

function trendLabel(current: number, previous: number) {
  if (previous === 0) return current === 0 ? "0%" : "+100%";
  const pct = Math.round(((current - previous) / previous) * 100);
  return `${pct > 0 ? "+" : ""}${pct}%`;
}

function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const letters = (parts[0]?.[0] ?? "") + (parts[1]?.[0] ?? "");
  return (letters || "?").toUpperCase();
}

const AVATAR_TONES = [
  "bg-[#079ED4]",
  "bg-[#0C7C86]",
  "bg-[#3B6FD8]",
  "bg-[#164866]",
];

function vendaComMaisDeUmaParte(
  participantes?: Array<{ userId: string; papel: string }> | null,
) {
  const rows = participantes ?? [];
  const corretores = new Set(
    rows.filter((item) => item.papel !== "gerente").map((item) => item.userId),
  );
  const gerentes = new Set(
    rows.filter((item) => item.papel === "gerente").map((item) => item.userId),
  );
  return corretores.size > 1 || gerentes.size > 1;
}

function nomesParticipantes(
  participantes?: Array<{ user?: { name: string } | null }> | null,
) {
  return (participantes ?? [])
    .map((item) => item.user?.name)
    .filter((name): name is string => Boolean(name))
    .join(", ");
}

const VENDA_COMPARTILHADA_ROW =
  "bg-violet-500/[0.10] hover:bg-violet-500/[0.16] data-[state=selected]:bg-violet-500/[0.16] dark:bg-violet-400/[0.12] dark:hover:bg-violet-400/[0.18] dark:data-[state=selected]:bg-violet-400/[0.18]";

const VENDA_COMPARTILHADA_BADGE =
  "inline-flex items-center gap-1.5 rounded-full bg-violet-500/15 font-semibold text-violet-800 ring-1 ring-inset ring-violet-400/40 dark:bg-violet-400/15 dark:text-violet-200 dark:ring-violet-400/35";

function PersonCell({ name, detail }: { name: string; detail?: string }) {
  const tone = AVATAR_TONES[name.charCodeAt(0) % AVATAR_TONES.length];
  return (
    <div className="flex min-w-0 items-center gap-2.5">
      <span
        className={cn(
          "grid size-8 shrink-0 place-items-center rounded-full text-[11px] font-semibold text-white",
          tone,
        )}
      >
        {initials(name)}
      </span>
      <div className="min-w-0">
        <div className="truncate text-sm font-medium text-foreground">{name}</div>
        {detail ? (
          <div className="truncate text-xs text-[#8B98A3]">{detail}</div>
        ) : null}
      </div>
    </div>
  );
}

function VendaKpi({
  label,
  value,
  hint,
  trend,
  icon: Icon,
  tone = "teal",
  active = false,
  onClick,
}: {
  label: string;
  value: string;
  hint?: string;
  trend?: string;
  icon: typeof Filter;
  tone?: FinanceKpiTone;
  active?: boolean;
  onClick?: () => void;
}) {
  const paint = dashCardTone(tone);
  const className = cn(
    "relative flex min-w-0 flex-col overflow-hidden rounded-xl border px-3.5 py-3 text-left",
    paint.card,
    active && "ring-2 ring-[#079ED4]/45",
    onClick && "cursor-pointer",
  );
  const up = !trend || trend.startsWith("+") || trend === "0%";
  const body = (
    <>
      <div className="relative flex items-center gap-2">
        <span className={cn("grid size-9 shrink-0 place-items-center rounded-full", paint.disc)}>
          <Icon className="size-4" />
        </span>
        <span className={cn("text-[13px]", paint.label)}>{label}</span>
      </div>
      <span className={cn("relative mt-2 text-[22px] font-semibold leading-none tracking-tight tabular-nums", paint.ink)}>
        {value}
      </span>
      {trend ? (
        <span className={cn("relative mt-1.5 text-[11px] leading-snug", up ? "text-[#067647]" : "text-[#C01048]")}>
          {up ? "↑ " : "↓ "}
          {trend.replace(/^[+-]/, "")} em relação ao período anterior
        </span>
      ) : hint ? (
        <span className={cn("relative mt-1.5 text-[11px]", paint.label)}>{hint}</span>
      ) : (
        <span className="mt-1.5 block h-4" aria-hidden />
      )}
    </>
  );
  if (!onClick) return <div className={className}>{body}</div>;
  return (
    <button type="button" onClick={onClick} aria-pressed={active} className={className}>
      {body}
    </button>
  );
}

function VendasPage() {
  const user = getSession();
  if (user?.tenant?.plano === "bronze") {
    return <CadastroVendasBronzePage />;
  }
  return <VendasDocumentacaoPage />;
}

type AbaVenda = "todos" | "lancamentos" | "usados" | "locacao";

function VendasDocumentacaoPage() {
  const [user, setUser] = useState(getSession);
  useEffect(() => {
    const sync = () => setUser(getSession());
    window.addEventListener("crm-session-updated", sync);
    return () => window.removeEventListener("crm-session-updated", sync);
  }, []);
  const navigate = useNavigate();
  const modules = user?.tenant?.modules;
  const verLancamentos = isTenantOperationEnabled(modules, "comercial");
  const verUsados = isTenantOperationEnabled(modules, "imoveisUsados");
  const verLocacao = isTenantOperationEnabled(modules, "locacao");
  const fontes = [
    verLancamentos,
    verUsados,
    verLocacao,
  ].filter(Boolean).length;
  const abas: { id: AbaVenda; label: string }[] = [
    ...(fontes > 1 ? [{ id: "todos" as const, label: "Todos" }] : []),
    ...(verLancamentos
      ? [{ id: "lancamentos" as const, label: "Lançamentos" }]
      : []),
    ...(verUsados ? [{ id: "usados" as const, label: "Usados" }] : []),
    ...(verLocacao ? [{ id: "locacao" as const, label: "Locação" }] : []),
  ];
  const [aba, setAba] = useState<AbaVenda>(abas[0]?.id ?? "lancamentos");
  const abaAtiva = abas.some((item) => item.id === aba)
    ? aba
    : (abas[0]?.id ?? "lancamentos");
  const vendasSearch = Route.useSearch();
  const comVgv = vendasSearch.comVgv === true;
  const periodoDoLink =
    vendasSearch.de && vendasSearch.ate ? vendasSearch : null;
  const isSolo = user?.tenant?.plano === "solo";
  const verVendasGerais =
    user?.permissions?.modules?.vendas === true ||
    user?.permissions?.modules?.documentacao === true ||
    user?.permissions?.modules?.financeiro === true;
  const ownSalesOnly =
    isCorretorLike(user?.role) &&
    !verVendasGerais &&
    !canImportVendasPlanilha(user?.role ?? "corretor", user?.permissions);
  const showTeamFilters = !isSolo && !ownSalesOnly;
  const canView = canViewModule(user, "vendas");
  const canEdit =
    sessionHasModuleVerb(user, "vendas", "edit") ||
    sessionHasModuleVerb(user, "documentacao", "edit");
  const [docs, setDocs] = useState<Documentacao[]>([]);
  const [equipes, setEquipes] = useState<Equipe[]>([]);
  const [loading, setLoading] = useState(true);
  const [carga, setCarga] = useState(0);
  const [docCorretores, setDocCorretores] = useState<DocumentacaoCorretor[]>(
    [],
  );
  const [construtoras, setConstrutoras] = useState<Construtora[]>([]);
  const [empreendimentos, setEmpreendimentos] = useState<Empreendimento[]>([]);
  const [editing, setEditing] = useState<Documentacao | null>(null);
  const [usadoEditando, setUsadoEditando] = useState<VendaUsado | null>(null);
  const [participantesEdit, setParticipantesEdit] = useState<
    ParticipanteVendaForm[]
  >([]);
  const [editForm, setEditForm] = useState<VendaEditForm>(emptyVendaEditForm);
  const [editOpen, setEditOpen] = useState(false);
  const [fluxo, setFluxo] = useState<Documentacao | null>(null);
  const [marcandoEtapa, setMarcandoEtapa] = useState(false);
  const [propostaAceita, setPropostaAceita] = useState<Proposta | null>(null);
  const [saving, setSaving] = useState(false);
  const emptyFilters = useMemo(
    () => ({
      search: "",
      equipeId: "__all__",
      gerenteId: "__all__",
      corretorId: "__all__",
      origem: "__all__",
      dataDe: "",
      dataAte: "",
    }),
    [],
  );
  const [draft, setDraft] = useState(() => ({
    ...emptyFilters,
    dataDe: periodoDoLink?.de ?? "",
    dataAte: periodoDoLink?.ate ?? "",
  }));
  const [applied, setApplied] = useState(() => ({
    ...emptyFilters,
    dataDe: periodoDoLink?.de ?? "",
    dataAte: periodoDoLink?.ate ?? "",
  }));
  const [page, setPage] = useState(1);
  const [periodo, setPeriodo] = useState<"30" | "90" | "365" | "all" | "custom">(
    periodoDoLink ? "custom" : "all",
  );
  const PAGE_SIZE = 20;

  useEffect(() => {
    if (periodo === "custom") return;
    const range = rangeForPeriod(periodo);
    setDraft((prev) => ({ ...prev, ...range }));
    setApplied((prev) => ({ ...prev, ...range }));
  }, [periodo]);

  useEffect(() => {
    if (!fluxo?.leadId) {
      setPropostaAceita(null);
      return;
    }
    let ativo = true;
    void fetchPropostas()
      .then((lista) => {
        if (!ativo) return;
        const aceita = lista.find(
          (item) => item.leadId === fluxo.leadId && item.status === "aceita",
        );
        setPropostaAceita(aceita ?? null);
      })
      .catch(() => {
        if (ativo) setPropostaAceita(null);
      });
    return () => {
      ativo = false;
    };
  }, [fluxo?.id, fluxo?.leadId]);

  async function alternarEtapa(etapa: EtapaJornadaId) {
    if (!fluxo || marcandoEtapa) return;
    const atual = fluxo.jornada ?? {};
    const jornada = {
      ...atual,
      [etapa]: atual[etapa] ? null : new Date().toISOString(),
    };
    setMarcandoEtapa(true);
    try {
      const atualizada = await marcarJornadaVenda(fluxo.id, jornada);
      setFluxo(atualizada);
      setDocs((lista) =>
        lista.map((item) => (item.id === atualizada.id ? atualizada : item)),
      );
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : "Não foi possível marcar a etapa.",
      );
    } finally {
      setMarcandoEtapa(false);
    }
  }

  useEffect(() => {
    if (!canView) {
      setLoading(false);
      return;
    }
    let active = true;
    setLoading(true);
    Promise.all([
      fetchDocumentacoes(),
      showTeamFilters ? fetchEquipes() : Promise.resolve([] as Equipe[]),
    ])
      .then(([documentacoes, equipesData]) => {
        if (!active) return;
        const sold = documentacoes.filter((doc) => isStatusVendido(doc.status2));
        setDocs(
          ownSalesOnly && user?.id
            ? sold.filter(
                (doc) =>
                  (doc.corretorId ?? doc.lead?.corretorId) === user.id ||
                  (doc.participantes ?? []).some((item) => item.userId === user.id),
              )
            : sold,
        );
        setEquipes(equipesData);
      })
      .catch((error) => {
        if (!active) return;
        toast.error(
          error instanceof ApiError
            ? error.message
            : "Não foi possível carregar as vendas.",
        );
      })
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [canView, showTeamFilters, ownSalesOnly, user?.id, carga]);

  const corretorEquipe = useMemo(() => {
    const map = new Map<string, Equipe>();
    for (const equipe of equipes) {
      for (const membro of equipe.membros) map.set(membro.id, equipe);
    }
    return map;
  }, [equipes]);

  const gerentes = useMemo(() => {
    const map = new Map<string, string>();
    for (const equipe of equipes) {
      map.set(equipe.gerente.id, equipe.gerente.name);
    }
    for (const doc of docs) {
      if (doc.gerente) map.set(doc.gerente.id, doc.gerente.name);
    }
    return [...map.entries()].sort((a, b) => a[1].localeCompare(b[1], "pt-BR"));
  }, [docs, equipes]);

  const corretores = useMemo(() => {
    const map = new Map<string, string>();
    for (const equipe of equipes) {
      for (const membro of equipe.membros) {
        if (membro.role === "corretor") map.set(membro.id, membro.name);
      }
    }
    for (const doc of docs) {
      const corretor = doc.corretor ?? doc.lead?.corretor;
      if (corretor) map.set(corretor.id, corretor.name);
    }
    return [...map.entries()]
      .filter(([id]) => {
        if (draft.equipeId === "__all__") return true;
        return corretorEquipe.get(id)?.id === draft.equipeId;
      })
      .sort((a, b) => a[1].localeCompare(b[1], "pt-BR"));
  }, [docs, equipes, draft.equipeId, corretorEquipe]);

  const origens = useMemo(
    () =>
      [
        ...new Set(
          docs.flatMap((doc) => {
            const origem = doc.lead?.origem?.trim();
            return origem ? [origem] : [];
          }),
        ),
      ].sort((a, b) => a.localeCompare(b, "pt-BR")),
    [docs],
  );

  const filtered = useMemo(() => {
    const query = normalize(applied.search);
    return docs.filter((doc) => {
      const docCorretorId = doc.corretorId ?? doc.lead?.corretorId;
      const equipe = docCorretorId
        ? corretorEquipe.get(docCorretorId)
        : undefined;
      const docGerenteId = doc.gerenteId ?? equipe?.gerenteId ?? null;
      // Igual ao dashboard: dataVenda; se vazia, cadastro da ficha.
      const vendaDay = dateDay(doc.dataVenda) || dateDay(doc.createdAt);
      if (applied.equipeId !== "__all__" && equipe?.id !== applied.equipeId)
        return false;
      if (
        applied.gerenteId !== "__all__" &&
        docGerenteId !== applied.gerenteId
      )
        return false;
      if (
        applied.corretorId !== "__all__" &&
        docCorretorId !== applied.corretorId &&
        !(doc.participantes ?? []).some(
          (item) => item.userId === applied.corretorId,
        )
      )
        return false;
      if (applied.origem !== "__all__" && doc.lead?.origem !== applied.origem)
        return false;
      if (applied.dataDe && (!vendaDay || vendaDay < applied.dataDe))
        return false;
      if (applied.dataAte && (!vendaDay || vendaDay > applied.dataAte))
        return false;
      if (comVgv && doc.vgv == null) return false;
      if (!query) return true;
      return normalize(
        [
          doc.nome,
          doc.construtora?.nome,
          doc.empreendimento?.nome,
          doc.corretor?.name ?? doc.lead?.corretor?.name,
          doc.gerente?.name,
          doc.lead?.origem,
          equipe?.name,
        ]
          .filter(Boolean)
          .join(" "),
      ).includes(query);
    });
  }, [docs, applied, corretorEquipe, comVgv]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pageItems = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE;
    return filtered.slice(start, start + PAGE_SIZE);
  }, [filtered, currentPage]);

  useEffect(() => {
    setPage(1);
  }, [applied]);

  const totalVgv = filtered.reduce((sum, doc) => sum + (doc.vgv ?? 0), 0);
  const comVgvCount = filtered.filter((doc) => doc.vgv != null).length;
  const previousRows = useMemo(() => {
    const window = previousRange(applied.dataDe, applied.dataAte);
    if (!window) return [];
    return docs.filter((doc) => {
      const vendaDay = dateDay(doc.dataVenda) || dateDay(doc.createdAt);
      if (!vendaDay || vendaDay < window.dataDe || vendaDay > window.dataAte) return false;
      if (comVgv && doc.vgv == null) return false;
      return true;
    });
  }, [docs, applied.dataDe, applied.dataAte, comVgv]);
  const hasWindow = Boolean(applied.dataDe && applied.dataAte);
  const vendasTrend = hasWindow
    ? trendLabel(filtered.length, previousRows.length)
    : undefined;
  const vgvTrend = hasWindow
    ? trendLabel(
        totalVgv,
        previousRows.reduce((sum, doc) => sum + (doc.vgv ?? 0), 0),
      )
    : undefined;
  const origemDonut = useMemo(() => {
    const counts = new Map<string, number>();
    for (const doc of filtered) {
      const label = doc.lead?.origem?.trim() || "Sem origem";
      counts.set(label, (counts.get(label) ?? 0) + 1);
    }
    return [...counts.entries()]
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "pt-BR"))
      .map(([label, value], index) => ({
        label,
        value,
        color: BRAND_RAMP[index % BRAND_RAMP.length],
      }));
  }, [filtered]);

  const verTodasAsVendas = () => {
    void navigate({ to: "/vendas", search: {} });
  };

  const clearFilters = () => {
    setDraft(emptyFilters);
    setApplied(emptyFilters);
    if (comVgv) verTodasAsVendas();
  };

  const applyFilters = () => {
    setApplied({ ...draft });
  };

  const gerenteIdOfCorretor = (corretorId: string) => {
    if (!corretorId) return "";
    const corretor = docCorretores.find((item) => item.id === corretorId);
    return (
      corretor?.gerenteId ||
      corretor?.gerente?.id ||
      equipes.find((equipe) =>
        equipe.membros.some((membro) => membro.id === corretorId),
      )?.gerenteId ||
      equipes.find((equipe) =>
        equipe.membros.some((membro) => membro.id === corretorId),
      )?.gerente?.id ||
      ""
    );
  };

  const corretorSelectOptions = useMemo(() => {
    const map = new Map<string, { id: string; name: string }>();
    for (const item of docCorretores) map.set(item.id, item);
    for (const equipe of equipes) {
      for (const membro of equipe.membros) {
        if (!map.has(membro.id)) {
          map.set(membro.id, { id: membro.id, name: membro.name });
        }
      }
    }
    if (editing?.corretor && !map.has(editing.corretor.id)) {
      map.set(editing.corretor.id, editing.corretor);
    }
    const leadCorretor = editing?.lead?.corretor;
    if (leadCorretor && !map.has(leadCorretor.id)) {
      map.set(leadCorretor.id, leadCorretor);
    }
    return [...map.values()].sort((a, b) =>
      a.name.localeCompare(b.name, "pt-BR"),
    );
  }, [docCorretores, equipes, editing]);

  const gerenteSelectOptions = useMemo(() => {
    const map = new Map<string, { id: string; name: string }>();
    for (const equipe of equipes) {
      map.set(equipe.gerente.id, equipe.gerente);
    }
    for (const item of docCorretores) {
      if (item.gerente) map.set(item.gerente.id, item.gerente);
    }
    if (editing?.gerente && !map.has(editing.gerente.id)) {
      map.set(editing.gerente.id, editing.gerente);
    }
    return [...map.values()].sort((a, b) =>
      a.name.localeCompare(b.name, "pt-BR"),
    );
  }, [equipes, docCorretores, editing]);

  const empreendimentosDaConstrutora = useMemo(() => {
    const list = !editForm.construtoraId
      ? empreendimentos
      : empreendimentos.filter(
          (item) => item.construtoraId === editForm.construtoraId,
        );
    const current = editing?.empreendimento;
    if (
      current &&
      editForm.empreendimentoId === current.id &&
      !list.some((item) => item.id === current.id)
    ) {
      return [current, ...list];
    }
    return list;
  }, [
    empreendimentos,
    editForm.construtoraId,
    editForm.empreendimentoId,
    editing,
  ]);

  async function ensureEditCatalogs() {
    if (docCorretores.length && construtoras.length && empreendimentos.length) {
      return;
    }
    const [corretoresData, construtorasData, empreendimentosData] =
      await Promise.all([
        fetchDocumentacaoCorretores().catch(() => [] as DocumentacaoCorretor[]),
        fetchConstrutoras().catch(() => [] as Construtora[]),
        fetchEmpreendimentos({ ativo: true }).catch(() => [] as Empreendimento[]),
      ]);
    setDocCorretores(corretoresData);
    setConstrutoras(construtorasData);
    setEmpreendimentos(empreendimentosData);
  }

  async function openEdit(doc: Documentacao) {
    if (!canEdit) return;
    setEditing(doc);
    const form = toVendaEditForm(doc);
    if (isSolo && user?.id && !form.corretorId) {
      form.corretorId = user.id;
    }
    if (isSolo) form.gerenteId = "";
    setEditForm(form);
    setParticipantesEdit(
      participantesIniciais({
        salvos: doc.participantes,
        corretorId: form.corretorId,
        gerenteId: form.gerenteId,
        isSolo,
      }),
    );
    try {
      await ensureEditCatalogs();
      setEditOpen(true);
    } catch (error) {
      toast.error(
        error instanceof ApiError
          ? error.message
          : "Não foi possível carregar os dados para edição.",
      );
    }
  }

  async function handleSaveEdit(event: FormEvent) {
    event.preventDefault();
    if (!editing) return;
    const nome = editForm.nome.trim();
    if (nome.length < 2) {
      toast.error("Informe o nome do cliente.");
      return;
    }
    const vgv = parseOptionalMoneyInput(editForm.vgv);
    if (editForm.vgv.trim() && vgv == null) {
      toast.error("VGV inválido.");
      return;
    }
    const participantesSalvar = isSolo
      ? participantesEdit.filter((item) => item.papel === "corretor")
      : participantesEdit;
    const erroParticipantes = validarParticipantesForm(participantesSalvar);
    if (erroParticipantes) {
      toast.error(erroParticipantes);
      return;
    }
    setSaving(true);
    try {
      const saved = await updateDocumentacao(editing.id, {
        nome,
        construtoraId: editForm.construtoraId || null,
        empreendimentoId: editForm.empreendimentoId || null,
        corretorId: isSolo
          ? editForm.corretorId || user?.id || null
          : editForm.corretorId || null,
        gerenteId: isSolo ? null : editForm.gerenteId || null,
        dataVenda: editForm.dataVenda || null,
        vgv: vgv == null ? null : Math.round(vgv),
        participantes: participantesParaApi(participantesSalvar),
      });
      setDocs((current) =>
        current.map((item) => (item.id === saved.id ? saved : item)),
      );
      setEditOpen(false);
      setEditing(null);
      toast.success("Venda atualizada. A ficha de Documentação também mudou.");
    } catch (error) {
      toast.error(
        error instanceof ApiError
          ? error.message
          : "Não foi possível salvar a venda.",
      );
    } finally {
      setSaving(false);
    }
  }

  if (!canView) {
    return (
      <div>
        <PageHeader
          title="Vendas"
          description="Processos finalizados com venda."
        />
        <SemConexao
          title="Acesso restrito"
          description="Peça ao administrador para liberar o módulo Vendas nas permissões do seu usuário."
        />
      </div>
    );
  }

  return (
    <div>
      <div className="mb-5 flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <p className="mb-1 text-xs text-[#8B98A3]">
            <Link to="/dashboard" className="hover:text-[#0B3148]">Início</Link>
            <span className="px-1.5">/</span>
            <span className="text-[#5C6B76]">Vendas</span>
          </p>
          <h1 className="flex items-center gap-2 text-2xl font-semibold tracking-tight text-foreground">
            <BarChart3 className="size-5 text-[#079ED4]" />
            Vendas
          </h1>
          <p className="mt-1 max-w-xl text-sm text-muted-foreground">
            Acompanhe o desempenho das suas vendas e filtre os resultados conforme o período e critérios desejados.
          </p>
          {abas.length > 1 ? (
            <div className="mt-3 flex w-fit gap-1 rounded-xl border bg-muted p-1">
              {abas.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setAba(item.id)}
                  className={cn(
                    "rounded-lg px-3.5 py-1.5 text-sm font-medium transition-colors",
                    abaAtiva === item.id
                      ? "bg-background text-foreground shadow-sm ring-1 ring-border"
                      : "text-muted-foreground hover:bg-background/70 hover:text-foreground",
                  )}
                >
                  {item.label}
                </button>
              ))}
            </div>
          ) : null}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Select
            value={periodo}
            onValueChange={(value) =>
              setPeriodo(value as "30" | "90" | "365" | "all" | "custom")
            }
          >
            <SelectTrigger className="h-10 w-[190px] rounded-xl bg-background shadow-sm">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="30">Últimos 30 dias</SelectItem>
              <SelectItem value="90">Últimos 90 dias</SelectItem>
              <SelectItem value="365">Últimos 12 meses</SelectItem>
              <SelectItem value="custom">De / até</SelectItem>
              <SelectItem value="all">Todo o período</SelectItem>
            </SelectContent>
          </Select>
          {periodo === "custom" ? (
            <div className="flex items-center gap-2 rounded-xl border border-[#E2E8EC] bg-white px-3 shadow-sm">
              <CalendarDays className="size-4 text-[#8B98A3]" />
              <input
                type="date"
                aria-label="Data inicial"
                value={applied.dataDe}
                max={applied.dataAte || undefined}
                onChange={(event) => {
                  const dataDe = event.target.value;
                  setDraft((prev) => ({ ...prev, dataDe }));
                  setApplied((prev) => ({ ...prev, dataDe }));
                }}
                className="h-10 bg-transparent text-sm text-[#344054] outline-none"
              />
              <span className="text-sm text-[#8B98A3]">até</span>
              <input
                type="date"
                aria-label="Data final"
                value={applied.dataAte}
                min={applied.dataDe || undefined}
                onChange={(event) => {
                  const dataAte = event.target.value;
                  setDraft((prev) => ({ ...prev, dataAte }));
                  setApplied((prev) => ({ ...prev, dataAte }));
                }}
                className="h-10 bg-transparent text-sm text-[#344054] outline-none"
              />
            </div>
          ) : null}
          {canImportVendasPlanilha(user?.role ?? "corretor", user?.permissions) ? (
            <ImportarVendasButton onImported={() => setCarga((n) => n + 1)} />
          ) : null}
          <Button asChild className={APPLY_FILTERS_BTN}>
            <Link to="/documentacao">Ver documentação</Link>
          </Button>
        </div>
      </div>
      {abaAtiva === "todos" ? (
        <VendasTodosPanel
          lancamentos={verLancamentos ? filtered : []}
          usados={verUsados}
          canEdit={canEdit}
          onAcompanhar={setFluxo}
          onEditar={openEdit}
          carga={carga}
          onEditarUsado={setUsadoEditando}
          dataDe={applied.dataDe}
          dataAte={applied.dataAte}
        />
      ) : null}
      {abaAtiva === "usados" ? (
        <VendasUsadosPanel
          canEdit={canEdit}
          carga={carga}
          onEditar={setUsadoEditando}
        />
      ) : null}
      {abaAtiva === "locacao" ? <VendasLocacaoPanel /> : null}
      {abaAtiva === "lancamentos" ? (
      <>
      {comVgv ? (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#D3EBF5] bg-[#E7F4FA] px-4 py-2.5 text-sm text-[#0B3148]">
          <span>Mostrando só as vendas que já têm VGV.</span>
          <Button type="button" variant="outline" size="sm" onClick={verTodasAsVendas}>
            Ver todas
          </Button>
        </div>
      ) : null}

      <div className="mb-4 grid min-w-0 items-start gap-3 md:grid-cols-2 xl:grid-cols-4">
        <VendaKpi
          label="Vendas filtradas"
          value={String(filtered.length)}
          trend={vendasTrend}
          icon={Filter}
          tone="teal"
        />
        {ownSalesOnly ? null : (
          <VendaKpi
            label="VGV vendido"
            value={brl(totalVgv)}
            trend={vgvTrend}
            icon={Wallet}
            tone="blue"
          />
        )}
        <VendaKpi
          label="Vendas com VGV"
          value={String(comVgvCount)}
          hint={`de ${filtered.length}`}
          icon={BarChart3}
          tone="emerald"
          active={comVgv}
          onClick={() => {
            if (comVgv) verTodasAsVendas();
            else
              void navigate({
                to: "/vendas",
                search: {
                  ...(periodoDoLink
                    ? { de: periodoDoLink.de, ate: periodoDoLink.ate }
                    : {}),
                  comVgv: true,
                },
              });
          }}
        />
        <div className="rounded-xl border border-[#9DCEF5] bg-gradient-to-br from-[#D3ECFE] to-[#F4F9FE] px-3.5 py-3 dark:border-[#2E90FA]/40 dark:from-[#13283a] dark:to-[#141a22]">
          <h2 className="text-[13px] font-semibold text-[#16324A] dark:text-[#f8fafc]">Origem das vendas</h2>
          <p className="text-[11px] text-[#8B98A3] dark:text-[#94a3b8]">De onde vieram as vendas do recorte.</p>
          <div className="mt-2 flex items-center gap-2">
            <DashDonut
              items={origemDonut}
              emptyLabel="Nenhuma venda neste recorte"
              centerLabel="vendas"
              compact
              className="shrink-0"
            />
            <DashDonutLegend items={origemDonut} className="mt-0 min-w-0 flex-1" />
          </div>
        </div>
      </div>

      <div className="mt-5">
      <FiltrosPainel
        kicker="Vendas"
        description="Busca, equipe, origem e período."
        confirmLabel="Aplicar filtros"
        resultCount={filtered.length}
        onConfirm={applyFilters}
        onClear={clearFilters}
        activeCount={
          [
            draft.search.trim() !== "",
            draft.equipeId !== "__all__",
            draft.gerenteId !== "__all__",
            draft.corretorId !== "__all__",
            draft.origem !== "__all__",
            draft.dataDe !== "",
            draft.dataAte !== "",
          ].filter(Boolean).length
        }
      >
        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label className="flex items-center gap-1.5">
              <Search className="size-3.5 text-[#079ED4]" />
              Busca
            </Label>
            <div className="relative min-w-0">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[#8B98A3]" />
              <Input
                value={draft.search}
                onChange={(event) =>
                  setDraft((prev) => ({ ...prev, search: event.target.value }))
                }
                placeholder="Cliente, empreendimento ou responsável"
                className={cn(FILTRO_CAMPO, "!pl-9")}
              />
            </div>
          </div>
          {showTeamFilters ? (
            <>
              <div className="space-y-1.5">
                <Label className="flex items-center gap-1.5">
                  <Users className="size-3.5 text-[#079ED4]" />
                  Equipe
                </Label>
                <Select
                  value={draft.equipeId}
                  onValueChange={(value) =>
                    setDraft((prev) => ({
                      ...prev,
                      equipeId: value,
                      corretorId: "__all__",
                    }))
                  }
                >
                  <SelectTrigger className={FILTRO_CAMPO}>
                    <SelectValue placeholder="Todas as equipes" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__all__">Todas as equipes</SelectItem>
                    {equipes.map((equipe) => (
                      <SelectItem key={equipe.id} value={equipe.id}>
                        {equipe.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label className="flex items-center gap-1.5">
                  <UserRound className="size-3.5 text-[#079ED4]" />
                  Gerente
                </Label>
                <Select
                  value={draft.gerenteId}
                  onValueChange={(value) =>
                    setDraft((prev) => ({ ...prev, gerenteId: value }))
                  }
                >
                  <SelectTrigger className={FILTRO_CAMPO}>
                    <SelectValue placeholder="Todos os gerentes" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__all__">Todos os gerentes</SelectItem>
                    {gerentes.map(([id, name]) => (
                      <SelectItem key={id} value={id}>
                        {name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label className="flex items-center gap-1.5">
                  <CircleUser className="size-3.5 text-[#079ED4]" />
                  Corretor
                </Label>
                <Select
                  value={draft.corretorId}
                  onValueChange={(value) =>
                    setDraft((prev) => ({ ...prev, corretorId: value }))
                  }
                >
                  <SelectTrigger className={FILTRO_CAMPO}>
                    <SelectValue placeholder="Todos os corretores" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__all__">Todos os corretores</SelectItem>
                    {corretores.map(([id, name]) => (
                      <SelectItem key={id} value={id}>
                        {name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </>
          ) : null}
          <div className="space-y-1.5">
            <Label className="flex items-center gap-1.5">
              <Globe className="size-3.5 text-[#079ED4]" />
              Origem
            </Label>
            <Select
              value={draft.origem}
              onValueChange={(value) =>
                setDraft((prev) => ({ ...prev, origem: value }))
              }
            >
              <SelectTrigger className={FILTRO_CAMPO}>
                <SelectValue placeholder="Todas as origens" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="__all__">Todas as origens</SelectItem>
                {origens.map((value) => (
                  <SelectItem key={value} value={value}>
                    {value}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="vendas-data-de" className="flex items-center gap-1.5">
              <CalendarDays className="size-3.5 text-[#079ED4]" />
              De
            </Label>
            <Input
              id="vendas-data-de"
              type="date"
              value={draft.dataDe}
              onChange={(event) =>
                setDraft((prev) => ({
                  ...prev,
                  dataDe: event.target.value,
                }))
              }
              className={FILTRO_CAMPO}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="vendas-data-ate" className="flex items-center gap-1.5">
              <CalendarDays className="size-3.5 text-[#079ED4]" />
              Até
            </Label>
            <Input
              id="vendas-data-ate"
              type="date"
              value={draft.dataAte}
              onChange={(event) =>
                setDraft((prev) => ({
                  ...prev,
                  dataAte: event.target.value,
                }))
              }
              className={FILTRO_CAMPO}
            />
          </div>
        </div>
      </FiltrosPainel>
      </div>

      <PagePanel className={cn("mt-4", VENDA_PANEL)} title="Lista de vendas" description="Vendas no recorte filtrado." action={<span className="flex items-center gap-2 text-xs text-[#8B98A3]">{filtered.some((doc) => vendaComMaisDeUmaParte(doc.participantes)) ? <span className={cn(VENDA_COMPARTILHADA_BADGE, "px-2 py-0.5")}><span className="size-2 rounded-full bg-violet-500 dark:bg-violet-400" />Mais de uma parte</span> : null}{filtered.length} resultados</span>}>
      <Card className="overflow-hidden rounded-xl border-0 bg-transparent shadow-none">
        {loading ? (
          <div className="flex items-center justify-center gap-2 py-16 text-muted-foreground">
            <Loader2 className="h-5 w-5 animate-spin" />
            Carregando vendas…
          </div>
        ) : filtered.length === 0 ? (
          <div className="py-16 text-center text-sm text-muted-foreground">
            Nenhuma venda encontrada para os filtros selecionados.
          </div>
        ) : (
          <>
            <div className="overflow-x-auto overflow-y-hidden">
              <Table className="[&_th]:px-4 [&_th]:font-medium [&_td]:h-10 [&_td]:px-4">
                <TableHeader>
                  <TableRow>
                    <TableHead>Cliente</TableHead>
                    <TableHead>Empreendimento</TableHead>
                    <TableHead>Origem</TableHead>
                    {!isSolo ? <TableHead>Equipe</TableHead> : null}
                    {!isSolo ? <TableHead>Gerente</TableHead> : null}
                    <TableHead>Corretor</TableHead>
                    <TableHead>Data da venda</TableHead>
                    <TableHead className="text-right">VGV</TableHead>
                    <TableHead className="text-right">Ações</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {pageItems.map((doc) => {
                    const docCorretorId = doc.corretorId ?? doc.lead?.corretorId;
                    const equipe = docCorretorId
                      ? corretorEquipe.get(docCorretorId)
                      : undefined;
                    const origemLabel = displayFonte(
                      doc.lead?.origem || doc.fonte,
                    );
                    const compartilhada = vendaComMaisDeUmaParte(doc.participantes);
                    return (
                      <TableRow
                        key={doc.id}
                        className={compartilhada ? VENDA_COMPARTILHADA_ROW : undefined}
                        title={compartilhada ? "Venda com mais de uma parte" : undefined}
                      >
                        <TableCell>
                          <PersonCell
                            name={doc.nome}
                            detail={doc.construtora?.nome ?? "Sem construtora"}
                          />
                        </TableCell>
                        <TableCell>{doc.empreendimento?.nome ?? "—"}</TableCell>
                        <TableCell>
                          <Badge
                            variant="outline"
                            className={origemBadgeClass(origemLabel)}
                            title={origemLabel}
                          >
                            {origemLabel}
                          </Badge>
                        </TableCell>
                        {!isSolo ? (
                          <TableCell>{equipe?.name ?? "—"}</TableCell>
                        ) : null}
                        {!isSolo ? (
                          <TableCell>
                            <PersonCell
                              name={doc.gerente?.name ?? equipe?.gerente.name ?? "—"}
                            />
                          </TableCell>
                        ) : null}
                        <TableCell>
                          <PersonCell
                            name={
                              compartilhada
                                ? nomesParticipantes(doc.participantes) ||
                                  doc.corretor?.name ||
                                  doc.lead?.corretor?.name ||
                                  "—"
                                : (doc.corretor?.name ?? doc.lead?.corretor?.name ?? "—")
                            }
                          />
                        </TableCell>
                        <TableCell className="whitespace-nowrap">
                          {dateBr(doc.dataVenda || doc.createdAt)}
                        </TableCell>
                        <TableCell className="text-right font-medium tabular-nums whitespace-nowrap">
                          {doc.vgv != null ? brl(doc.vgv) : "—"}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-1">
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              className="h-8"
                              onClick={() => setFluxo(doc)}
                            >
                              Acompanhar
                            </Button>
                            {canEdit ? (
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8"
                                title="Editar venda"
                                onClick={() => void openEdit(doc)}
                              >
                                <Pencil className="h-4 w-4" />
                                <span className="sr-only">Editar venda</span>
                              </Button>
                            ) : null}
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
            <div className="flex flex-col gap-2 border-t px-4 py-3 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
              <span>
                Exibindo {pageItems.length} de {filtered.length} resultado
                {filtered.length === 1 ? "" : "s"}
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  className="inline-flex items-center gap-0.5 rounded-md px-1.5 py-1 text-sm text-muted-foreground transition-colors hover:text-foreground disabled:pointer-events-none disabled:opacity-40 cursor-pointer"
                  disabled={currentPage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  aria-label="Página anterior"
                >
                  <ChevronLeft className="h-4 w-4" />
                  Anterior
                </button>
                <span className="inline-flex h-7 min-w-7 items-center justify-center rounded-md bg-[#E7F4FA] px-2 font-semibold tabular-nums text-[#0B3148]">
                  {currentPage}
                  {totalPages > 1 ? ` / ${totalPages}` : ""}
                </span>
                <button
                  type="button"
                  className="inline-flex items-center gap-0.5 rounded-md px-1.5 py-1 text-sm text-muted-foreground transition-colors hover:text-foreground disabled:pointer-events-none disabled:opacity-40 cursor-pointer"
                  disabled={currentPage >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  aria-label="Próxima página"
                >
                  Próxima
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </>
        )}
      </Card>
      </PagePanel>
      </>
      ) : null}

      <FormDialogShell
        open={editOpen}
        onOpenChange={(open) => {
          if (saving) return;
          setEditOpen(open);
          if (!open) setEditing(null);
        }}
        icon={<Pencil className="h-5 w-5" />}
        title="Editar venda"
        description="A alteração grava na ficha de Documentação — é o mesmo registro."
        className="max-w-2xl"
        footer={
          <FormDialogActions hint="Corretor, gerente, data e VGV ficam iguais em Documentação.">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setEditOpen(false);
                setEditing(null);
              }}
              disabled={saving}
            >
              Cancelar
            </Button>
            <Button type="submit" form="venda-edit-form" disabled={saving}>
              {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Salvar
            </Button>
          </FormDialogActions>
        }
      >
        <form
          id="venda-edit-form"
          onSubmit={(event) => void handleSaveEdit(event)}
          className="flex min-h-0 flex-1 flex-col"
        >
          <FormDialogBody>
            <FormSection title="Venda">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2 sm:col-span-2">
                  <Label htmlFor="venda-cliente">Cliente</Label>
                  <Input
                    id="venda-cliente"
                    value={editForm.nome}
                    onChange={(event) =>
                      setEditForm((prev) => ({
                        ...prev,
                        nome: event.target.value,
                      }))
                    }
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label>Construtora</Label>
                  <Select
                    value={editForm.construtoraId || "__none__"}
                    onValueChange={(value) =>
                      setEditForm((prev) => ({
                        ...prev,
                        construtoraId: value === "__none__" ? "" : value,
                        empreendimentoId: "",
                      }))
                    }
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="__none__">—</SelectItem>
                      {editing?.construtora &&
                      !construtoras.some(
                        (item) => item.id === editing.construtora?.id,
                      ) ? (
                        <SelectItem
                          key={editing.construtora.id}
                          value={editing.construtora.id}
                        >
                          {editing.construtora.nome}
                        </SelectItem>
                      ) : null}
                      {construtoras.map((item) => (
                        <SelectItem key={item.id} value={item.id}>
                          {item.nome}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Empreendimento</Label>
                  <Select
                    value={editForm.empreendimentoId || "__none__"}
                    onValueChange={(value) =>
                      setEditForm((prev) => ({
                        ...prev,
                        empreendimentoId: value === "__none__" ? "" : value,
                      }))
                    }
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="__none__">—</SelectItem>
                      {empreendimentosDaConstrutora.map((item) => (
                        <SelectItem key={item.id} value={item.id}>
                          {item.nome}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Corretor</Label>
                  <Select
                    value={editForm.corretorId || "__none__"}
                    onValueChange={(value) => {
                      const corretorId = value === "__none__" ? "" : value;
                      setEditForm((prev) => ({
                        ...prev,
                        corretorId,
                        gerenteId: isSolo
                          ? ""
                          : corretorId
                            ? gerenteIdOfCorretor(corretorId) || prev.gerenteId
                            : prev.gerenteId,
                      }));
                    }}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="__none__">—</SelectItem>
                      {corretorSelectOptions.map((item) => (
                        <SelectItem key={item.id} value={item.id}>
                          {item.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2 sm:col-span-2">
                  <Label>Participantes e % do VGV</Label>
                  <VendaParticipantesFields
                    participantes={participantesEdit}
                    onChange={setParticipantesEdit}
                    corretores={corretorSelectOptions}
                    gerentes={gerenteSelectOptions}
                    gerenteIdOfCorretor={gerenteIdOfCorretor}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="venda-data">Data da venda</Label>
                  <Input
                    id="venda-data"
                    type="date"
                    value={editForm.dataVenda}
                    onChange={(event) =>
                      setEditForm((prev) => ({
                        ...prev,
                        dataVenda: event.target.value,
                      }))
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="venda-vgv">VGV (R$)</Label>
                  <Input
                    id="venda-vgv"
                    inputMode="numeric"
                    placeholder="0,00"
                    value={editForm.vgv}
                    onChange={(event) =>
                      setEditForm((prev) => ({
                        ...prev,
                        vgv: maskMoneyInput(event.target.value),
                      }))
                    }
                  />
                </div>
              </div>
            </FormSection>
            {editing?.id ? (
              <div className="px-6 pb-4">
                <DocumentosPanel
                  entityType="documentacao"
                  entityId={editing.id}
                  title="Arquivos PDF"
                />
              </div>
            ) : null}
          </FormDialogBody>
        </form>
      </FormDialogShell>
      <VendaUsadoParticipantesDialog
        venda={usadoEditando}
        open={usadoEditando != null}
        onOpenChange={(open) => {
          if (!open) setUsadoEditando(null);
        }}
        onSaved={() => setCarga((n) => n + 1)}
      />
      <FormDialogShell
        open={fluxo != null}
        onOpenChange={(open) => {
          if (!open) setFluxo(null);
        }}
        icon={<Wallet className="h-5 w-5" />}
        title={fluxo?.nome ?? "Venda"}
        description="Jornada do comprador nesta venda."
        className="max-w-5xl"
      >
        {fluxo ? (
          <FormDialogBody className="space-y-5">
            <div className="grid gap-3 sm:grid-cols-4">
              <div className="flex gap-3 rounded-2xl border bg-card px-4 py-3 sm:col-span-2">
                <span className="grid size-9 shrink-0 place-items-center rounded-full bg-sky-500/10 text-sky-700 dark:text-sky-300">
                  <Building2 className="size-4" />
                </span>
                <div className="min-w-0">
                  <p className="text-xs text-muted-foreground">Imóvel</p>
                  <p className="mt-1 truncate text-lg font-semibold">{fluxo.empreendimento?.nome ?? "—"}</p>
                  <p className="truncate text-sm text-muted-foreground">{fluxo.construtora?.nome ?? "Sem construtora"}</p>
                </div>
              </div>
              <div className="flex gap-3 rounded-2xl border bg-card px-4 py-3">
                <span className="grid size-9 shrink-0 place-items-center rounded-full bg-emerald-500/10 text-emerald-700 dark:text-emerald-300">
                  <Banknote className="size-4" />
                </span>
                <div className="min-w-0">
                  <p className="text-xs text-muted-foreground">Valor da venda</p>
                  <p className="mt-1 text-lg font-semibold tabular-nums">{fluxo.vgv != null ? brl(fluxo.vgv) : "—"}</p>
                </div>
              </div>
              <div className="flex gap-3 rounded-2xl border bg-card px-4 py-3">
                <span className="grid size-9 shrink-0 place-items-center rounded-full bg-violet-500/10 text-violet-700 dark:text-violet-300">
                  <UserRound className="size-4" />
                </span>
                <div className="min-w-0">
                  <p className="text-xs text-muted-foreground">Responsável</p>
                  <p className="mt-1 truncate font-semibold">{fluxo.corretor?.name ?? fluxo.lead?.corretor?.name ?? "—"}</p>
                  <p className="truncate text-sm text-muted-foreground">{fluxo.gerente?.name ?? "Sem gerente"}</p>
                </div>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <Badge variant="outline">Crédito · {fluxo.status1 || "—"}</Badge>
              <Badge variant="outline">Venda · {fluxo.status2 || "—"}</Badge>
              <Badge variant="outline">Análise · {dateBr(fluxo.dataAnalise) || "—"}</Badge>
              <Badge variant="outline">Venda em · {dateBr(fluxo.dataVenda) || "—"}</Badge>
              {propostaAceita ? (
                <Badge className="border-transparent bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">
                  Proposta aceita · {propostaAceita.clienteNome} · {brl(propostaAceita.valor)}
                </Badge>
              ) : (
                <Badge variant="outline">Sem proposta aceita</Badge>
              )}
            </div>
            <div>
              <p className="mb-3 text-sm font-medium">Jornada do comprador</p>
              <div className="flex items-stretch overflow-x-auto pb-1">
                {ETAPAS_JORNADA.map((etapa, index) => {
                  const marcadaEm = fluxo.jornada?.[etapa.id] ?? null;
                  const marcada = Boolean(marcadaEm);
                  const EtapaIcon = etapa.icon;
                  return (
                    <div key={etapa.id} className="flex min-w-[8.5rem] flex-1 items-center">
                      <button
                        type="button"
                        disabled={marcandoEtapa}
                        onClick={() => void alternarEtapa(etapa.id)}
                        className={cn(
                          "w-full rounded-2xl border px-3 py-3 text-left transition-colors",
                          marcada
                            ? "border-emerald-500 bg-emerald-500/15"
                            : "bg-card hover:bg-muted",
                        )}
                      >
                        <span
                          className={cn(
                            "grid size-8 place-items-center rounded-full",
                            marcada
                              ? "bg-emerald-500 text-white"
                              : "bg-muted text-muted-foreground",
                          )}
                        >
                          <EtapaIcon className="size-4" />
                        </span>
                        <p className="mt-2 text-sm font-medium">{etapa.nome}</p>
                        <p className="mt-1 text-[11px] tabular-nums text-muted-foreground">
                          {etapa.id === "chaves" && fluxo.empreendimento?.previsaoEntrega
                            ? marcada
                              ? `${dataMarcada(marcadaEm)} · prevista ${dateBr(fluxo.empreendimento.previsaoEntrega)}`
                              : `Prevista ${dateBr(fluxo.empreendimento.previsaoEntrega)}`
                            : marcada
                              ? dataMarcada(marcadaEm)
                              : "Toque para marcar"}
                        </p>
                      </button>
                      {index < ETAPAS_JORNADA.length - 1 ? (
                        <div className="mx-1.5 h-1.5 w-6 shrink-0 overflow-hidden rounded-full bg-muted sm:w-10">
                          <div
                            className={cn(
                              "h-full rounded-full bg-emerald-500 transition-all duration-300",
                              marcada ? "w-full" : "w-0",
                            )}
                          />
                        </div>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            </div>
            <div className="overflow-hidden rounded-2xl border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Plano de pagamento</TableHead>
                    <TableHead className="text-right">Valor</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {(propostaAceita
                    ? [
                        ["Entrada", propostaAceita.entrada],
                        ["FGTS", propostaAceita.fgts],
                        ["Financiamento", propostaAceita.financiamento],
                        ["Parcelas até as chaves", (propostaAceita.preChaves ?? []).reduce((s, n) => s + n, 0) || null],
                        ["Parcelas depois das chaves", (propostaAceita.posChaves ?? []).reduce((s, n) => s + n, 0) || null],
                      ]
                    : [
                        ["Entrada", fluxo.temEntrada ? fluxo.valorEntrada : null],
                        ["FGTS", fluxo.temFgts ? fluxo.valorFgts : null],
                      ]
                  ).map(([nome, valor]) => {
                    const PlanoIcon = iconePlano(String(nome));
                    return (
                    <TableRow key={String(nome)}>
                      <TableCell>
                        <span className="inline-flex items-center gap-2">
                          <PlanoIcon className="size-4 text-muted-foreground" />
                          {nome}
                        </span>
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        {typeof valor === "number" && valor > 0 ? brl(valor) : "—"}
                      </TableCell>
                    </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          </FormDialogBody>
        ) : null}
      </FormDialogShell>
    </div>
  );
}

function enderecoUsado(item: VendaUsado) {
  const imovel = item.imovel;
  return [imovel.logradouro, imovel.numero, imovel.bairro, imovel.cidade]
    .filter(Boolean)
    .join(", ");
}

function VendasUsadosPanel({
  canEdit,
  carga,
  onEditar,
}: {
  canEdit: boolean;
  carga: number;
  onEditar: (venda: VendaUsado) => void;
}) {
  const [items, setItems] = useState<VendaUsado[]>([]);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetchVendasUsado({ status: "vendido" })
      .then((rows) => {
        if (active) setItems(rows);
      })
      .catch((error) => {
        if (active) {
          setErro(
            error instanceof ApiError
              ? error.message
              : "Não foi possível carregar as vendas de usados.",
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [carga]);

  if (loading) {
    return (
      <div className="flex items-center gap-2 py-10 text-sm text-[#5C6B76]">
        <Loader2 className="size-4 animate-spin" />
        Carregando vendas de usados…
      </div>
    );
  }
  if (erro) {
    return <SemConexao title="Vendas de usados" description={erro} />;
  }

  const total = items.reduce((sum, item) => sum + (item.precoVenda ?? 0), 0);

  return (
    <div>
      <div className="mb-4 grid gap-3 md:grid-cols-2">
        <VendaKpi label="Vendidos" value={String(items.length)} icon={Filter} tone="teal" />
        <VendaKpi label="Valor de venda" value={brl(total)} icon={Wallet} tone="blue" />
      </div>
      <div className="overflow-hidden rounded-2xl border bg-card text-card-foreground shadow-sm">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Imóvel</TableHead>
              <TableHead>Responsável</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Valor</TableHead>
              <TableHead />
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="py-8 text-center text-sm text-[#5C6B76]">
                  Nenhum imóvel usado com status vendido.
                </TableCell>
              </TableRow>
            ) : (
              items.map((item) => {
                const compartilhada = vendaComMaisDeUmaParte(item.participantes);
                return (
                <TableRow
                  key={item.id}
                  className={compartilhada ? VENDA_COMPARTILHADA_ROW : undefined}
                  title={compartilhada ? "Venda com mais de uma parte" : undefined}
                >
                  <TableCell>
                    <div className="font-medium text-[#0B3148]">{enderecoUsado(item) || "Imóvel"}</div>
                    <div className="text-xs text-[#8B98A3]">{item.imovel.tipo}</div>
                  </TableCell>
                  <TableCell>
                    {compartilhada
                      ? nomesParticipantes(item.participantes) || item.responsavel?.name || "—"
                      : (item.responsavel?.name ?? "—")}
                  </TableCell>
                  <TableCell>{VENDA_STATUS_LABEL[item.status]}</TableCell>
                  <TableCell>{item.precoVenda != null ? brl(item.precoVenda) : "—"}</TableCell>
                  <TableCell>
                    <div className="flex justify-end gap-1">
                      <Button asChild variant="outline" size="sm">
                        <Link to="/imoveis-usados/vendas/$id" params={{ id: item.id }}>
                          Abrir
                        </Link>
                      </Button>
                      {canEdit ? (
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8"
                          title="Editar participantes"
                          onClick={() => onEditar(item)}
                        >
                          <Pencil className="h-4 w-4" />
                          <span className="sr-only">Editar participantes</span>
                        </Button>
                      ) : null}
                    </div>
                  </TableCell>
                </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}

const TIPO_VENDA_STYLE: Record<string, string> = {
  Lançamento:
    "bg-[#E7F4FA] text-[#0B6E96] ring-[#B7DFF0] dark:bg-sky-400/15 dark:text-sky-200 dark:ring-sky-400/30",
  Usado:
    "bg-[#FFF6E8] text-[#B45309] ring-[#F3D7A8] dark:bg-amber-400/15 dark:text-amber-200 dark:ring-amber-400/30",
  Locação:
    "bg-[#F3EEFF] text-[#6D28D9] ring-[#DDD0FA] dark:bg-violet-400/15 dark:text-violet-200 dark:ring-violet-400/30",
};

function TipoVendaBadge({ tipo }: { tipo: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1 ring-inset",
        TIPO_VENDA_STYLE[tipo] ??
          "bg-[#F4F7F8] text-[#5C6B76] ring-[#E2E8EC] dark:bg-white/10 dark:text-slate-200 dark:ring-white/15",
      )}
    >
      {tipo}
    </span>
  );
}

function VendasTodosPanel({
  lancamentos,
  usados,
  canEdit,
  carga,
  onAcompanhar,
  onEditar,
  onEditarUsado,
  dataDe,
  dataAte,
}: {
  lancamentos: Documentacao[];
  usados: boolean;
  canEdit: boolean;
  carga: number;
  onAcompanhar: (doc: Documentacao) => void;
  onEditar: (doc: Documentacao) => void;
  onEditarUsado: (venda: VendaUsado) => void;
  dataDe: string;
  dataAte: string;
}) {
  const [usadosItems, setUsadosItems] = useState<VendaUsado[]>([]);
  const [loading, setLoading] = useState(usados);
  const [erro, setErro] = useState<string | null>(null);
  const [busca, setBusca] = useState("");

  useEffect(() => {
    if (!usados) return;
    let active = true;
    fetchVendasUsado({ status: "vendido" })
      .then((rows) => {
        if (active) setUsadosItems(rows);
      })
      .catch((error) => {
        if (active) {
          setErro(
            error instanceof ApiError
              ? error.message
              : "Não foi possível carregar as vendas de usados.",
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [usados, carga]);

  if (loading) {
    return (
      <div className="flex items-center gap-2 py-10 text-sm text-[#5C6B76]">
        <Loader2 className="size-4 animate-spin" />
        Carregando vendas…
      </div>
    );
  }
  if (erro) {
    return <SemConexao title="Vendas" description={erro} />;
  }

  const linhas: {
    id: string;
    tipo: string;
    cliente: string;
    referencia: string;
    responsavel: string;
    valor: string;
    dia: string;
    compartilhada: boolean;
    doc?: Documentacao;
    usado?: VendaUsado;
  }[] = [
    ...lancamentos.map((doc) => {
      const compartilhada = vendaComMaisDeUmaParte(doc.participantes);
      return {
      id: `lanc-${doc.id}`,
      tipo: doc.origem === "usado" ? "Usado" : "Lançamento",
      cliente: doc.nome,
      referencia:
        doc.origem === "usado"
          ? doc.matricula || doc.empreendimento?.nome || "Imóvel usado"
          : (doc.empreendimento?.nome ?? "—"),
      responsavel: compartilhada
        ? nomesParticipantes(doc.participantes) ||
          doc.corretor?.name ||
          doc.lead?.corretor?.name ||
          "—"
        : (doc.corretor?.name ?? doc.lead?.corretor?.name ?? "—"),
      valor: doc.vgv != null ? brl(doc.vgv) : "—",
      dia: dateDay(doc.dataVenda) || dateDay(doc.createdAt),
      compartilhada,
      doc,
    };
    }),
    ...usadosItems.map((item) => {
      const compartilhada = vendaComMaisDeUmaParte(item.participantes);
      return {
      id: `usado-${item.id}`,
      tipo: "Usado",
      cliente: item.imovel.proprietario?.nome ?? "—",
      referencia: enderecoUsado(item) || "Imóvel",
      responsavel: compartilhada
        ? nomesParticipantes(item.participantes) || item.responsavel?.name || "—"
        : (item.responsavel?.name ?? "—"),
      valor: item.precoVenda != null ? brl(item.precoVenda) : "—",
      dia: dateDay(item.updatedAt),
      compartilhada,
      usado: item,
    };
    }),
  ].filter((row) => {
    if (!dataDe && !dataAte) return true;
    if (!row.dia) return false;
    if (dataDe && row.dia < dataDe) return false;
    if (dataAte && row.dia > dataAte) return false;
    return true;
  });

  const termo = normalize(busca);
  const visiveis = termo
    ? linhas.filter((row) =>
        [row.tipo, row.cliente, row.referencia, row.responsavel, row.valor]
          .some((value) => normalize(value).includes(termo)),
      )
    : linhas;
  const resumo = ["Lançamento", "Usado", "Locação"]
    .map((tipo) => ({ tipo, total: linhas.filter((row) => row.tipo === tipo).length }))
    .filter((item) => item.total > 0);

  return (
    <div className="overflow-hidden rounded-2xl border bg-card text-card-foreground shadow-sm">
      <div className="flex flex-col gap-3 border-b bg-muted/40 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm font-semibold text-foreground">
            {visiveis.length} {visiveis.length === 1 ? "venda" : "vendas"}
          </span>
          {resumo.map((item) => (
            <span
              key={item.tipo}
              className={cn(
                "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1 ring-inset",
                TIPO_VENDA_STYLE[item.tipo],
              )}
            >
              {item.total}{" "}
              {item.total === 1
                ? item.tipo.toLowerCase()
                : item.tipo === "Locação"
                  ? "locações"
                  : `${item.tipo.toLowerCase()}s`}
            </span>
          ))}
          {linhas.some((row) => row.compartilhada) ? (
            <span className={cn(VENDA_COMPARTILHADA_BADGE, "px-2.5 py-1 text-[11px]")}>
              <span className="size-2 rounded-full bg-violet-500 dark:bg-violet-400" />
              Mais de uma parte
            </span>
          ) : null}
        </div>
        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[#8B98A3]" />
          <Input
            value={busca}
            onChange={(event) => setBusca(event.target.value)}
            placeholder="Cliente, referência ou responsável"
            className="h-10 rounded-xl bg-background pl-9 shadow-sm"
          />
        </div>
      </div>
      <Table>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead className="h-11 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Tipo</TableHead>
            <TableHead className="h-11 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Cliente</TableHead>
            <TableHead className="h-11 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Referência</TableHead>
            <TableHead className="h-11 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Responsável</TableHead>
            <TableHead className="h-11 text-right text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Valor</TableHead>
            <TableHead className="h-11" />
          </TableRow>
        </TableHeader>
        <TableBody>
          {visiveis.length === 0 ? (
            <TableRow>
              <TableCell colSpan={6} className="py-14 text-center text-sm text-muted-foreground">
                {linhas.length === 0
                  ? dataDe || dataAte
                    ? "Nenhuma venda neste período."
                    : "Nenhuma venda nas operações ativas."
                  : "Nenhuma venda encontrada para essa busca."}
              </TableCell>
            </TableRow>
          ) : (
            visiveis.map((row) => (
              <TableRow
                key={row.id}
                className={row.compartilhada ? VENDA_COMPARTILHADA_ROW : "hover:bg-muted/40"}
                title={row.compartilhada ? "Venda com mais de uma parte" : undefined}
              >
                <TableCell className="py-3.5">
                  <TipoVendaBadge tipo={row.tipo} />
                </TableCell>
                <TableCell className="py-3.5">
                  <PersonCell name={row.cliente} />
                </TableCell>
                <TableCell className="max-w-[280px] py-3.5">
                  <span className="line-clamp-2 text-sm text-foreground">{row.referencia}</span>
                </TableCell>
                <TableCell className="py-3.5">
                  <PersonCell name={row.responsavel} />
                </TableCell>
                <TableCell className="py-3.5 text-right text-sm font-semibold tabular-nums text-foreground">
                  {row.valor}
                </TableCell>
                <TableCell className="py-3.5 text-right">
                  <div className="flex justify-end gap-1">
                    {row.doc ? (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="h-8"
                        onClick={() => onAcompanhar(row.doc!)}
                      >
                        Acompanhar
                      </Button>
                    ) : null}
                    {row.usado ? (
                      <Button asChild variant="outline" size="sm" className="h-8">
                        <Link
                          to="/imoveis-usados/vendas/$id"
                          params={{ id: row.usado.id }}
                        >
                          Abrir
                        </Link>
                      </Button>
                    ) : null}
                    {canEdit && row.doc ? (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8"
                        title="Editar venda"
                        onClick={() => void onEditar(row.doc!)}
                      >
                        <Pencil className="h-4 w-4" />
                        <span className="sr-only">Editar venda</span>
                      </Button>
                    ) : null}
                    {canEdit && row.usado ? (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8"
                        title="Editar participantes"
                        onClick={() => onEditarUsado(row.usado!)}
                      >
                        <Pencil className="h-4 w-4" />
                        <span className="sr-only">Editar participantes</span>
                      </Button>
                    ) : null}
                  </div>
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    </div>
  );
}

function erroLinhaVenda(linha: {
  lead: string;
  corretor: string;
  identificador: string;
  dataVenda: string;
  construtora: string;
  empreendimento: string;
  vgv: number;
}) {
  if (!linha.lead) return "Lead obrigatório";
  if (!linha.corretor) return "Nome do usuário obrigatório";
  if (!/^USR\d+$/i.test(linha.identificador.trim())) return "Identificador obrigatório (USR01)";
  if (!linha.dataVenda) return "Data de venda inválida";
  if (!linha.construtora) return "Construtora obrigatória";
  if (!linha.empreendimento) return "Empreendimento obrigatório";
  if (linha.vgv <= 0) return "VGV obrigatório";
  return "";
}

function dataBr(iso: string) {
  const [ano, mes, dia] = iso.split("-");
  if (!ano || !mes || !dia) return iso || "—";
  return `${dia}/${mes}/${ano}`;
}

function ImportarVendasButton({ onImported }: { onImported: () => void }) {
  const [aberto, setAberto] = useState(false);
  const [confirmar, setConfirmar] = useState(false);
  const [arquivo, setArquivo] = useState("");
  const [linhas, setLinhas] = useState<Awaited<ReturnType<typeof lerPlanilhaVendas>>>([]);
  const [enviando, setEnviando] = useState(false);
  const arquivoRef = useRef<HTMLInputElement>(null);

  async function escolher(file: File) {
    try {
      const lidas = await lerPlanilhaVendas(file);
      if (lidas.length === 0) {
        toast.error("A planilha não tem linhas de venda.");
        return;
      }
      setArquivo(file.name);
      setLinhas(lidas);
      setAberto(false);
      setConfirmar(true);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Não foi possível ler a planilha.");
    }
  }

  async function confirmarImportacao() {
    const validas = linhas.filter((linha) => !erroLinhaVenda(linha));
    if (validas.length === 0) return;
    setEnviando(true);
    try {
      const resultado = await importarVendasPlanilha(validas);
      if (resultado.criadas > 0) onImported();
      if (resultado.erros.length === 0) {
        toast.success(`${resultado.criadas} venda(s) importada(s).`);
        setConfirmar(false);
      } else {
        toast.error(
          `${resultado.criadas} importada(s). ${resultado.erros[0].mensagem} (linha ${resultado.erros[0].linha}).`,
        );
      }
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Não foi possível importar a planilha.");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <>
      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={enviando}
        onClick={() => setAberto(true)}
        className="!h-9 !rounded-lg border border-[#E2E8EC] bg-white px-3 text-[13px] font-medium text-[#16324A] shadow-none hover:border-[#B7D7E6] hover:bg-[#F3FAFD] hover:text-[#16324A]"
      >
        {enviando ? (
          <Loader2 className="mr-1.5 size-3.5 animate-spin" />
        ) : (
          <Upload className="mr-1.5 size-3.5 text-[#079ED4]" />
        )}
        Importar
      </Button>
      <input
        ref={arquivoRef}
        type="file"
        accept=".xlsx,.xls"
        className="hidden"
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (file) {
            setAberto(false);
            void escolher(file);
          }
        }}
      />
      <Dialog open={aberto} onOpenChange={setAberto}>
        <DialogContent className="flex max-h-[90vh] max-w-2xl flex-col gap-0 overflow-hidden p-0">
          <DialogHeader className="flex-row items-start gap-3 space-y-0 border-b px-6 py-5 text-left">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-[#079ed4] text-white">
              <Upload className="size-5" />
            </span>
            <div>
              <DialogTitle>Importar vendas</DialogTitle>
              <DialogDescription className="mt-1">
                Use o padrão abaixo para o arquivo ser lido corretamente. Preferível Excel (.xlsx).
              </DialogDescription>
            </div>
          </DialogHeader>
          <div className="space-y-4 overflow-auto px-6 py-5 text-sm">
            <div className="overflow-hidden rounded-2xl border">
              <div className="border-b px-4 py-3">
                <p className="font-semibold">Colunas, nessa ordem</p>
                <p className="text-xs text-muted-foreground">A primeira linha do modelo já traz esses títulos.</p>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="bg-[#079ed4]/10 text-left text-[#075a82]">
                      <th className="px-3 py-2 font-medium">Lead</th>
                      <th className="px-3 py-2 font-medium">Nome do usuário</th>
                      <th className="px-3 py-2 font-medium">Identificador</th>
                      <th className="px-3 py-2 font-medium">Equipe</th>
                      <th className="px-3 py-2 font-medium">Data de venda</th>
                      <th className="px-3 py-2 font-medium">Construtora</th>
                      <th className="px-3 py-2 font-medium">Empreendimento</th>
                      <th className="px-3 py-2 font-medium">VGV</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr className="border-t">
                      <td className="px-3 py-2.5">Eduardo Cliente</td>
                      <td className="px-3 py-2.5">Marina Alves</td>
                      <td className="px-3 py-2.5">USR01</td>
                      <td className="px-3 py-2.5">Equipe Centro</td>
                      <td className="px-3 py-2.5 tabular-nums">24/11/2026</td>
                      <td className="px-3 py-2.5">Construtora Alfa</td>
                      <td className="px-3 py-2.5">Residencial Vida</td>
                      <td className="px-3 py-2.5 tabular-nums">250000</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
            <div className="rounded-2xl border">
              <div className="flex items-center gap-2 border-b px-4 py-3">
                <ClipboardList className="size-4 text-[#079ed4]" />
                <p className="font-semibold">Regras</p>
              </div>
              <ul className="space-y-3 px-4 py-3 text-muted-foreground">
                <li className="flex gap-2">
                  <Check className="mt-0.5 size-4 shrink-0 text-[#079ed4]" />
                  <span>Lead, nome do usuário, identificador, data de venda, construtora, empreendimento e VGV são obrigatórios. Equipe é opcional.</span>
                </li>
                <li className="flex gap-2">
                  <Users className="mt-0.5 size-4 shrink-0 text-[#079ed4]" />
                  <span>A venda vincula pelo identificador (USR01), não pelo nome. Usuário e equipe precisam já existir. Construtora e empreendimento são criados se faltarem.</span>
                </li>
                <li className="flex gap-2">
                  <Building2 className="mt-0.5 size-4 shrink-0 text-[#079ed4]" />
                  <span>Uma linha = uma venda, já marcada como aprovada e vendida.</span>
                </li>
              </ul>
            </div>
            <div className="flex gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-amber-950">
              <Ban className="mt-0.5 size-4 shrink-0" />
              <div>
                <p className="font-semibold">Não incluir</p>
                <p className="mt-0.5 text-xs opacity-90">
                  Cliente, proposta, documentação ou status. A venda entra já marcada como vendida.
                </p>
              </div>
            </div>
            <UploadCard
              icon={<FileSpreadsheet className="size-4" />}
              title="Planilha"
              description="Excel com as vendas, uma linha por venda."
            >
              <UploadDropzone
                accept=".xlsx,.xls"
                busy={enviando}
                title="Arraste a planilha ou clique para enviar"
                hint="O arquivo é lido antes da confirmação"
                formats="XLSX ou XLS"
                onFiles={(files) => {
                  const file = files[0];
                  if (!file) return;
                  setAberto(false);
                  void escolher(file);
                }}
              />
            </UploadCard>
          </div>
          <DialogFooter className="gap-2 border-t px-6 py-4 sm:gap-2">
            <Button type="button" variant="outline" className="rounded-full" onClick={baixarModeloVendas}>
              <FileSpreadsheet className="size-4" />
              Baixar modelo Excel
            </Button>
            <Button
              type="button"
              className="rounded-full bg-[#079ed4] hover:bg-[#075a82]"
              disabled={enviando}
              onClick={() => arquivoRef.current?.click()}
            >
              {enviando ? <Loader2 className="size-4 animate-spin" /> : <Upload className="size-4" />}
              Escolher arquivo
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <Dialog open={confirmar} onOpenChange={setConfirmar}>
        <DialogContent className="flex max-h-[85vh] max-w-3xl flex-col">
          <DialogHeader>
            <DialogTitle>Confirmar importação</DialogTitle>
            <DialogDescription>
              {arquivo ? `Arquivo: ${arquivo}. ` : ""}
              Formato: Lead, Nome do usuário, Identificador, Equipe, Data de venda, Construtora, Empreendimento e VGV.
            </DialogDescription>
          </DialogHeader>
          <p className="text-xs text-muted-foreground">
            {linhas.filter((linha) => !erroLinhaVenda(linha)).length} venda(s) pronta(s) para importar.
          </p>
          <div className="min-h-0 flex-1 overflow-auto rounded-md border">
            <table className="w-full text-sm">
              <thead className="sticky top-0 bg-[var(--logo-wash)] backdrop-blur">
                <tr className="border-b text-left text-muted-foreground">
                  <th className="p-2 font-medium">#</th>
                  <th className="p-2 font-medium">Lead</th>
                  <th className="p-2 font-medium">Nome do usuário</th>
                  <th className="p-2 font-medium">Identificador</th>
                  <th className="p-2 font-medium">Equipe</th>
                  <th className="p-2 font-medium">Data</th>
                  <th className="p-2 font-medium">Construtora</th>
                  <th className="p-2 font-medium">Empreendimento</th>
                  <th className="p-2 font-medium">VGV</th>
                  <th className="p-2 font-medium">Status</th>
                </tr>
              </thead>
              <tbody>
                {linhas.map((linha, index) => {
                  const erro = erroLinhaVenda(linha);
                  return (
                    <tr key={`${linha.corretor}-${index}`} className={cn("border-b last:border-0", erro && "bg-destructive/5")}>
                      <td className="p-2 tabular-nums text-muted-foreground">{index + 1}</td>
                      <td className="p-2">{linha.lead || "—"}</td>
                      <td className="p-2">{linha.corretor || "—"}</td>
                      <td className="p-2">{linha.identificador || "—"}</td>
                      <td className="p-2">{linha.equipe || "—"}</td>
                      <td className="p-2 tabular-nums">{dataBr(linha.dataVenda)}</td>
                      <td className="p-2">{linha.construtora || "—"}</td>
                      <td className="p-2">{linha.empreendimento || "—"}</td>
                      <td className="p-2 tabular-nums">{linha.vgv > 0 ? linha.vgv.toLocaleString("pt-BR") : "—"}</td>
                      <td className={cn("p-2 font-medium", erro ? "text-destructive" : "text-emerald-600")}>
                        {erro || "OK"}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <DialogFooter className="gap-2 sm:gap-2">
            <Button type="button" variant="outline" className="rounded-full" onClick={() => setConfirmar(false)}>
              Cancelar
            </Button>
            <Button
              type="button"
              className="rounded-full bg-[#079ed4] hover:bg-[#075a82]"
              disabled={enviando || linhas.every((linha) => erroLinhaVenda(linha))}
              onClick={() => void confirmarImportacao()}
            >
              {enviando ? <Loader2 className="size-4 animate-spin" /> : null}
              Importar {linhas.filter((linha) => !erroLinhaVenda(linha)).length}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

function VendasLocacaoPanel() {
  return (
    <div className="rounded-2xl border bg-card px-6 py-14 text-center text-sm text-muted-foreground shadow-sm">
      Nenhuma locação cadastrada.
    </div>
  );
}
