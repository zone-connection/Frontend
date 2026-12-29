import { createFileRoute, useNavigate } from "@tanstack/react-router";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
} from "react";
import { PageHeader } from "@/components/app-shell";
import { UploadCard, UploadDropzone } from "@/components/upload-card";
import { FinanceKpiCard } from "@/components/finance-kpi-card";
import { PagePanel, PanelLink } from "@/components/page-panel";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { SkeletonTableRows } from "@/components/skeletons";
import { useDeferredLoading } from "@/hooks/use-deferred-loading";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { TablePager } from "@/components/table-pager";
import { useTablePager } from "@/lib/use-table-pager";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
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
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  FormDialogActions,
  FormDialogBody,
  FormDialogShell,
  FormSection,
} from "@/components/form-dialog";
import { brl } from "@/lib/crm-types";
import {
  formatMoneyInput,
  maskMoneyInput,
  parseOptionalMoneyInput,
} from "@/lib/money-input";
import { getSession } from "@/lib/auth";
import { canViewTeamData, isCorretorLike } from "@/lib/permissions";
import { sessionHasModuleVerb } from "@/lib/user-permissions";
import {
  participantesIniciais,
  participantesParaApi,
  validarParticipantesForm,
  VendaParticipantesFields,
  type ParticipanteVendaForm,
} from "@/components/venda-participantes-fields";
import { TableSortSelect } from "@/components/table-sort-select";
import {
  DEFAULT_TABLE_SORT,
  sortByTableOrder,
  type TableSort,
} from "@/lib/table-sort";
import { useLeads } from "@/lib/leads-store";
import { useCatalog } from "@/lib/catalog-store";
import type { CatalogType } from "@/lib/catalog-api";
import { ApiError } from "@/lib/api";
import { DocumentosPanel } from "@/components/documentos-panel";
import {
  formatPhone,
  isValidPhone,
  PHONE_INVALID_MESSAGE,
  PHONE_PLACEHOLDER,
} from "@/lib/phone";
import {
  createDocumentacao,
  deleteDocumentacao,
  fetchDocumentacaoCorretores,
  fetchDocumentacoes,
  updateDocumentacao,
  displayFonte,
  type CreateDocumentacaoInput,
  type Documentacao,
  type DocumentacaoCorretor,
} from "@/lib/documentacao-api";
import { fetchPropostas, type Proposta } from "@/lib/propostas-api";
import { PropostaCadastroDialog } from "@/components/propostas-page";
import {
  dedupeStatusOptions,
  docPipelineFromStatus1,
  isStatusAnalise,
  isStatusVendido,
  matchesDocPipelineStatus,
  pickCatalogLabel,
  status1Group,
  statusesMatch,
  type DocPipelineStatus,
} from "@/lib/documentacao-status";
import { celebrateAfterDocumentacao } from "@/lib/celebrations";

import {
  dedupeImportDocs,
  downloadDocumentacaoImportTemplate,
  exportDocumentacoesToExcel,
  exportDocumentacoesToPdf,
  normalizePersonName,
  parseDocumentacoesFile,
  type ParsedImportDoc,
} from "@/lib/documentacao-io";
import {
  CONSTRUTORA_CORES_PRESET,
  construtoraBadgeStyle,
  createConstrutora,
  fetchConstrutoras,
  type Construtora,
} from "@/lib/construtoras-api";
import {
  createEmpreendimento,
  fetchEmpreendimentos,
  type Empreendimento,
} from "@/lib/empreendimentos-api";
import { createUser } from "@/lib/users-api";
import { CorPicker } from "@/components/cor-picker";
import { ColorSwatchButton } from "@/components/color-swatch-button";
import { catalogColorName } from "@/lib/catalog-colors";
import { fetchEquipeGerentes, type EquipeOptionUser } from "@/lib/equipes-api";
import { fetchProprietarios, type Proprietario } from "@/lib/captacao-api";
import {
  fetchInteressadosUsado,
  type InteressadoUsado,
} from "@/lib/imoveis-usados-api";
import {
  FolderOpen,
  Plus,
  Trash2,
  Pencil,
  Eye,
  MoreHorizontal,
  Building,
  Building2,
  Landmark,
  KeyRound,
  CalendarDays,
  Filter,
  Search,
  X,
  Upload,
  Download,
  FileSpreadsheet,
  FileText,
  CheckCircle2,
  XCircle,
  Clock3,
  Wallet,
  Lock,
  LockOpen,
  UserRound,
  Users,
  ClipboardList,
  RotateCcw,
  ChevronDown,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { SOFT_BTN } from "@/lib/soft-btn";
import {
  FILTER_BAR_SURFACE,
  FILTER_CLEAR_BTN,
  FILTER_CONTROL,
  FILTER_LABEL,
  FILTER_SEARCH_ICON,
  TABLE_LUX,
  TABLE_SHELL,
} from "@/lib/filter-bar";
import {
  catalogColorBadgeClass,
  catalogColorBadgeStyle,
  isHexColor,
  STATUS_CHIP_CLASS,
} from "@/lib/catalog-colors";
import {
  Sheet,
  SheetContent,
  SheetTrigger,
} from "@/components/ui/sheet";
import { IdSearchSelect } from "@/components/id-search-select";
import { DocumentacaoPropostaPainel } from "@/components/documentacao-proposta-painel";

const DOC_STATUS_CHIP = cn(STATUS_CHIP_CLASS, "justify-start text-left");

function DocCatalogBadge({
  type,
  label,
  colorByLabel,
}: {
  type: Extract<
    CatalogType,
    "documentacao_status1" | "documentacao_status2" | "documentacao_fonte"
  >;
  label: string;
  colorByLabel: (type: CatalogType, label: string) => string;
}) {
  const color = colorByLabel(type, label);
  if (isHexColor(color)) {
    return (
      <Badge
        variant="secondary"
        className={cn(DOC_STATUS_CHIP, "border-transparent font-normal")}
        style={construtoraBadgeStyle(color)}
        title={label}
      >
        {label}
      </Badge>
    );
  }
  return (
    <Badge
      className={cn(
        catalogColorBadgeClass(color),
        "justify-start text-left font-normal",
      )}
      style={catalogColorBadgeStyle(color)}
      title={label}
    >
      {label}
    </Badge>
  );
}

const DOC_PERSON_CHIP = cn(STATUS_CHIP_CLASS, "border-transparent font-normal");

type DocumentacaoSearch = {
  status?: DocPipelineStatus;
};

function parseDocStatusSearch(value: unknown): DocPipelineStatus | undefined {
  if (value === "aprovado" || value === "reprovado" || value === "analise") {
    return value;
  }
  return undefined;
}

function status1FromPipeline(status: DocPipelineStatus | undefined): string {
  if (status === "aprovado") return "Aprovado";
  if (status === "reprovado") return "Reprovado";
  if (status === "analise") return "Em análise";
  return "__all__";
}

function matchesStatus1Filter(docStatus: string, filter: string): boolean {
  if (filter === "__all__") return true;
  const pipeline = docPipelineFromStatus1(filter);
  if (pipeline) return matchesDocPipelineStatus(docStatus, pipeline);
  return statusesMatch(docStatus, filter);
}

export const Route = createFileRoute("/_app/documentacao")({
  head: () => ({ meta: [{ title: "Documentação — Zone Connection" }] }),
  validateSearch: (search: Record<string, unknown>): DocumentacaoSearch => ({
    status: parseDocStatusSearch(search.status),
  }),
  component: DocumentacaoPage,
});

function creditUserLabel(user: { name: string; role?: string | null }) {
  if (user.role === "gerente") return `${user.name} · Gerente`;
  if (user.role === "treinee") return `${user.name} · Treinee`;
  return user.name;
}

type FormState = {
  leadId: string;
  nome: string;
  construtoraId: string;
  empreendimentoId: string;
  origem: "lancamento" | "usado";
  proprietarioId: string;
  interessadoId: string;
  matricula: string;
  fonte: string;
  status1: string;
  status2: string;
  corretorId: string;
  gerenteId: string;
  /** YYYY-MM-DD — cadastro retroativo. */
  createdAt: string;
  dataAnalise: string;
  dataVenda: string;
  vgv: string;
  propostaId: string;
  vendaSemProposta: boolean;
  obs: string;
  temEntrada: boolean;
  valorEntrada: string;
  temFgts: boolean;
  valorFgts: string;
  temDependente: boolean;
};

const emptyForm = (): FormState => ({
  leadId: "",
  nome: "",
  construtoraId: "",
  empreendimentoId: "",
  origem: "lancamento",
  proprietarioId: "",
  interessadoId: "",
  matricula: "",
  fonte: "",
  status1: "",
  status2: "",
  corretorId: "",
  gerenteId: "",
  createdAt: todayDateInput(),
  dataAnalise: "",
  dataVenda: "",
  vgv: "",
  propostaId: "",
  vendaSemProposta: false,
  obs: "",
  temEntrada: false,
  valorEntrada: "",
  temFgts: false,
  valorFgts: "",
  temDependente: false,
});

function todayDateInput(): string {
  return new Date().toISOString().slice(0, 10);
}

function toDateInput(value: string | null | undefined): string {
  if (!value) return "";
  return value.slice(0, 10);
}

type DocPeriodo =
  | "todos"
  | "7d"
  | "30d"
  | "mes"
  | "bimestre"
  | "trimestre"
  | "semestre"
  | "anual"
  | "custom";
type DocCampoData = "createdAt" | "dataAnalise" | "dataVenda";

const PERIODO_DOC_OPTIONS: { value: DocPeriodo; label: string }[] = [
  { value: "todos", label: "Todo o período" },
  { value: "7d", label: "Últimos 7 dias" },
  { value: "30d", label: "Últimos 30 dias" },
  { value: "mes", label: "Mês" },
  { value: "bimestre", label: "Bimestre" },
  { value: "trimestre", label: "Trimestre" },
  { value: "semestre", label: "Semestre" },
  { value: "anual", label: "Ano" },
  { value: "custom", label: "Personalizado" },
];

const PERIODO_SPAN_MESES: Partial<Record<DocPeriodo, number>> = {
  mes: 1,
  bimestre: 2,
  trimestre: 3,
  semestre: 6,
  anual: 12,
};

const PERIODO_RECORTE_LABEL: Partial<Record<DocPeriodo, string>> = {
  mes: "Mês",
  bimestre: "Bimestre",
  trimestre: "Trimestre",
  semestre: "Semestre",
  anual: "Ano",
};

const PERIODO_KPI_LABEL: Partial<Record<DocPeriodo, string>> = {
  mes: "No mês",
  bimestre: "No bimestre",
  trimestre: "No trimestre",
  semestre: "No semestre",
  anual: "No ano",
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

function isRecortePeriodo(periodo: DocPeriodo): boolean {
  return PERIODO_SPAN_MESES[periodo] != null;
}

function pad2(n: number) {
  return String(n).padStart(2, "0");
}

function snapMonth(month: number, span: number) {
  return Math.floor((month - 1) / span) * span + 1;
}

function snapYearMonth(ym: string, periodo: DocPeriodo): string {
  const span = PERIODO_SPAN_MESES[periodo];
  if (!span) return ym;
  const [y, m] = ym.split("-").map(Number);
  const year = y || new Date().getFullYear();
  const start = snapMonth(m || 1, span);
  return `${year}-${pad2(start)}`;
}

const CAMPO_DATA_OPTIONS: { value: DocCampoData; label: string }[] = [
  { value: "createdAt", label: "Cadastro" },
  { value: "dataAnalise", label: "Análise" },
  { value: "dataVenda", label: "Venda" },
];

function toIsoDay(d: Date) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function currentYearMonth(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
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

function formatRecorteLabel(periodo: DocPeriodo, ym: string): string {
  const [y, m] = ym.split("-").map(Number);
  const year = y || new Date().getFullYear();
  const span = PERIODO_SPAN_MESES[periodo] ?? 1;
  const start = snapMonth(m || 1, span);
  if (periodo === "anual") return String(year);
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

function listRecorteOptions(
  periodo: DocPeriodo,
  createdAts: string[],
): { value: string; label: string }[] {
  const span = PERIODO_SPAN_MESES[periodo] ?? 1;
  const set = new Set<string>();
  const now = new Date();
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
    const day = toDateInput(createdAt);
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
      label: formatRecorteLabel(periodo, value),
    }));
}

function resolveDocPeriodRange(
  periodo: DocPeriodo,
  de: string,
  ate: string,
  mes: string,
): { de: string | null; ate: string | null } {
  if (periodo === "todos") return { de: null, ate: null };
  if (periodo === "custom") {
    return { de: de || null, ate: ate || null };
  }
  const today = new Date();
  today.setHours(12, 0, 0, 0);
  if (periodo === "7d") {
    const from = new Date(today);
    from.setDate(from.getDate() - 6);
    return { de: toIsoDay(from), ate: toIsoDay(today) };
  }
  if (periodo === "30d") {
    const from = new Date(today);
    from.setDate(from.getDate() - 29);
    return { de: toIsoDay(from), ate: toIsoDay(today) };
  }
  const span = PERIODO_SPAN_MESES[periodo] ?? 1;
  const [y, m] = snapYearMonth(mes || currentYearMonth(), periodo)
    .split("-")
    .map(Number);
  const year = y || today.getFullYear();
  const month = m || today.getMonth() + 1;
  const from = new Date(year, month - 1, 1);
  const to = new Date(year, month - 1 + span, 0);
  return { de: toIsoDay(from), ate: toIsoDay(to) };
}

function docDateDay(doc: Documentacao, campo: DocCampoData): string | null {
  if (campo === "createdAt") return toDateInput(doc.createdAt);
  if (campo === "dataAnalise") return toDateInput(doc.dataAnalise);
  return toDateInput(doc.dataVenda);
}

function dayInRange(
  day: string | null,
  range: { de: string | null; ate: string | null },
): boolean {
  if (!range.de && !range.ate) return true;
  if (!day) return false;
  if (range.de && day < range.de) return false;
  if (range.ate && day > range.ate) return false;
  return true;
}

/** Igual dashboard/vendas: dataVenda; se vazia, cadastro da ficha. */
function docVendaDay(doc: Documentacao): string | null {
  return toDateInput(doc.dataVenda) || toDateInput(doc.createdAt);
}

function formatDayBr(iso: string) {
  return new Date(iso + "T12:00:00").toLocaleDateString("pt-BR");
}

/** Aparece em Em análise e Reprovado; some ao aprovar ou dar perda. */
function diasEmAnaliseLabel(doc: Documentacao): string | null {
  const group = status1Group(doc.status1);
  if (group !== "analise" && group !== "reprovado") return null;
  const day = toDateInput(doc.dataAnalise) || toDateInput(doc.createdAt);
  if (!day) return null;
  const start = new Date(`${day}T12:00:00`);
  if (Number.isNaN(start.getTime())) return null;
  const now = new Date();
  const today = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
    12,
  );
  const days = Math.max(
    0,
    Math.round((today.getTime() - start.getTime()) / 86_400_000),
  );
  const duracao =
    days === 0 ? "hoje" : days === 1 ? "1 dia" : `${days} dias`;
  return `${duracao} · ${formatDayBr(day)}`;
}

function DocumentacaoPage() {
  const navigate = useNavigate();
  const routeSearch = Route.useSearch();
  const user = getSession();
  const isSolo = user?.tenant?.plano === "solo";
  const isManager = user ? canViewTeamData(user.role) : false;
  const showTeamFilters = isManager && !isSolo;
  const isAdmin = user?.role === "admin";
  const isGerente = user?.role === "gerente";
  const canOwnCarteira = isAdmin || isGerente;

  const docPermitido = (verb: "view" | "create" | "edit" | "delete") =>
    sessionHasModuleVerb(user, "documentacao", verb);
  const canCreateDoc =
    docPermitido("create") &&
    (user?.role !== "corretor" ||
      user.permissions?.actions?.["documentacao.create"] === true);
  const canMutateDocs = docPermitido("delete");
  const canEditDocs = docPermitido("edit");
  const { assignees, leads, requestLeads } = useLeads();
  const {
    documentacaoFontes,
    documentacaoStatus1,
    documentacaoStatus2,
    addItem,
    colorByLabel,
  } = useCatalog();
  const fonteCatalog = documentacaoFontes;
  const status1Catalog = documentacaoStatus1;
  const status2Catalog = documentacaoStatus2;
  const canQuickCreateEmpreendimento = sessionHasModuleVerb(
    user,
    "imoveis",
    "create",
  );
  const canCreateStatus = true;

  const [items, setItems] = useState<Documentacao[]>([]);
  const [docCorretores, setDocCorretores] = useState<DocumentacaoCorretor[]>(
    [],
  );
  const [construtoras, setConstrutoras] = useState<Construtora[]>([]);
  const [empreendimentos, setEmpreendimentos] = useState<Empreendimento[]>([]);
  const [gerentes, setGerentes] = useState<EquipeOptionUser[]>([]);
  const [loading, setLoading] = useState(true);
  const showDocSkeleton = useDeferredLoading(loading && items.length === 0);
  const [filterCorretorId, setFilterCorretorId] = useState<string>("__all__");
  const [filterSearch, setFilterSearch] = useState("");
  const [sort, setSort] = useState<TableSort>(DEFAULT_TABLE_SORT);
  const [filterStatus1, setFilterStatus1] = useState(() =>
    status1FromPipeline(routeSearch.status),
  );
  const [filterStatus2, setFilterStatus2] = useState("__all__");
  const [filterFonte, setFilterFonte] = useState("__all__");
  const [filterConstrutoraId, setFilterConstrutoraId] = useState("__all__");
  const [filterEmpreendimentoId, setFilterEmpreendimentoId] =
    useState("__all__");
  const [filterTipo, setFilterTipo] = useState("__all__");
  const [filterGerenteId, setFilterGerenteId] = useState("__all__");
  /** Analista: padrão “todo período” para não esconder fichas de outros cargos. */
  const [filterPeriodo, setFilterPeriodo] = useState<DocPeriodo>(() =>
    getSession()?.role === "analista" ? "todos" : "mes",
  );
  const [filterMes, setFilterMes] = useState(currentYearMonth);
  const [filterCampoData, setFilterCampoData] =
    useState<DocCampoData>("createdAt");
  const [filterDataDe, setFilterDataDe] = useState("");
  const [filterDataAte, setFilterDataAte] = useState("");
  const [filterVendaDe, setFilterVendaDe] = useState("");
  const [filterVendaAte, setFilterVendaAte] = useState("");
  const [filterSomenteVgv, setFilterSomenteVgv] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);

  const importInputRef = useRef<HTMLInputElement>(null);
  const [importHelpOpen, setImportHelpOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [importRows, setImportRows] = useState<ParsedImportDoc[]>([]);
  const [importParsing, setImportParsing] = useState(false);
  const [importSaving, setImportSaving] = useState(false);
  const [importFileName, setImportFileName] = useState("");

  const [open, setOpen] = useState(false);
  const [abaDoc, setAbaDoc] = useState<"ficha" | "proposta">("ficha");
  const [proprietarios, setProprietarios] = useState<Proprietario[]>([]);
  const [interessadosUsado, setInteressadosUsado] = useState<InteressadoUsado[]>(
    [],
  );
  const [createLocked, setCreateLocked] = useState(false);
  const [leaveCreateOpen, setLeaveCreateOpen] = useState(false);
  const [formMode, setFormMode] = useState<"create" | "edit" | "view">(
    "create",
  );
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [participantesDoc, setParticipantesDoc] = useState<
    ParticipanteVendaForm[]
  >([]);
  const [participantesBase, setParticipantesBase] = useState("");
  const [propostas, setPropostas] = useState<Proposta[]>([]);
  const [propostaFormOpen, setPropostaFormOpen] = useState(false);
  const [propostaValoresId, setPropostaValoresId] = useState<string | null>(
    null,
  );
  const propostaEscolhida =
    propostas.find((item) => item.id === form.propostaId) ?? null;

  useEffect(() => {
    if (!open) return;
    let ativo = true;
    void fetchPropostas()
      .then((lista) => {
        if (!ativo) return;
        setPropostas((atual) => {
          const extras = atual.filter(
            (item) => !lista.some((salva) => salva.id === item.id),
          );
          return [...extras, ...lista];
        });
      })
      .catch(() => {
        if (ativo) setPropostas((atual) => atual);
      });
    return () => {
      ativo = false;
    };
  }, [open]);
  const [saving, setSaving] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);
  const [deletingBulk, setDeletingBulk] = useState(false);

  const [quickOpen, setQuickOpen] = useState(false);
  const [quickNome, setQuickNome] = useState("");
  const [quickContato, setQuickContato] = useState("");
  const [quickCor, setQuickCor] = useState("");
  const [quickSaving, setQuickSaving] = useState(false);

  const [empOpen, setEmpOpen] = useState(false);
  const [empNome, setEmpNome] = useState("");
  const [empCidade, setEmpCidade] = useState("");
  const [empCor, setEmpCor] = useState("");
  const [empSaving, setEmpSaving] = useState(false);

  const [statusOpen, setStatusOpen] = useState<"status1" | "status2" | null>(
    null,
  );
  const [statusLabel, setStatusLabel] = useState("");
  const [fonteOpen, setFonteOpen] = useState(false);
  const [fonteLabel, setFonteLabel] = useState("");

  const corretorOptions = useMemo(() => {
    // Lista dedicada da API de documentação (todos os corretores ativos).
    const source =
      docCorretores.length > 0
        ? docCorretores.map((c) => ({
            id: c.id,
            name: c.name,
            role: c.role,
            cor: c.cor,
            gerenteId: c.gerenteId,
            gerente: c.gerente,
          }))
        : assignees.filter(
            (a) =>
              !a.role ||
              isCorretorLike(a.role) ||
              a.role === "gerente" ||
              (canOwnCarteira && a.role === "admin" && a.id === user?.id),
          );
    if (user?.role !== "gerente" || !user.id) return source;
    return source.filter(
      (person) => person.id === user.id || person.gerenteId === user.id,
    );
  }, [docCorretores, assignees, canOwnCarteira, user?.id, user?.role]);
  const gerenteOptions = useMemo<EquipeOptionUser[]>(() => {
    if (user?.role === "gerente" && user.id) {
      return [
        {
          id: user.id,
          name: user.name,
          email: "",
          status: "ativo" as const,
        },
      ];
    }
    const options =
      gerentes.length > 0
        ? gerentes
        : assignees
            .filter((a) => a.role === "gerente" || a.role === "admin")
            .map((a) => ({
              id: a.id,
              name: a.name,
              email: "",
              status: "ativo" as const,
            }));
    const fromCorretorEquipe = assignees.flatMap((a) =>
      a.gerente
        ? [
            {
              id: a.gerente.id,
              name: a.gerente.name,
              email: "",
              status: "ativo" as const,
            },
          ]
        : [],
    );
    const managerFromDocs = items.flatMap((doc) =>
      doc.gerente
        ? [
            {
              id: doc.gerente.id,
              name: doc.gerente.name,
              email: "",
              status: "ativo" as const,
            },
          ]
        : [],
    );
    return [...options, ...fromCorretorEquipe, ...managerFromDocs].filter(
      (option, index, all) =>
        all.findIndex((candidate) => candidate.id === option.id) === index,
    );
  }, [gerentes, assignees, items, user?.id, user?.name, user?.role]);

  const filteredEmpreendimentos = useMemo(() => {
    if (!form.construtoraId) return empreendimentos;
    return empreendimentos.filter(
      (e) => !e.construtoraId || e.construtoraId === form.construtoraId,
    );
  }, [empreendimentos, form.construtoraId]);

  const status1Options = useMemo(() => {
    return dedupeStatusOptions(
      [...status1Catalog, form.status1],
      "status1",
    );
  }, [status1Catalog, form.status1]);

  const status2Options = useMemo(() => {
    return dedupeStatusOptions(
      [...status2Catalog, form.status2],
      "status2",
    );
  }, [status2Catalog, form.status2]);

  const fonteOptions = useMemo(() => {
    const seen = new Set<string>();
    const out: string[] = [];
    for (const raw of [...fonteCatalog, displayFonte(form.fonte)]) {
      const label = raw?.trim();
      if (!label) continue;
      const key = label.toLocaleLowerCase("pt-BR");
      if (seen.has(key)) continue;
      seen.add(key);
      out.push(label);
    }
    return out;
  }, [fonteCatalog, form.fonte]);

  const loadLookups = useCallback(async () => {
    try {
      const [c, e, corretores] = await Promise.all([
        fetchConstrutoras(),
        fetchEmpreendimentos({ ativo: true }),
        fetchDocumentacaoCorretores().catch(() => [] as DocumentacaoCorretor[]),
      ]);
      setConstrutoras(c);
      setEmpreendimentos(e);
      setDocCorretores(corretores);
      if (isSolo) {
        setGerentes([]);
        return;
      }
      const gerentesFromCredit = corretores
        .filter((c) => c.role === "gerente")
        .map((c) => ({
          id: c.id,
          name: c.name,
          email: "",
          status: "ativo" as const,
        }));
      if (user?.role === "admin") {
        try {
          const listed = await fetchEquipeGerentes();
          const merged = [...listed, ...gerentesFromCredit].filter(
            (option, index, all) =>
              all.findIndex((candidate) => candidate.id === option.id) ===
              index,
          );
          setGerentes(merged);
        } catch {
          setGerentes(gerentesFromCredit);
        }
      } else {
        setGerentes(gerentesFromCredit);
      }
    } catch (err) {
      toast.error(
        err instanceof ApiError
          ? err.message
          : "Não foi possível carregar construtoras/empreendimentos.",
      );
    }
  }, [user?.role, isSolo]);

  const loadItems = useCallback(async () => {
    setLoading(true);
    try {
      setItems(await fetchDocumentacoes());
    } catch (err) {
      toast.error(
        err instanceof ApiError
          ? err.message
          : "Não foi possível carregar as documentações.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  const periodRange = useMemo(
    () =>
      resolveDocPeriodRange(
        filterPeriodo,
        filterDataDe,
        filterDataAte,
        filterMes,
      ),
    [filterPeriodo, filterDataDe, filterDataAte, filterMes],
  );

  const recorteOptions = useMemo(
    () =>
      isRecortePeriodo(filterPeriodo)
        ? listRecorteOptions(
            filterPeriodo,
            items.map((doc) => doc.createdAt),
          )
        : [],
    [filterPeriodo, items],
  );

  const matchesDocMeta = useCallback((doc: Documentacao) => {
    if (!matchesStatus1Filter(doc.status1, filterStatus1)) return false;
    if (
      filterStatus2 !== "__all__" &&
      !statusesMatch(doc.status2, filterStatus2)
    ) {
      return false;
    }
    if (filterFonte !== "__all__" && displayFonte(doc.fonte) !== filterFonte) {
      return false;
    }
    if (
      filterConstrutoraId !== "__all__" &&
      doc.construtoraId !== filterConstrutoraId
    ) {
      return false;
    }
    if (
      filterEmpreendimentoId !== "__all__" &&
      doc.empreendimentoId !== filterEmpreendimentoId
    ) {
      return false;
    }
    if (filterTipo !== "__all__" && doc.tipoContato !== filterTipo) {
      return false;
    }
    if (filterCorretorId !== "__all__") {
      const corretorId = doc.corretorId ?? doc.lead?.corretorId;
      if (corretorId !== filterCorretorId) return false;
    }
    if (filterGerenteId !== "__all__" && doc.gerenteId !== filterGerenteId) {
      return false;
    }
    const q = filterSearch.trim().toLowerCase();
    if (!q) return true;
    const hay = [
      doc.nome,
      doc.construtora?.nome,
      doc.empreendimento?.nome,
      doc.corretor?.name,
      doc.gerente?.name,
      doc.lead?.nome,
      doc.status1,
      doc.status2,
      displayFonte(doc.fonte),
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();
    return hay.includes(q);
  }, [
    filterSearch,
    filterStatus1,
    filterStatus2,
    filterFonte,
    filterConstrutoraId,
    filterEmpreendimentoId,
    filterTipo,
    filterCorretorId,
    filterGerenteId,
  ]);

  const filteredItems = useMemo(() => {
    return items.filter((doc) => {
      if (!matchesDocMeta(doc)) return false;
      if (filterVendaDe || filterVendaAte) {
        const venda = toDateInput(doc.dataVenda);
        if (!venda) return false;
        if (filterVendaDe && venda < filterVendaDe) return false;
        if (filterVendaAte && venda > filterVendaAte) return false;
      }
      if (filterSomenteVgv) {
        if (!isStatusVendido(doc.status2) || doc.vgv == null) return false;
        return dayInRange(docVendaDay(doc), periodRange);
      }
      if (periodRange.de || periodRange.ate) {
        return dayInRange(docDateDay(doc, filterCampoData), periodRange);
      }
      if (filterCampoData !== "createdAt") {
        // Com "todo o período", Data por Análise/Venda ainda restringe
        // às fichas que têm essa data preenchida.
        if (!docDateDay(doc, filterCampoData)) return false;
      }
      return true;
    });
  }, [
    items,
    matchesDocMeta,
    periodRange,
    filterCampoData,
    filterSomenteVgv,
    filterVendaDe,
    filterVendaAte,
  ]);

  const vgvVendidoNoPeriodo = useMemo(() => {
    return items
      .filter((doc) => {
        if (!matchesDocMeta(doc)) return false;
        if (!isStatusVendido(doc.status2)) return false;
        return dayInRange(docVendaDay(doc), periodRange);
      })
      .reduce((sum, doc) => sum + (doc.vgv ?? 0), 0);
  }, [items, matchesDocMeta, periodRange]);

  const sortedItems = useMemo(
    () =>
      sortByTableOrder(
        filteredItems,
        sort,
        (doc) => doc.nome,
        (doc) => doc.createdAt,
      ),
    [filteredItems, sort],
  );
  const docsPager = useTablePager(sortedItems, sort);
  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds]);
  const allListedSelected =
    sortedItems.length > 0 && sortedItems.every((doc) => selectedSet.has(doc.id));
  const someListedSelected = sortedItems.some((doc) => selectedSet.has(doc.id));

  useEffect(() => {
    const allowed = new Set(sortedItems.map((doc) => doc.id));
    setSelectedIds((prev) => {
      const next = prev.filter((id) => allowed.has(id));
      return next.length === prev.length ? prev : next;
    });
  }, [sortedItems]);

  const pipelineSummary = useMemo(() => {
    const base = filteredItems.reduce(
      (summary, doc) => {
        const raw = doc.status1
          .trim()
          .toLowerCase()
          .normalize("NFD")
          .replace(/[\u0300-\u036f]/g, "");
        if (raw.startsWith("reprov")) summary.reprovadas += 1;
        else if (raw.startsWith("aprov")) summary.aprovadas += 1;
        else if (raw.includes("analise")) summary.emAnalise += 1;
        return summary;
      },
      { aprovadas: 0, reprovadas: 0, emAnalise: 0, vgv: 0, total: 0 },
    );
    base.total = filteredItems.length;
    base.vgv = vgvVendidoNoPeriodo;
    return base;
  }, [filteredItems, vgvVendidoNoPeriodo]);

  const filterEmpreendimentoOptions = useMemo(() => {
    if (filterConstrutoraId === "__all__") return empreendimentos;
    return empreendimentos.filter(
      (e) => !e.construtoraId || e.construtoraId === filterConstrutoraId,
    );
  }, [empreendimentos, filterConstrutoraId]);

  type ActiveFilterChip = {
    id: string;
    label: string;
    onClear: () => void;
  };

  const advancedFiltersCount = useMemo(() => {
    let n = 0;
    if (filterStatus1 !== "__all__") n += 1;
    if (filterStatus2 !== "__all__") n += 1;
    if (filterFonte !== "__all__") n += 1;
    if (filterTipo !== "__all__") n += 1;
    if (filterConstrutoraId !== "__all__") n += 1;
    if (filterEmpreendimentoId !== "__all__") n += 1;
    if (filterCorretorId !== "__all__") n += 1;
    if (filterGerenteId !== "__all__") n += 1;
    if (filterVendaDe || filterVendaAte) n += 1;
    return n;
  }, [
    filterStatus1,
    filterStatus2,
    filterFonte,
    filterTipo,
    filterConstrutoraId,
    filterEmpreendimentoId,
    filterCorretorId,
    filterGerenteId,
    filterVendaDe,
    filterVendaAte,
  ]);

  const activeFilterChips = useMemo(() => {
    const chips: ActiveFilterChip[] = [];
    if (filterSearch.trim()) {
      chips.push({
        id: "search",
        label: `Busca: ${filterSearch.trim()}`,
        onClear: () => setFilterSearch(""),
      });
    }
    if (filterPeriodo === "custom" && (filterDataDe || filterDataAte)) {
      const de = filterDataDe ? formatDayBr(filterDataDe) : "…";
      const ate = filterDataAte ? formatDayBr(filterDataAte) : "…";
      chips.push({
        id: "periodo",
        label: `Personalizado: ${de} – ${ate}`,
        onClear: () => {
          setFilterPeriodo("todos");
          setFilterDataDe("");
          setFilterDataAte("");
        },
      });
    } else if (filterCampoData !== "createdAt") {
      const campo =
        CAMPO_DATA_OPTIONS.find((o) => o.value === filterCampoData)?.label ??
        filterCampoData;
      chips.push({
        id: "campo-data",
        label: `Só com data de ${campo.toLowerCase()}`,
        onClear: () => setFilterCampoData("createdAt"),
      });
    }
    if (filterVendaDe || filterVendaAte) {
      const de = filterVendaDe ? formatDayBr(filterVendaDe) : "…";
      const ate = filterVendaAte ? formatDayBr(filterVendaAte) : "…";
      chips.push({
        id: "data-venda",
        label: `Venda: ${de} – ${ate}`,
        onClear: () => {
          setFilterVendaDe("");
          setFilterVendaAte("");
        },
      });
    }
    if (filterSomenteVgv) {
      chips.push({
        id: "vgv",
        label: "Com VGV",
        onClear: () => setFilterSomenteVgv(false),
      });
    }
    if (filterStatus1 !== "__all__") {
      chips.push({
        id: "status1",
        label: `Status 1: ${filterStatus1}`,
        onClear: () => {
          setFilterStatus1("__all__");
          void navigate({ to: "/documentacao", search: {}, replace: true });
        },
      });
    }
    if (filterStatus2 !== "__all__") {
      chips.push({
        id: "status2",
        label: `Status 2: ${filterStatus2}`,
        onClear: () => setFilterStatus2("__all__"),
      });
    }
    if (filterFonte !== "__all__") {
      chips.push({
        id: "fonte",
        label: `Fonte: ${displayFonte(filterFonte)}`,
        onClear: () => setFilterFonte("__all__"),
      });
    }
    if (filterConstrutoraId !== "__all__") {
      chips.push({
        id: "construtora",
        label: `Construtora: ${
          construtoras.find((c) => c.id === filterConstrutoraId)?.nome ?? "—"
        }`,
        onClear: () => {
          setFilterConstrutoraId("__all__");
          setFilterEmpreendimentoId("__all__");
        },
      });
    }
    if (filterEmpreendimentoId !== "__all__") {
      chips.push({
        id: "empreendimento",
        label: `Empreendimento: ${
          empreendimentos.find((e) => e.id === filterEmpreendimentoId)?.nome ??
          "—"
        }`,
        onClear: () => setFilterEmpreendimentoId("__all__"),
      });
    }
    if (filterTipo !== "__all__") {
      chips.push({
        id: "tipo",
        label: `Tipo: ${filterTipo === "cliente" ? "Cliente" : "Lead"}`,
        onClear: () => setFilterTipo("__all__"),
      });
    }
    if (filterCorretorId !== "__all__") {
      chips.push({
        id: "corretor",
        label: `Corretor: ${
          corretorOptions.find((a) => a.id === filterCorretorId)?.name ?? "—"
        }`,
        onClear: () => setFilterCorretorId("__all__"),
      });
    }
    if (filterGerenteId !== "__all__") {
      chips.push({
        id: "gerente",
        label: `Gerente: ${
          gerenteOptions.find((a) => a.id === filterGerenteId)?.name ?? "—"
        }`,
        onClear: () => setFilterGerenteId("__all__"),
      });
    }
    return chips;
  }, [
    filterSearch,
    filterPeriodo,
    filterMes,
    filterCampoData,
    filterDataDe,
    filterDataAte,
    filterVendaDe,
    filterVendaAte,
    filterSomenteVgv,
    filterStatus1,
    filterStatus2,
    filterFonte,
    filterConstrutoraId,
    filterEmpreendimentoId,
    filterTipo,
    filterCorretorId,
    filterGerenteId,
    construtoras,
    empreendimentos,
    corretorOptions,
    gerenteOptions,
    navigate,
  ]);

  const activeFiltersCount = activeFilterChips.length;

  function clearAllFilters() {
    setFilterSearch("");
    setFilterStatus1("__all__");
    setFilterStatus2("__all__");
    setFilterFonte("__all__");
    setFilterConstrutoraId("__all__");
    setFilterEmpreendimentoId("__all__");
    setFilterTipo("__all__");
    setFilterCorretorId("__all__");
    setFilterGerenteId("__all__");
    setFilterPeriodo("todos");
    setFilterMes(currentYearMonth());
    setFilterCampoData("createdAt");
    setFilterDataDe("");
    setFilterDataAte("");
    setFilterVendaDe("");
    setFilterVendaAte("");
    setFilterSomenteVgv(false);
    void navigate({ to: "/documentacao", search: {}, replace: true });
  }

  useEffect(() => {
    if (routeSearch.status) {
      setFilterStatus1(status1FromPipeline(routeSearch.status));
    }
  }, [routeSearch.status]);

  useEffect(() => {
    void loadItems();
  }, [loadItems]);

  useEffect(() => {
    void loadLookups();
  }, [loadLookups]);

  useEffect(() => {
    if (!open || form.origem !== "usado") return;
    if (proprietarios.length && interessadosUsado.length) return;
    void Promise.all([
      fetchProprietarios().catch(() => [] as Proprietario[]),
      fetchInteressadosUsado().catch(() => [] as InteressadoUsado[]),
    ]).then(([donos, interessados]) => {
      setProprietarios(donos);
      setInteressadosUsado(interessados);
    });
  }, [open, form.origem, proprietarios.length, interessadosUsado.length]);

  function setField<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  function gerenteIdOfCorretor(corretorId: string): string {
    if (!corretorId) return "";
    return (
      docCorretores.find((a) => a.id === corretorId)?.gerenteId ||
      docCorretores.find((a) => a.id === corretorId)?.gerente?.id ||
      assignees.find((a) => a.id === corretorId)?.gerenteId ||
      assignees.find((a) => a.id === corretorId)?.gerente?.id ||
      ""
    );
  }

  function resetCreateForm() {
    setFormMode("create");
    setEditingId(null);
    setParticipantesDoc([]);
    setParticipantesBase("");
    const base = emptyForm();
    base.fonte = pickCatalogLabel(fonteCatalog, ["Outro"]);
    base.status1 = pickCatalogLabel(status1Catalog, ["Em análise"]);
    base.status2 = pickCatalogLabel(status2Catalog, ["Andamento"]);
    base.dataAnalise = todayDateInput();
    base.createdAt = todayDateInput();
    if (isSolo && user?.id) {
      base.corretorId = user.id;
      base.gerenteId = "";
    } else if (user?.role === "gerente") {
      base.gerenteId = user.id;
    }
    if (!isSolo && user && (user.role === "gerente" || isCorretorLike(user.role))) {
      base.corretorId = user.id;
      if (!base.gerenteId) {
        base.gerenteId = gerenteIdOfCorretor(user.id);
      }
    }
    setForm(base);
  }

  useEffect(() => {
    if (!open || formMode !== "create") return;
    setForm((prev) => ({
      ...prev,
      fonte:
        prev.fonte && fonteCatalog.includes(prev.fonte)
          ? prev.fonte
          : pickCatalogLabel(fonteCatalog, [prev.fonte]),
      status1:
        prev.status1 && status1Catalog.includes(prev.status1)
          ? prev.status1
          : pickCatalogLabel(status1Catalog, [prev.status1]),
      status2:
        prev.status2 && status2Catalog.includes(prev.status2)
          ? prev.status2
          : pickCatalogLabel(status2Catalog, [prev.status2]),
    }));
  }, [fonteCatalog, status1Catalog, status2Catalog, open, formMode]);

  function openCreate() {
    if (!canCreateDoc) return;
    resetCreateForm();
    setCreateLocked(false);
    setAbaDoc("ficha");
    requestLeads();
    setOpen(true);
  }

  function closeDocDialog() {
    setOpen(false);
    setCreateLocked(false);
    setLeaveCreateOpen(false);
  }

  function requestCloseDocDialog() {
    if (formMode === "create" && createLocked) {
      setLeaveCreateOpen(true);
      return;
    }
    closeDocDialog();
  }

  function fillFromDoc(doc: Documentacao) {
    setForm({
      leadId: doc.leadId ?? "",
      nome: doc.nome,
      construtoraId: doc.construtoraId ?? "",
      empreendimentoId: doc.empreendimentoId ?? "",
      origem: doc.origem === "usado" ? "usado" : "lancamento",
      proprietarioId: doc.proprietarioId ?? "",
      interessadoId: doc.interessadoId ?? "",
      matricula: doc.matricula ?? "",
      fonte: doc.fonte,
      status1: doc.status1,
      status2: doc.status2,
      corretorId: doc.corretorId || (isSolo ? user?.id ?? "" : ""),
      gerenteId: isSolo ? "" : (doc.gerenteId ?? ""),
      createdAt: toDateInput(doc.createdAt) || todayDateInput(),
      dataAnalise: toDateInput(doc.dataAnalise),
      dataVenda: toDateInput(doc.dataVenda),
      vgv: doc.vgv != null ? formatMoneyInput(doc.vgv) : "",
      propostaId: doc.propostaId ?? "",
      vendaSemProposta: doc.vendaSemProposta ?? false,
      obs: doc.obs ?? "",
      temEntrada: doc.temEntrada ?? false,
      valorEntrada:
        doc.valorEntrada != null ? formatMoneyInput(doc.valorEntrada) : "",
      temFgts: doc.temFgts ?? false,
      valorFgts: doc.valorFgts != null ? formatMoneyInput(doc.valorFgts) : "",
      temDependente: doc.temDependente ?? false,
    });
    const iniciais = participantesIniciais({
      salvos: doc.participantes,
      corretorId: doc.corretorId || (isSolo ? user?.id ?? "" : ""),
      gerenteId: isSolo ? "" : (doc.gerenteId ?? ""),
      isSolo,
    });
    setParticipantesDoc(iniciais);
    setParticipantesBase(JSON.stringify(iniciais));
  }

  function openView(doc: Documentacao) {
    setFormMode("view");
    setEditingId(doc.id);
    fillFromDoc(doc);
    setAbaDoc("ficha");
    requestLeads();
    setOpen(true);
  }

  function openEdit(doc: Documentacao) {
    setFormMode("edit");
    setEditingId(doc.id);
    fillFromDoc(doc);
    setAbaDoc("ficha");
    requestLeads();
    setOpen(true);
  }

  const contatosLead = useMemo(
    () => leads.filter((item) => item.tipo === "lead"),
    [leads],
  );
  const contatosCliente = useMemo(
    () => leads.filter((item) => item.tipo === "cliente"),
    [leads],
  );

  function abrirCriarProposta() {
    if (form.nome.trim().length < 2) {
      toast.error("Informe o nome do cliente antes de criar a proposta.");
      return;
    }
    setPropostaFormOpen(true);
  }

  function applyContato(id: string) {
    const contact = leads.find((item) => item.id === id);
    if (!contact) {
      setField("leadId", id);
      return;
    }
    setForm((prev) => ({
      ...prev,
      leadId: contact.id,
      nome: contact.nome || prev.nome,
      corretorId: prev.corretorId || contact.corretorId || "",
      gerenteId:
        prev.gerenteId ||
        gerenteIdOfCorretor(prev.corretorId || contact.corretorId || "") ||
        "",
      construtoraId: prev.construtoraId || contact.construtoraId || "",
      empreendimentoId: prev.empreendimentoId || contact.empreendimentoId || "",
    }));
  }

  function buildPayload(): CreateDocumentacaoInput | null {
    const contatoEscolhido = leads.find((item) => item.id === form.leadId);
    const nome =
      form.origem === "usado"
        ? (contatoEscolhido?.nome || form.nome).trim()
        : form.nome.trim();
    if (form.origem === "usado" && nome.length < 2) {
      toast.error("Selecione o interessado ou informe o nome.");
      return null;
    }
    if (nome.length < 2) {
      toast.error("Informe o nome.");
      return null;
    }
    if (!form.status1.trim() || !form.status2.trim()) {
      toast.error("Informe os status.");
      return null;
    }

    const vgv = parseOptionalMoneyInput(form.vgv);
    const status2 =
      vgv != null && vgv > 0 && !isStatusVendido(form.status2)
        ? pickCatalogLabel(status2Catalog, ["Vendido", form.status2])
        : form.status2.trim();
    const dataVenda =
      form.dataVenda ||
      (vgv != null && vgv > 0 ? todayDateInput() : null);
    if (
      !form.vendaSemProposta &&
      vgv != null &&
      vgv > 0 &&
      dataVenda &&
      !form.propostaId
    ) {
      toast.error(
        "Vincule uma proposta para lançar a venda com VGV e data de venda.",
      );
      return null;
    }

    const leadVinculado =
      leads.some((item) => item.id === form.leadId) ? form.leadId : "";
    return {
      ...(leadVinculado ? { leadId: leadVinculado } : { leadId: null }),
      nome,
      construtoraId: form.origem === "usado" ? null : form.construtoraId || null,
      empreendimentoId: form.empreendimentoId || null,
      origem: form.origem,
      proprietarioId: form.origem === "usado" ? form.proprietarioId || null : null,
      interessadoId:
        form.origem === "usado" && !leadVinculado
          ? form.interessadoId || null
          : null,
      matricula: form.origem === "usado" ? form.matricula.trim() : "",
      fonte: form.fonte,
      status1: form.status1.trim(),
      status2,
      corretorId: isSolo
        ? form.corretorId || user?.id || null
        : form.corretorId || null,
      gerenteId: isSolo ? null : form.gerenteId || null,
      createdAt: form.createdAt || null,
      dataAnalise: form.dataAnalise || null,
      dataVenda,
      vgv,
      propostaId: form.propostaId || null,
      vendaSemProposta: form.vendaSemProposta,
      obs: form.obs.trim() || null,
      temEntrada: form.temEntrada,
      valorEntrada: form.temEntrada
        ? parseOptionalMoneyInput(form.valorEntrada)
        : null,
      temFgts: form.temFgts,
      valorFgts: form.temFgts ? parseOptionalMoneyInput(form.valorFgts) : null,
      temDependente: form.temDependente,
    };
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (formMode === "view") return;

    setSaving(true);
    try {
      const payload = buildPayload();
      if (!payload) return;
      const vendaLancada = isStatusVendido(payload.status2);
      const participantesMudaram =
        JSON.stringify(participantesDoc) !== participantesBase;
      const jaTinhaParticipantes = Boolean(
        editingId &&
          items.find((item) => item.id === editingId)?.participantes?.length,
      );
      if (
        vendaLancada &&
        (formMode === "create" || participantesMudaram || jaTinhaParticipantes)
      ) {
        const participantesSalvar = isSolo
          ? participantesDoc.filter((item) => item.papel === "corretor")
          : participantesDoc;
        const erroParticipantes = validarParticipantesForm(participantesSalvar);
        if (erroParticipantes) {
          toast.error(erroParticipantes);
          setSaving(false);
          return;
        }
        payload.participantes = participantesParaApi(participantesSalvar);
      }

      const prevDoc =
        formMode === "edit" && editingId
          ? items.find((d) => d.id === editingId)
          : undefined;
      const wasVendido = prevDoc ? isStatusVendido(prevDoc.status2) : false;
      const nowVendido = isStatusVendido(payload.status2);
      const becameVendido = nowVendido && !wasVendido;

      if (formMode === "create") {
        const created = await createDocumentacao(payload);
        toast.success("Documentação criada.");
        void celebrateAfterDocumentacao({
          corretorId: created.corretorId ?? payload.corretorId,
          docCreated: true,
          becameVendido: isStatusVendido(created.status2 ?? payload.status2),
        });
      } else if (editingId) {
        const updated = await updateDocumentacao(editingId, payload);
        toast.success("Documentação atualizada.");
        void celebrateAfterDocumentacao({
          corretorId: updated.corretorId ?? payload.corretorId,
          docCreated: false,
          becameVendido,
        });
      }
      if (formMode === "create" && createLocked) {
        resetCreateForm();
        await loadItems();
        return;
      }
      closeDocDialog();
      await loadItems();
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : "Não foi possível salvar.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!deleteId) return;
    try {
      await deleteDocumentacao(deleteId);
      toast.success("Documentação excluída.");
      setSelectedIds((prev) => prev.filter((id) => id !== deleteId));
      setDeleteId(null);
      await loadItems();
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : "Não foi possível excluir.",
      );
    }
  }

  async function handleBulkDelete() {
    if (selectedIds.length === 0) return;
    setDeletingBulk(true);
    const ids = [...selectedIds];
    let apagadas = 0;
    let falhas = 0;
    for (const id of ids) {
      try {
        await deleteDocumentacao(id);
        apagadas += 1;
      } catch {
        falhas += 1;
      }
    }
    setSelectedIds([]);
    setBulkDeleteOpen(false);
    setDeletingBulk(false);
    await loadItems();
    if (falhas === 0) {
      toast.success(`${apagadas} documentação(ões) excluída(s).`);
    } else {
      toast.error(`${apagadas} excluída(s). ${falhas} não puderam ser apagadas.`);
    }
  }

  async function handleQuickCreate(e: FormEvent) {
    e.preventDefault();
    if (!canQuickCreateEmpreendimento) return;
    if (quickNome.trim().length < 2) {
      toast.error("Informe o nome da construtora.");
      return;
    }
    if (quickContato.trim() && !isValidPhone(quickContato)) {
      toast.error(PHONE_INVALID_MESSAGE);
      return;
    }
    setQuickSaving(true);
    try {
      const created = await createConstrutora({
        nome: quickNome.trim(),
        contato: quickContato.trim() || undefined,
        cor: quickCor.trim() || undefined,
      });
      await loadLookups();
      setField("construtoraId", created.id);
      setQuickOpen(false);
      setQuickNome("");
      setQuickContato("");
      setQuickCor("");
      toast.success("Construtora criada.");
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : "Não foi possível criar.",
      );
    } finally {
      setQuickSaving(false);
    }
  }

  function openQuickEmpreendimento() {
    if (!form.construtoraId) {
      toast.error(
        "Selecione a construtora antes de cadastrar um empreendimento.",
      );
      return;
    }
    setEmpNome("");
    setEmpCidade("");
    setEmpCor("");
    setEmpOpen(true);
  }

  async function handleQuickCreateEmpreendimento(e: FormEvent) {
    e.preventDefault();
    if (!form.construtoraId) return;
    if (empNome.trim().length < 2) {
      toast.error("Informe o nome do empreendimento.");
      return;
    }
    setEmpSaving(true);
    try {
      const created = await createEmpreendimento({
        nome: empNome.trim(),
        construtoraId: form.construtoraId,
        cidade: empCidade.trim() || undefined,
        cor: empCor.trim() || undefined,
      });
      await loadLookups();
      setField("empreendimentoId", created.id);
      setEmpOpen(false);
      toast.success("Empreendimento cadastrado e selecionado.");
    } catch (err) {
      toast.error(
        err instanceof ApiError
          ? err.message
          : "Não foi possível cadastrar o empreendimento.",
      );
    } finally {
      setEmpSaving(false);
    }
  }

  async function handleQuickCreateStatus(e: FormEvent) {
    e.preventDefault();
    if (!statusOpen) return;
    const label = statusLabel.trim();
    if (label.length < 2) {
      toast.error("Informe o nome do status.");
      return;
    }
    try {
      await addItem({
        type:
          statusOpen === "status1"
            ? "documentacao_status1"
            : "documentacao_status2",
        label,
      });
      setField(statusOpen, label);
      setStatusOpen(null);
      setStatusLabel("");
      toast.success("Status salvo no catálogo e selecionado.");
    } catch (err) {
      toast.error(
        err instanceof ApiError
          ? err.message
          : "Não foi possível salvar o status no catálogo.",
      );
    }
  }

  async function handleQuickCreateFonte(e: FormEvent) {
    e.preventDefault();
    const label = fonteLabel.trim();
    if (label.length < 2) {
      toast.error("Informe o nome da fonte.");
      return;
    }
    try {
      await addItem({ type: "documentacao_fonte", label });
      setField("fonte", label);
      setFonteOpen(false);
      setFonteLabel("");
      toast.success("Fonte salva no catálogo e selecionada.");
    } catch (err) {
      toast.error(
        err instanceof ApiError
          ? err.message
          : "Não foi possível salvar a fonte no catálogo.",
      );
    }
  }

  function resolveIdByName(
    list: { id: string; nome?: string; name?: string }[],
    raw: string,
  ): string | null {
    const n = normalizePersonName(raw);
    if (!n) return null;
    const found = list.find(
      (item) => normalizePersonName(item.nome ?? item.name ?? "") === n,
    );
    return found?.id ?? null;
  }

  function catalogHasLabel(labels: string[], raw: string) {
    const n = normalizePersonName(raw);
    if (!n) return false;
    return labels.some((l) => normalizePersonName(l) === n);
  }

  function importEmailFromName(name: string, role: string) {
    const slug =
      name
        .normalize("NFD")
        .replace(/\p{M}/gu, "")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, ".")
        .replace(/^\.+|\.+$/g, "")
        .slice(0, 40) || role;
    return `${role}.${slug}.${Date.now().toString(36)}@example.com`;
  }

  function importTempPassword() {
    return `Import${Date.now().toString(36)}Aa1`;
  }

  async function handleImportFile(file: File) {
    setImportParsing(true);
    setImportFileName(file.name);
    try {
      const rows = dedupeImportDocs(await parseDocumentacoesFile(file));
      if (rows.length === 0) {
        toast.error("Nenhuma linha encontrada no arquivo.");
        return;
      }
      setImportRows(rows);
      setImportOpen(true);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Falha ao ler o arquivo.",
      );
    } finally {
      setImportParsing(false);
      if (importInputRef.current) importInputRef.current.value = "";
    }
  }

  async function confirmImport() {
    const valid = importRows.filter((r) => !r.error);
    if (valid.length === 0) {
      toast.error("Nenhuma ficha válida para importar.");
      return;
    }

    setImportSaving(true);
    let ok = 0;
    let fail = 0;
    let createdExtras = 0;

    const localConstrutoras = [...construtoras];
    const localEmpreendimentos = [...empreendimentos];
    const localCorretores = [...corretorOptions];
    const localGerentes = [...gerenteOptions];
    const localFontes = [...fonteOptions];
    const localStatus1 = [...status1Options];
    const localStatus2 = [...status2Options];

    try {
      for (const row of valid) {
        try {
          // Fonte / status → catálogo
          if (row.fonte && !catalogHasLabel(localFontes, row.fonte)) {
            try {
              await addItem({ type: "documentacao_fonte", label: row.fonte });
              localFontes.push(row.fonte);
              createdExtras += 1;
            } catch {
              /* já existe */
            }
          }
          if (row.status1 && !catalogHasLabel(localStatus1, row.status1)) {
            try {
              await addItem({
                type: "documentacao_status1",
                label: row.status1,
              });
              localStatus1.push(row.status1);
              createdExtras += 1;
            } catch {
              /* já existe */
            }
          }
          if (row.status2 && !catalogHasLabel(localStatus2, row.status2)) {
            try {
              await addItem({
                type: "documentacao_status2",
                label: row.status2,
              });
              localStatus2.push(row.status2);
              createdExtras += 1;
            } catch {
              /* já existe */
            }
          }

          // Gerente
          let gerenteId = resolveIdByName(localGerentes, row.gerenteNome);
          if (!gerenteId && row.gerenteNome.trim() && isAdmin) {
            try {
              const created = await createUser({
                name: row.gerenteNome.trim(),
                email: importEmailFromName(row.gerenteNome, "gerente"),
                password: importTempPassword(),
                role: "gerente",
              });
              localGerentes.push({
                id: created.id,
                name: created.name,
                email: created.email,
                status: created.status,
              });
              gerenteId = created.id;
              createdExtras += 1;
            } catch {
              /* cota / permissão */
            }
          }

          // Corretor
          let corretorId = resolveIdByName(localCorretores, row.corretorNome);
          if (!corretorId && row.corretorNome.trim() && isAdmin) {
            try {
              const created = await createUser({
                name: row.corretorNome.trim(),
                email: importEmailFromName(row.corretorNome, "corretor"),
                password: importTempPassword(),
                role: "corretor",
              });
              localCorretores.push({
                id: created.id,
                name: created.name,
                role: created.role,
                gerenteId: gerenteId,
              });
              corretorId = created.id;
              createdExtras += 1;
            } catch {
              /* cota / permissão */
            }
          }
          if (!corretorId && user && isCorretorLike(user.role)) {
            corretorId = user.id;
          }

          // Construtora
          let construtoraId = resolveIdByName(
            localConstrutoras,
            row.construtoraNome,
          );
          if (
            !construtoraId &&
            row.construtoraNome.trim() &&
            canQuickCreateEmpreendimento
          ) {
            try {
              const created = await createConstrutora({
                nome: row.construtoraNome.trim(),
              });
              localConstrutoras.push(created);
              construtoraId = created.id;
              createdExtras += 1;
            } catch {
              /* sem permissão */
            }
          }
          if (
            !construtoraId &&
            row.empreendimentoNome.trim() &&
            canQuickCreateEmpreendimento
          ) {
            const fallbackName = "Não informada";
            construtoraId = resolveIdByName(localConstrutoras, fallbackName);
            if (!construtoraId) {
              try {
                const created = await createConstrutora({ nome: fallbackName });
                localConstrutoras.push(created);
                construtoraId = created.id;
                createdExtras += 1;
              } catch {
                /* sem permissão */
              }
            }
          }

          // Empreendimento (precisa de construtora)
          let empreendimentoId = resolveIdByName(
            localEmpreendimentos,
            row.empreendimentoNome,
          );
          if (empreendimentoId && construtoraId) {
            const emp = localEmpreendimentos.find(
              (e) => e.id === empreendimentoId,
            );
            if (emp?.construtoraId && emp.construtoraId !== construtoraId) {
              empreendimentoId = null;
            }
          }
          if (
            !empreendimentoId &&
            row.empreendimentoNome.trim() &&
            construtoraId &&
            canQuickCreateEmpreendimento
          ) {
            try {
              const created = await createEmpreendimento({
                nome: row.empreendimentoNome.trim(),
                construtoraId,
              });
              localEmpreendimentos.push(created);
              empreendimentoId = created.id;
              createdExtras += 1;
            } catch {
              /* sem permissão */
            }
          }

          await createDocumentacao({
            nome: row.nome,
            construtoraId,
            empreendimentoId,
            fonte: row.fonte,
            status1: row.status1,
            status2: row.status2,
            corretorId: corretorId,
            gerenteId:
              gerenteId ??
              resolveIdByName(localGerentes, row.gerenteNome) ??
              null,
            dataAnalise: row.dataAnalise || null,
            dataVenda: row.dataVenda || null,
            vgv: row.vgv,
            obs: row.obs || null,
          });
          ok += 1;
        } catch {
          fail += 1;
        }
      }

      setImportOpen(false);
      setImportRows([]);
      await Promise.all([loadItems(), loadLookups()]);
      if (ok > 0) {
        const extras =
          createdExtras > 0
            ? ` ${createdExtras} cadastro(s) novo(s) criado(s).`
            : "";
        toast.success(
          fail > 0
            ? `${ok} importada(s), ${fail} com erro.${extras}`
            : `${ok} documentação(ões) importada(s).${extras}`,
        );
      } else {
        toast.error("Não foi possível importar as fichas.");
      }
    } finally {
      setImportSaving(false);
    }
  }

  const readOnly = formMode === "view";

  useEffect(() => {
    if (!open || readOnly || !isStatusVendido(form.status2)) return;
    if (participantesDoc.length > 0) return;
    const iniciais = participantesIniciais({
      corretorId: form.corretorId,
      gerenteId: form.gerenteId,
      isSolo,
    });
    if (iniciais.length === 0) return;
    setParticipantesDoc(iniciais);
    setParticipantesBase(JSON.stringify(iniciais));
  }, [
    open,
    readOnly,
    form.status2,
    form.corretorId,
    form.gerenteId,
    isSolo,
    participantesDoc.length,
  ]);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Documentação"
        description={
          canCreateDoc
            ? "A ficha nasce aqui, sem card no funil."
            : "Consulta das documentações vinculadas a você."
        }
        actions={
          <>
            <input
              ref={importInputRef}
              type="file"
              accept=".xlsx,.xls,.csv,.pdf,application/pdf,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) {
                  setImportHelpOpen(false);
                  void handleImportFile(file);
                }
              }}
            />
            {canMutateDocs && (
              <Button
                variant="outline"
                size="sm"
                loading={importParsing}
                loadingText="Importando..."
                onClick={() => setImportHelpOpen(true)}
                className={SOFT_BTN}
              >
                <Upload className="w-4 h-4 mr-1" />
                Importar
              </Button>
            )}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={filteredItems.length === 0}
                  className={SOFT_BTN}
                >
                  <Download className="w-4 h-4 mr-1" />
                  Exportar
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem
                  onClick={() =>
                    exportDocumentacoesToExcel(
                      filteredItems,
                      `documentacao-${new Date().toISOString().slice(0, 10)}.xlsx`,
                    )
                  }
                >
                  <FileSpreadsheet className="w-4 h-4 mr-2" />
                  Excel (.xlsx)
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() =>
                    exportDocumentacoesToPdf(
                      filteredItems,
                      `documentacao-${new Date().toISOString().slice(0, 10)}.pdf`,
                      user?.tenant?.name?.trim() || "Imobiliária",
                    )
                  }
                >
                  <FileText className="w-4 h-4 mr-2" />
                  PDF
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
            {canCreateDoc && (
              <Button
                onClick={openCreate}
                size="sm"
                data-guia="doc-nova"
              >
                <Plus className="w-4 h-4 mr-1" />
                Nova documentação
              </Button>
            )}
          </>
        }
      />

      <PagePanel
        inset="muted"
        title="Pipeline de documentação"
        description="Volume e status pelo recorte da lista. VGV vendido pela data da venda."
        action={<PanelLink to="/vendas">Ver vendas</PanelLink>}
      >
        <div className="grid min-w-0 grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
            <FinanceKpiCard
              variant="dash"
              label={PERIODO_KPI_LABEL[filterPeriodo] ?? "Documentações"}
              value={pipelineSummary.total}
              icon={FolderOpen}
              tone="emerald"
              format="number"
              suffix={
                isRecortePeriodo(filterPeriodo)
                  ? formatRecorteLabel(filterPeriodo, filterMes)
                  : undefined
              }
              onClick={() => {
                setFilterStatus1("__all__");
                void navigate({ to: "/documentacao", search: {}, replace: true });
              }}
            />
            <FinanceKpiCard
              variant="dash"
              label="Aprovadas"
              value={pipelineSummary.aprovadas}
              icon={CheckCircle2}
              tone="blue"
              format="number"
              active={filterStatus1 === "Aprovado"}
              onClick={() => {
                if (filterStatus1 === "Aprovado") {
                  setFilterStatus1("__all__");
                  void navigate({
                    to: "/documentacao",
                    search: {},
                    replace: true,
                  });
                  return;
                }
                setFilterStatus1("Aprovado");
                void navigate({
                  to: "/documentacao",
                  search: { status: "aprovado" },
                  replace: true,
                });
              }}
            />
            <FinanceKpiCard
              variant="dash"
              label="Reprovadas"
              value={pipelineSummary.reprovadas}
              icon={XCircle}
              tone="rose"
              format="number"
              active={filterStatus1 === "Reprovado"}
              onClick={() => {
                if (filterStatus1 === "Reprovado") {
                  setFilterStatus1("__all__");
                  void navigate({
                    to: "/documentacao",
                    search: {},
                    replace: true,
                  });
                  return;
                }
                setFilterStatus1("Reprovado");
                void navigate({
                  to: "/documentacao",
                  search: { status: "reprovado" },
                  replace: true,
                });
              }}
            />
            <FinanceKpiCard
              variant="dash"
              label="Em análise"
              value={pipelineSummary.emAnalise}
              icon={Clock3}
              tone="violet"
              format="number"
              active={filterStatus1 === "Em análise"}
              onClick={() => {
                if (filterStatus1 === "Em análise") {
                  setFilterStatus1("__all__");
                  void navigate({
                    to: "/documentacao",
                    search: {},
                    replace: true,
                  });
                  return;
                }
                setFilterStatus1("Em análise");
                void navigate({
                  to: "/documentacao",
                  search: { status: "analise" },
                  replace: true,
                });
              }}
            />
            {isCorretorLike(user?.role) ? null : (
            <FinanceKpiCard
              variant="dash"
              label="VGV vendido"
              value={pipelineSummary.vgv}
              icon={Wallet}
              tone="teal"
              active={filterSomenteVgv}
              onClick={() => setFilterSomenteVgv((atual) => !atual)}
            />
            )}
          </div>
      </PagePanel>

      <div className={FILTER_BAR_SURFACE}>
          <div className="flex flex-col gap-3">
          <div className="flex flex-wrap items-end gap-3">
            <div className="min-w-[16rem] flex-[1.6]">
              <Label className={FILTER_LABEL}>
                Busca
              </Label>
              <div className="relative">
                <Search className={FILTER_SEARCH_ICON} />
                <Input
                  value={filterSearch}
                  onChange={(e) => setFilterSearch(e.target.value)}
                  placeholder="Nome, construtora, status…"
                  className={cn("pl-9", FILTER_CONTROL)}
                />
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1.5 pb-px">
              <Sheet open={filtersOpen} onOpenChange={setFiltersOpen}>
                <SheetTrigger asChild>
                  <Button
                    type="button"
                    variant="outline"
                    className={cn(
                      SOFT_BTN,
                      advancedFiltersCount > 0 && "border-primary/40",
                    )}
                  >
                    <Filter className="w-4 h-4 mr-1.5" />
                    Mais filtros
                    {advancedFiltersCount > 0 ? (
                      <Badge className="ml-1.5 h-5 min-w-5 px-1.5 text-[10px]">
                        {advancedFiltersCount}
                      </Badge>
                    ) : null}
                  </Button>
                </SheetTrigger>
                <SheetContent
                  side="right"
                  className="flex w-full flex-row gap-0 border-l border-[#E2E8EC] p-0 sm:max-w-[920px]"
                >
                <div className="flex min-w-0 flex-1 flex-col">
                  <div className="border-b border-[#E6EDF2] bg-white px-5 py-5">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#079ED4]">
                      Documentação
                    </p>
                    <p className="mt-1 text-lg font-semibold text-[#0B3148]">
                      Filtros avançados
                    </p>
                    <p className="text-sm text-[#5C6B76]">
                      Período, situação, imóvel e equipe
                    </p>
                  </div>

                  <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5 [&_.grid]:sm:grid-cols-2">
                    <div className="flex items-center gap-3 rounded-2xl border border-[#079ED4]/25 bg-[#F3FAFD] px-4 py-3 text-[#05749E] sm:hidden">
                      <span className="grid size-10 place-items-center rounded-xl bg-[#E7F4FA] text-[#079ED4]">
                        <ClipboardList className="size-5" />
                      </span>
                      <div>
                        <p className="text-2xl font-semibold leading-none tabular-nums text-[#0B3148]">
                          {filteredItems.length}
                        </p>
                        <p className="mt-1 text-xs">resultados encontrados</p>
                      </div>
                    </div>
                    {activeFilterChips.length > 0 ? (
                      <div className="flex flex-wrap gap-2">
                        {activeFilterChips.map((chip) => (
                          <button
                            key={chip.id}
                            type="button"
                            className="inline-flex items-center gap-1.5 rounded-full border border-[#079ED4]/25 bg-[#E7F4FA] py-1 pl-2.5 pr-1.5 text-xs text-[#05749E]"
                            onClick={chip.onClear}
                          >
                            {chip.label}
                            <X className="size-3.5" />
                          </button>
                        ))}
                      </div>
                    ) : null}
                    <div className="space-y-2.5">
                      <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#079ED4]">
                        <Clock3 className="size-3.5" />
                        Período
                      </p>
                      <div className="grid gap-3">
                        <div className="space-y-1.5">
                          <Label className="text-xs text-muted-foreground">Ordenar</Label>
                          <TableSortSelect
                            value={sort}
                            onChange={setSort}
                            className={cn(FILTER_CONTROL, "w-full")}
                          />
                        </div>
                        <div className="space-y-1.5">
                          <Label className="text-xs text-muted-foreground">Data por</Label>
                          <Select
                            value={filterCampoData}
                            onValueChange={(v) => setFilterCampoData(v as DocCampoData)}
                          >
                            <SelectTrigger className={cn(FILTER_CONTROL, "w-full")}>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {CAMPO_DATA_OPTIONS.map((o) => (
                                <SelectItem key={o.value} value={o.value}>
                                  {o.label}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="space-y-1.5">
                          <Label className="text-xs text-muted-foreground">Período</Label>
                          <Select
                            value={filterPeriodo}
                            onValueChange={(v) => {
                              const next = v as DocPeriodo;
                              setFilterPeriodo(next);
                              if (isRecortePeriodo(next)) {
                                setFilterMes(
                                  snapYearMonth(filterMes || currentYearMonth(), next),
                                );
                              }
                              if (next !== "custom") {
                                setFilterDataDe("");
                                setFilterDataAte("");
                              }
                            }}
                          >
                            <SelectTrigger className={cn(FILTER_CONTROL, "w-full")}>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {PERIODO_DOC_OPTIONS.map((o) => (
                                <SelectItem key={o.value} value={o.value}>
                                  {o.label}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                        {isRecortePeriodo(filterPeriodo) ? (
                          <div className="space-y-1.5">
                            <Label className="text-xs text-muted-foreground">
                              {PERIODO_RECORTE_LABEL[filterPeriodo] ?? "Recorte"}
                            </Label>
                            <Select
                              value={snapYearMonth(filterMes, filterPeriodo)}
                              onValueChange={setFilterMes}
                            >
                              <SelectTrigger className={cn(FILTER_CONTROL, "w-full")}>
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent className="max-h-72">
                                {recorteOptions.map((opt) => (
                                  <SelectItem key={opt.value} value={opt.value}>
                                    {opt.label}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>
                        ) : null}
                        {filterPeriodo === "custom" ? (
                          <>
                            <div className="space-y-1.5">
                              <Label className="text-xs text-muted-foreground">De</Label>
                              <Input
                                type="date"
                                value={filterDataDe}
                                onChange={(e) => setFilterDataDe(e.target.value)}
                                className={FILTER_CONTROL}
                              />
                            </div>
                            <div className="space-y-1.5">
                              <Label className="text-xs text-muted-foreground">Até</Label>
                              <Input
                                type="date"
                                value={filterDataAte}
                                onChange={(e) => setFilterDataAte(e.target.value)}
                                className={FILTER_CONTROL}
                              />
                            </div>
                          </>
                        ) : null}
                        <div className="space-y-1.5">
                          <Label className="text-xs text-muted-foreground">
                            Venda de
                          </Label>
                          <Input
                            type="date"
                            value={filterVendaDe}
                            onChange={(e) => setFilterVendaDe(e.target.value)}
                            className={FILTER_CONTROL}
                          />
                        </div>
                        <div className="space-y-1.5">
                          <Label className="text-xs text-muted-foreground">
                            Venda até
                          </Label>
                          <Input
                            type="date"
                            value={filterVendaAte}
                            onChange={(e) => setFilterVendaAte(e.target.value)}
                            className={FILTER_CONTROL}
                          />
                        </div>
                      </div>
                    </div>
                    <div className="space-y-2.5">
                      <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#079ED4]">
                        <ClipboardList className="size-3.5" />
                        Situação
                      </p>
                      <div className="grid gap-3">
                        <div className="space-y-1.5">
                          <Label className="text-xs text-muted-foreground">
                            Status 1
                          </Label>
                          <Select
                            value={filterStatus1}
                            onValueChange={setFilterStatus1}
                          >
                            <SelectTrigger>
                              <SelectValue placeholder="Todos" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="__all__">Todos</SelectItem>
                              {status1Options.map((label) => (
                                <SelectItem key={label} value={label}>
                                  {label}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="space-y-1.5">
                          <Label className="text-xs text-muted-foreground">
                            Status 2
                          </Label>
                          <Select
                            value={filterStatus2}
                            onValueChange={setFilterStatus2}
                          >
                            <SelectTrigger>
                              <SelectValue placeholder="Todos" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="__all__">Todos</SelectItem>
                              {status2Options.map((label) => (
                                <SelectItem key={label} value={label}>
                                  {label}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="space-y-1.5">
                          <Label className="text-xs text-muted-foreground">
                            Fonte
                          </Label>
                          <Select
                            value={filterFonte}
                            onValueChange={setFilterFonte}
                          >
                            <SelectTrigger>
                              <SelectValue placeholder="Todas" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="__all__">Todas</SelectItem>
                              {fonteOptions.map((label) => (
                                <SelectItem key={label} value={label}>
                                  {label}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="space-y-1.5">
                          <Label className="text-xs text-muted-foreground">
                            Tipo
                          </Label>
                          <Select
                            value={filterTipo}
                            onValueChange={setFilterTipo}
                          >
                            <SelectTrigger>
                              <SelectValue placeholder="Todos" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="__all__">
                                Lead e cliente
                              </SelectItem>
                              <SelectItem value="lead">Lead</SelectItem>
                              <SelectItem value="cliente">Cliente</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-2.5">
                      <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#079ED4]">
                        <Building2 className="size-3.5" />
                        Imóvel
                      </p>
                      <div className="grid gap-3">
                        <div className="space-y-1.5">
                          <Label className="text-xs text-muted-foreground">
                            Construtora
                          </Label>
                          <Select
                            value={filterConstrutoraId}
                            onValueChange={(v) => {
                              setFilterConstrutoraId(v);
                              setFilterEmpreendimentoId("__all__");
                            }}
                          >
                            <SelectTrigger>
                              <SelectValue placeholder="Todas" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="__all__">Todas</SelectItem>
                              {construtoras.map((c) => (
                                <SelectItem key={c.id} value={c.id}>
                                  {c.nome}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="space-y-1.5">
                          <Label className="text-xs text-muted-foreground">
                            Empreendimento
                          </Label>
                          <Select
                            value={filterEmpreendimentoId}
                            onValueChange={setFilterEmpreendimentoId}
                          >
                            <SelectTrigger>
                              <SelectValue placeholder="Todos" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="__all__">Todos</SelectItem>
                              {filterEmpreendimentoOptions.map((e) => (
                                <SelectItem key={e.id} value={e.id}>
                                  {e.nome}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                    </div>

                    {showTeamFilters ? (
                      <div className="space-y-2.5">
                        <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#079ED4]">
                          <UserRound className="size-3.5" />
                          Equipe
                        </p>
                        <div className="grid gap-3">
                          <div className="space-y-1.5">
                            <Label className="text-xs text-muted-foreground">
                              Corretor
                            </Label>
                            <Select
                              value={filterCorretorId}
                              onValueChange={setFilterCorretorId}
                            >
                              <SelectTrigger>
                                <SelectValue placeholder="Todos" />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="__all__">Todos</SelectItem>
                                {corretorOptions.map((a) => (
                                  <SelectItem key={a.id} value={a.id}>
                                    {a.name}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>
                          <div className="space-y-1.5">
                            <Label className="text-xs text-muted-foreground">
                              Gerente
                            </Label>
                            <Select
                              value={filterGerenteId}
                              onValueChange={setFilterGerenteId}
                            >
                              <SelectTrigger>
                                <SelectValue placeholder="Todos" />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="__all__">Todos</SelectItem>
                                {gerenteOptions.map((a) => (
                                  <SelectItem key={a.id} value={a.id}>
                                    {a.name}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>
                        </div>
                      </div>
                    ) : null}
                  </div>
                  <div className="border-t border-[#E6EDF2] bg-white px-5 py-3">
                    <button
                      type="button"
                      className="flex h-10 w-full items-center justify-center gap-2 rounded-xl border border-[#E2E8EC] text-sm font-medium text-[#0B3148] hover:bg-[#F3FAFD]"
                      onClick={clearAllFilters}
                    >
                      <RotateCcw className="size-4" />
                      Limpar todos
                    </button>
                  </div>
                </div>
                <aside className="hidden w-[280px] shrink-0 flex-col border-l border-[#E6EDF2] bg-[#F8FBFC] sm:flex">
                  <div className="border-b border-[#E6EDF2] px-4 py-4">
                    <p className="flex items-center gap-1.5 text-sm font-semibold text-[#0B3148]">
                      <Filter className="size-4 text-[#079ED4]" />
                      Resumo dos filtros
                    </p>
                    <p className="text-xs text-[#5C6B76]">Filtros aplicados</p>
                  </div>
                  <div className="flex-1 space-y-3 overflow-y-auto px-4 py-4">
                    <div className="flex items-center gap-3 rounded-2xl border border-[#079ED4]/25 bg-[#F3FAFD] px-3 py-3 text-[#05749E]">
                      <span className="grid size-10 place-items-center rounded-xl bg-[#E7F4FA] text-[#079ED4]">
                        <ClipboardList className="size-5" />
                      </span>
                      <div>
                        <p className="text-2xl font-semibold leading-none tabular-nums text-[#0B3148]">
                          {filteredItems.length}
                        </p>
                        <p className="mt-1 text-xs">resultados encontrados</p>
                      </div>
                    </div>
                    {activeFilterChips.length > 0 ? (
                      <div className="flex flex-wrap gap-2">
                        {activeFilterChips.map((chip) => (
                          <button
                            key={chip.id}
                            type="button"
                            className="inline-flex items-center gap-1.5 rounded-full border border-[#079ED4]/25 bg-[#E7F4FA] py-1 pl-2.5 pr-1.5 text-xs text-[#05749E]"
                            onClick={chip.onClear}
                          >
                            {chip.label}
                            <X className="size-3.5" />
                          </button>
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs text-[#5C6B76]">Nenhum filtro aplicado.</p>
                    )}
                  </div>
                  <div className="border-t border-[#E6EDF2] px-4 py-3">
                    <button
                      type="button"
                      className="flex h-10 w-full items-center justify-center gap-2 rounded-xl border border-[#E2E8EC] bg-white text-sm font-medium text-[#0B3148] hover:bg-[#F3FAFD]"
                      onClick={clearAllFilters}
                    >
                      <RotateCcw className="size-4" />
                      Limpar todos
                    </button>
                  </div>
                </aside>
                </SheetContent>
              </Sheet>

              {activeFiltersCount > 0 ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className={FILTER_CLEAR_BTN}
                  onClick={clearAllFilters}
                >
                  <X className="h-4 w-4 mr-1" />
                  Limpar
                </Button>
              ) : null}
            </div>
          </div>

        {activeFilterChips.length > 0 ? (
          <div className="mt-3 flex flex-wrap gap-2">
            {activeFilterChips.map((chip) => (
              <Badge
                key={chip.id}
                variant="secondary"
                className="gap-1 pl-2.5 pr-1 py-1 font-normal"
              >
                {chip.label}
                <button
                  type="button"
                  className="rounded-sm p-0.5 hover:bg-muted-foreground/20"
                  onClick={chip.onClear}
                  aria-label={`Remover filtro ${chip.label}`}
                >
                  <X className="h-3 w-3" />
                </button>
              </Badge>
            ))}
          </div>
        ) : null}
          </div>
      </div>

      <Card className={cn("min-w-0", TABLE_SHELL)}>
        <CardContent className="min-w-0 p-0 sm:p-0">
          {showDocSkeleton ? (
            <Table
              containerClassName="overflow-x-auto overflow-y-hidden overscroll-x-contain"
              className={cn("w-full min-w-376 table-fixed [&_td]:overflow-hidden", TABLE_LUX)}
            >
              <TableHeader>
                <TableRow>
                  {canMutateDocs ? <TableHead className="w-10" /> : null}
                  <TableHead className="w-48">Nome</TableHead>
                  <TableHead className="w-40">Construtora</TableHead>
                  <TableHead className="w-40">Empreend.</TableHead>
                  <TableHead className="w-40">Status 1</TableHead>
                  <TableHead className="w-40">Status 2</TableHead>
                  <TableHead className="w-36">VGV</TableHead>
                  <TableHead className="w-40">Corretor</TableHead>
                  {!isSolo ? (
                    <TableHead className="w-40">Gerente</TableHead>
                  ) : null}
                  <TableHead className="w-40">Fonte</TableHead>
                  <TableHead className="w-12" />
                </TableRow>
              </TableHeader>
              <TableBody>
                <SkeletonTableRows rows={8} cols={(isSolo ? 9 : 10) + (canMutateDocs ? 1 : 0)} />
              </TableBody>
            </Table>
          ) : items.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-muted-foreground gap-2">
              <FolderOpen className="w-8 h-8 opacity-40" />
              <p>Nenhuma documentação cadastrada.</p>
            </div>
          ) : filteredItems.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-muted-foreground gap-2">
              <Filter className="w-8 h-8 opacity-40" />
              <p>Nenhuma documentação para os filtros selecionados.</p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={clearAllFilters}
              >
                Limpar filtros
              </Button>
            </div>
          ) : (
            <>
            {canMutateDocs && selectedIds.length > 0 ? (
              <div className="flex items-center justify-between gap-3 border-b px-4 py-2">
                <p className="text-sm text-muted-foreground">
                  {selectedIds.length} selecionada(s)
                </p>
                <Button
                  type="button"
                  variant="destructive"
                  size="sm"
                  onClick={() => setBulkDeleteOpen(true)}
                >
                  <Trash2 className="mr-1.5 size-3.5" />
                  Excluir selecionadas
                </Button>
              </div>
            ) : null}
            <Table
              containerClassName="overflow-x-auto overflow-y-hidden overscroll-x-contain"
              className={cn("w-full min-w-376 table-fixed [&_td]:overflow-hidden", TABLE_LUX)}
            >
              <TableHeader>
                <TableRow>
                  {canMutateDocs ? (
                    <TableHead className="w-10">
                      <Checkbox
                        checked={allListedSelected ? true : someListedSelected ? "indeterminate" : false}
                        onCheckedChange={(checked) => {
                          setSelectedIds(checked ? sortedItems.map((doc) => doc.id) : []);
                        }}
                        aria-label="Selecionar todos os registros"
                      />
                    </TableHead>
                  ) : null}
                  <TableHead className="w-48">Nome</TableHead>
                  <TableHead className="w-40">Construtora</TableHead>
                  <TableHead className="w-40">Empreend.</TableHead>
                  <TableHead className="w-40">Status 1</TableHead>
                  <TableHead className="w-40">Status 2</TableHead>
                  <TableHead className="w-36">VGV</TableHead>
                  <TableHead className="w-40">Corretor</TableHead>
                  {!isSolo ? (
                    <TableHead className="w-40">Gerente</TableHead>
                  ) : null}
                  <TableHead className="w-40">Fonte</TableHead>
                  <TableHead className="w-12" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {docsPager.pageItems.map((doc) => (
                  <TableRow
                    key={doc.id}
                    className="cursor-pointer hover:bg-muted/40"
                    onClick={() => openView(doc)}
                  >
                    {canMutateDocs ? (
                      <TableCell onClick={(event) => event.stopPropagation()}>
                        <Checkbox
                          checked={selectedSet.has(doc.id)}
                          onCheckedChange={(checked) => {
                            setSelectedIds((prev) =>
                              checked
                                ? [...prev, doc.id]
                                : prev.filter((id) => id !== doc.id),
                            );
                          }}
                          aria-label={`Selecionar ${doc.nome}`}
                        />
                      </TableCell>
                    ) : null}
                    <TableCell>
                      <div
                        className="table-person-name truncate text-[13.5px]"
                        title={doc.nome}
                      >
                        {doc.nome}
                        {doc.origem === "usado" ? (
                          <span className="ml-1.5 inline-flex rounded-full bg-[#E7F4FA] px-1.5 py-0.5 text-[10px] font-semibold text-[#05749E]">
                            Usado
                          </span>
                        ) : null}
                      </div>
                      <div className="mt-0.5 truncate text-[10px] leading-tight text-muted-foreground">
                        {diasEmAnaliseLabel(doc)}
                      </div>
                    </TableCell>
                    <TableCell>
                      {doc.construtora?.nome ? (
                        <Badge
                          variant="secondary"
                          className={DOC_PERSON_CHIP}
                          style={construtoraBadgeStyle(doc.construtora.cor)}
                          title={doc.construtora.nome}
                        >
                          {doc.construtora.nome}
                        </Badge>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </TableCell>
                    <TableCell>
                      {doc.empreendimento?.nome ? (
                        <Badge
                          variant="secondary"
                          className={DOC_PERSON_CHIP}
                          style={construtoraBadgeStyle(doc.empreendimento.cor)}
                          title={doc.empreendimento.nome}
                        >
                          {doc.empreendimento.nome}
                        </Badge>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <DocCatalogBadge
                        type="documentacao_status1"
                        label={doc.status1}
                        colorByLabel={colorByLabel}
                      />
                    </TableCell>
                    <TableCell>
                      <DocCatalogBadge
                        type="documentacao_status2"
                        label={doc.status2}
                        colorByLabel={colorByLabel}
                      />
                    </TableCell>
                    <TableCell>
                      {isStatusVendido(doc.status2) && doc.vgv != null ? (
                        <span className="tabular-nums font-medium" title={brl(doc.vgv)}>
                          {brl(doc.vgv)}
                        </span>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </TableCell>
                    <TableCell>
                      {(() => {
                        const corretor =
                          doc.corretor ?? doc.lead?.corretor ?? null;
                        if (!corretor?.name) {
                          return (
                            <span className="text-muted-foreground">—</span>
                          );
                        }
                        return (
                          <Badge
                            variant="secondary"
                            className={DOC_PERSON_CHIP}
                            style={construtoraBadgeStyle(corretor.cor)}
                            title={corretor.name}
                          >
                            {corretor.name}
                          </Badge>
                        );
                      })()}
                    </TableCell>
                    {!isSolo ? (
                      <TableCell>
                        {doc.gerente?.name ? (
                          <Badge
                            variant="secondary"
                            className={DOC_PERSON_CHIP}
                            title={doc.gerente.name}
                          >
                            {doc.gerente.name}
                          </Badge>
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </TableCell>
                    ) : null}
                    <TableCell>
                      {(() => {
                        const fonte = displayFonte(doc.fonte);
                        if (!fonte) {
                          return (
                            <span className="text-muted-foreground">—</span>
                          );
                        }
                        return (
                          <DocCatalogBadge
                            type="documentacao_fonte"
                            label={fonte}
                            colorByLabel={colorByLabel}
                          />
                        );
                      })()}
                    </TableCell>
                    <TableCell onClick={(e) => e.stopPropagation()}>
                      <div className="flex justify-end">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-7 w-7"
                              title="Ações"
                            >
                              <MoreHorizontal className="w-4 h-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onClick={() => openView(doc)}>
                              <Eye className="w-3.5 h-3.5 mr-2" />
                              Visualizar
                            </DropdownMenuItem>
                            {canEditDocs && (
                              <DropdownMenuItem onClick={() => openEdit(doc)}>
                                <Pencil className="w-3.5 h-3.5 mr-2" />
                                Editar
                              </DropdownMenuItem>
                            )}
                            {canMutateDocs && (
                              <DropdownMenuItem
                                className="text-destructive focus:text-destructive"
                                onClick={() => setDeleteId(doc.id)}
                              >
                                <Trash2 className="w-3.5 h-3.5 mr-2" />
                                Excluir
                              </DropdownMenuItem>
                            )}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            <TablePager
              page={docsPager.page}
              totalPages={docsPager.totalPages}
              total={docsPager.total}
              onPageChange={docsPager.setPage}
            />
            </>
          )}
        </CardContent>
      </Card>

      <FormDialogShell
        open={open}
        onOpenChange={(next) => {
          if (!next) requestCloseDocDialog();
        }}
        icon={<FolderOpen className="w-5 h-5" />}
        title={
          formMode === "create"
            ? createLocked
              ? "Nova documentação (tela travada)"
              : "Nova documentação"
            : formMode === "edit"
              ? "Editar documentação"
              : "Documentação"
        }
        className={abaDoc === "proposta" ? "max-w-5xl" : "max-w-2xl"}
      >
        <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0">
          <FormDialogBody>
            <div className="mb-4 flex w-fit gap-1 rounded-lg border bg-muted p-1">
              {(
                [
                  ["ficha", "Ficha"],
                  ["proposta", "Proposta"],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setAbaDoc(id)}
                  className={cn(
                    "rounded-md px-3 py-1.5 text-sm font-medium",
                    abaDoc === id
                      ? "bg-background text-foreground shadow-sm"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {label}
                </button>
              ))}
            </div>
            {abaDoc === "proposta" ? (
              <DocumentacaoPropostaPainel
                leadId={form.leadId}
                empreendimentoId={form.empreendimentoId}
                clienteNome={form.nome}
              />
            ) : (
            <>
            <FormSection title={form.origem === "usado" ? "Venda de usados" : "Dados da planilha"}>
              <div className="grid gap-4 sm:grid-cols-2">
                {form.origem === "lancamento" ? (
                <>
                <p className="text-xs text-muted-foreground sm:col-span-2">
                  Vincular um lead ou cliente ativo é opcional. Sem vínculo, a ficha é só o registro.
                </p>
                <div className="space-y-2">
                  <Label className="flex items-center gap-1.5">
                    <UserRound className="size-3.5 text-[#079ED4]" />
                    Cliente existente
                    <span className="font-normal text-muted-foreground">(opcional)</span>
                  </Label>
                  <IdSearchSelect
                    value={
                      contatosCliente.some((item) => item.id === form.leadId)
                        ? form.leadId
                        : ""
                    }
                    options={contatosCliente.map((item) => ({
                      id: item.id,
                      label: item.nome,
                      keywords: `${item.nome} ${item.telefone} cliente`,
                    }))}
                    onChange={(id) => {
                      if (!id) setField("leadId", "");
                      else applyContato(id);
                    }}
                    placeholder="Sem vínculo"
                    noneLabel="Sem vínculo"
                    searchPlaceholder="Pesquisar cliente…"
                    emptyLabel="Nenhum cliente cadastrado"
                    disabled={readOnly}
                  />
                </div>
                <div className="space-y-2">
                  <Label className="flex items-center gap-1.5">
                    <Users className="size-3.5 text-[#079ED4]" />
                    Lead existente
                    <span className="font-normal text-muted-foreground">(opcional)</span>
                  </Label>
                  <IdSearchSelect
                    value={
                      contatosLead.some((item) => item.id === form.leadId)
                        ? form.leadId
                        : ""
                    }
                    options={contatosLead.map((item) => ({
                      id: item.id,
                      label: item.nome,
                      keywords: `${item.nome} ${item.telefone} lead`,
                    }))}
                    onChange={(id) => {
                      if (!id) setField("leadId", "");
                      else applyContato(id);
                    }}
                    placeholder="Sem vínculo"
                    noneLabel="Sem vínculo"
                    searchPlaceholder="Pesquisar lead…"
                    emptyLabel="Nenhum lead cadastrado"
                    disabled={readOnly}
                  />
                </div>
                <div className="space-y-2 sm:col-span-2">
                  <Label htmlFor="nome">Nome *</Label>
                  <Input
                    id="nome"
                    value={form.nome}
                    onChange={(e) => setField("nome", e.target.value)}
                    disabled={readOnly}
                    required
                  />
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <Label>Construtora</Label>
                    {canQuickCreateEmpreendimento && !readOnly && (
                      <Button
                        type="button"
                        variant="link"
                        className="h-auto p-0 text-xs"
                        onClick={() => setQuickOpen(true)}
                      >
                        + Nova construtora
                      </Button>
                    )}
                  </div>
                  <IdSearchSelect
                    value={form.construtoraId}
                    options={construtoras.map((c) => ({
                      id: c.id,
                      label: c.nome,
                    }))}
                    onChange={(id) => {
                      setField("construtoraId", id);
                      setField("empreendimentoId", "");
                    }}
                    placeholder="Selecione"
                    searchPlaceholder="Pesquisar construtora…"
                    emptyLabel="Nenhuma construtora cadastrada"
                    disabled={readOnly}
                  />
                  {(() => {
                    const selected = construtoras.find(
                      (c) => c.id === form.construtoraId,
                    );
                    if (!selected?.nome) return null;
                    return (
                      <div className="pt-1">
                        <Badge
                          variant="secondary"
                          className="border-transparent"
                          style={construtoraBadgeStyle(selected.cor)}
                        >
                          {selected.nome}
                        </Badge>
                      </div>
                    );
                  })()}
                </div>
                </>
                ) : (
                <>
                <div className="space-y-2">
                  <Label>Proprietário</Label>
                  <IdSearchSelect
                    value={form.proprietarioId}
                    options={proprietarios.map((item) => ({
                      id: item.id,
                      label: item.nome,
                      keywords: `${item.nome} ${item.telefone}`,
                    }))}
                    onChange={(id) => setField("proprietarioId", id)}
                    placeholder="Selecione"
                    searchPlaceholder="Pesquisar proprietário…"
                    emptyLabel="Nenhum proprietário cadastrado"
                    disabled={readOnly}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Interessado *</Label>
                  <IdSearchSelect
                    value={
                      leads.some((item) => item.id === form.leadId)
                        ? form.leadId
                        : ""
                    }
                    options={leads.map((item) => ({
                      id: item.id,
                      label: `${item.nome} · ${item.tipo === "cliente" ? "Cliente" : "Lead"}`,
                      keywords: `${item.nome} ${item.telefone} ${item.tipo}`,
                    }))}
                    onChange={(id) => {
                      if (!id) {
                        setForm((prev) => ({
                          ...prev,
                          leadId: "",
                          interessadoId: "",
                        }));
                        return;
                      }
                      applyContato(id);
                      setField("interessadoId", "");
                    }}
                    placeholder="Lead ou cliente"
                    noneLabel="Não está na lista"
                    searchPlaceholder="Pesquisar lead ou cliente…"
                    emptyLabel="Nenhum lead ou cliente cadastrado"
                    disabled={readOnly}
                  />
                  {!leads.some((item) => item.id === form.leadId) && (
                    <Input
                      value={form.nome}
                      onChange={(e) => setField("nome", e.target.value)}
                      placeholder="Nome de quem não está na lista"
                      disabled={readOnly}
                    />
                  )}
                </div>
                <div className="space-y-2 sm:col-span-2">
                  <Label htmlFor="matricula">Matrícula</Label>
                  <Input
                    id="matricula"
                    value={form.matricula}
                    onChange={(e) => setField("matricula", e.target.value)}
                    disabled={readOnly}
                  />
                </div>
                </>
                )}

                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <Label>Empreendimento</Label>
                    {canQuickCreateEmpreendimento && !readOnly && (
                      <Button
                        type="button"
                        variant="link"
                        className="h-auto p-0 text-xs"
                        onClick={openQuickEmpreendimento}
                      >
                        + Novo empreendimento
                      </Button>
                    )}
                  </div>
                  <IdSearchSelect
                    value={form.empreendimentoId}
                    options={filteredEmpreendimentos.map((e) => ({
                      id: e.id,
                      label: e.cidade ? `${e.nome} · ${e.cidade}` : e.nome,
                      keywords: `${e.nome} ${e.cidade ?? ""}`,
                    }))}
                    onChange={(id) => setField("empreendimentoId", id)}
                    placeholder="Selecione"
                    searchPlaceholder="Pesquisar empreendimento…"
                    emptyLabel="Nenhum empreendimento cadastrado"
                    disabled={readOnly}
                  />
                  {(() => {
                    const selected = filteredEmpreendimentos.find(
                      (item) => item.id === form.empreendimentoId,
                    );
                    if (!selected?.nome) return null;
                    return (
                      <div className="pt-1">
                        <Badge
                          variant="secondary"
                          className="border-transparent"
                          style={construtoraBadgeStyle(selected.cor)}
                        >
                          {selected.nome}
                        </Badge>
                      </div>
                    );
                  })()}
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <Label>Fonte</Label>
                    {canCreateStatus && !readOnly && (
                      <Button
                        type="button"
                        variant="link"
                        className="h-auto p-0 text-xs"
                        onClick={() => {
                          setFonteLabel("");
                          setFonteOpen(true);
                        }}
                      >
                        + Nova fonte
                      </Button>
                    )}
                  </div>
                  <Select
                    value={form.fonte || undefined}
                    onValueChange={(v) => setField("fonte", v)}
                    disabled={readOnly}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione" />
                    </SelectTrigger>
                    <SelectContent>
                      {fonteOptions.map((label) => (
                        <SelectItem key={label} value={label}>
                          {label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <Label>Status 1</Label>
                    {canCreateStatus && !readOnly && (
                      <Button
                        type="button"
                        variant="link"
                        className="h-auto p-0 text-xs"
                        onClick={() => {
                          setStatusLabel("");
                          setStatusOpen("status1");
                        }}
                      >
                        + Novo status
                      </Button>
                    )}
                  </div>
                  <Select
                    value={form.status1 || undefined}
                    onValueChange={(v) => {
                      setForm((prev) => ({
                        ...prev,
                        status1: v,
                        dataAnalise: isStatusAnalise(v)
                          ? isStatusAnalise(prev.status1) && prev.dataAnalise
                            ? prev.dataAnalise
                            : todayDateInput()
                          : prev.dataAnalise,
                      }));
                    }}
                    disabled={readOnly}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione" />
                    </SelectTrigger>
                    <SelectContent>
                      {status1Options.map((label) => (
                        <SelectItem key={label} value={label}>
                          {label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <Label>Status 2</Label>
                    {canCreateStatus && !readOnly && (
                      <Button
                        type="button"
                        variant="link"
                        className="h-auto p-0 text-xs"
                        onClick={() => {
                          setStatusLabel("");
                          setStatusOpen("status2");
                        }}
                      >
                        + Novo status
                      </Button>
                    )}
                  </div>
                  <Select
                    value={form.status2 || undefined}
                    onValueChange={(v) => setField("status2", v)}
                    disabled={readOnly}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione" />
                    </SelectTrigger>
                    <SelectContent>
                      {status2Options.map((label) => (
                        <SelectItem key={label} value={label}>
                          {label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>Usuário</Label>
                  <Select
                    value={form.corretorId || "__none__"}
                    onValueChange={(v) => {
                      const corretorId = v === "__none__" ? "" : v;
                      setForm((prev) => ({
                        ...prev,
                        corretorId,
                        gerenteId: isSolo
                          ? ""
                          : corretorId
                            ? gerenteIdOfCorretor(corretorId) || prev.gerenteId
                            : prev.gerenteId,
                      }));
                    }}
                    disabled={readOnly}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="__none__">—</SelectItem>
                      {corretorOptions.map((a) => (
                        <SelectItem key={a.id} value={a.id}>
                          {creditUserLabel(a)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {isStatusVendido(form.status2) ? (
                  <div className="space-y-2 sm:col-span-2">
                    <Label>Participantes e % do VGV</Label>
                    <VendaParticipantesFields
                      participantes={participantesDoc}
                      onChange={setParticipantesDoc}
                      corretores={corretorOptions}
                      gerentes={gerenteOptions}
                      gerenteIdOfCorretor={gerenteIdOfCorretor}
                      disabled={readOnly}
                    />
                  </div>
                ) : null}

                {!isSolo ? (
                  <div className="space-y-2">
                    <Label>Gerente</Label>
                    <Select
                      value={form.gerenteId || "__none__"}
                      onValueChange={(v) =>
                        setField("gerenteId", v === "__none__" ? "" : v)
                      }
                      disabled={readOnly}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Selecione" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="__none__">—</SelectItem>
                        {gerenteOptions.map((a) => (
                          <SelectItem key={a.id} value={a.id}>
                            {a.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                ) : null}

                <div className="space-y-2">
                  <Label htmlFor="createdAt">Data cadastro</Label>
                  <Input
                    id="createdAt"
                    type="date"
                    value={form.createdAt}
                    onChange={(e) => setField("createdAt", e.target.value)}
                    disabled={readOnly}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="dataAnalise">Data análise</Label>
                  <Input
                    id="dataAnalise"
                    type="date"
                    value={form.dataAnalise}
                    onChange={(e) => setField("dataAnalise", e.target.value)}
                    disabled={readOnly}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="dataVenda">Data venda</Label>
                  <Input
                    id="dataVenda"
                    type="date"
                    value={form.dataVenda}
                    onChange={(e) => setField("dataVenda", e.target.value)}
                    disabled={readOnly}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="vgv">VGV (R$)</Label>
                  <Input
                    id="vgv"
                    inputMode="numeric"
                    value={form.vgv}
                    onChange={(e) => {
                      const vgv = maskMoneyInput(e.target.value);
                      setForm((atual) => ({
                        ...atual,
                        vgv,
                        status2:
                          vgv && !isStatusVendido(atual.status2)
                            ? pickCatalogLabel(status2Catalog, [
                                "Vendido",
                                atual.status2,
                              ])
                            : atual.status2,
                        dataVenda:
                          vgv && !atual.dataVenda
                            ? todayDateInput()
                            : atual.dataVenda,
                      }));
                    }}
                    disabled={readOnly}
                    placeholder="0,00"
                  />
                </div>

                <div className="space-y-2 sm:col-span-2">
                  <div className="flex items-center justify-between gap-2">
                    <Label>Proposta</Label>
                    <div className="flex items-center gap-2">
                      <Label htmlFor="venda-sem-proposta" className="text-xs font-normal">
                        Venda sem proposta
                      </Label>
                      <Switch
                        id="venda-sem-proposta"
                        checked={form.vendaSemProposta}
                        onCheckedChange={(checked) =>
                          setField("vendaSemProposta", checked)
                        }
                        disabled={readOnly}
                      />
                    </div>
                  </div>
                  <div className="flex items-center justify-end gap-2">
                    {!readOnly ? (
                      <Button
                        type="button"
                        variant="link"
                        className="h-auto p-0 text-xs"
                        onClick={abrirCriarProposta}
                      >
                        + Criar proposta
                      </Button>
                    ) : null}
                  </div>
                  <div className="flex items-center gap-2">
                    <Select
                      value={form.propostaId || "__none__"}
                      onValueChange={(v) => {
                        const id = v === "__none__" ? "" : v;
                        setField("propostaId", id);
                        setPropostaValoresId(id || null);
                      }}
                      disabled={readOnly}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Selecione a proposta" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="__none__">Sem proposta</SelectItem>
                        {propostas
                          .filter(
                            (item) =>
                              !form.leadId ||
                              !item.leadId ||
                              item.leadId === form.leadId ||
                              item.id === form.propostaId,
                          )
                          .map((item) => (
                            <SelectItem key={item.id} value={item.id}>
                              {[
                                item.clienteNome,
                                item.empreendimento?.nome,
                                item.construtora?.nome,
                              ]
                                .filter(Boolean)
                                .join(" · ")}
                            </SelectItem>
                          ))}
                      </SelectContent>
                    </Select>
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      className="shrink-0"
                      disabled={!form.propostaId}
                      aria-expanded={propostaValoresId === form.propostaId}
                      aria-label={
                        propostaValoresId === form.propostaId
                          ? "Ocultar resumo da proposta"
                          : "Exibir resumo da proposta"
                      }
                      onClick={() =>
                        setPropostaValoresId((atual) =>
                          atual === form.propostaId ? null : form.propostaId,
                        )
                      }
                    >
                      <ChevronDown
                        className={cn(
                          "h-4 w-4 transition-transform",
                          propostaValoresId === form.propostaId && "rotate-180",
                        )}
                      />
                    </Button>
                  </div>
                  {propostaEscolhida &&
                  propostaValoresId === propostaEscolhida.id ? (
                    <div className="overflow-hidden rounded-2xl border">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Plano de pagamento</TableHead>
                            <TableHead className="text-right">Valor</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {(
                            [
                              ["Entrada", propostaEscolhida.entrada],
                              ["FGTS", propostaEscolhida.fgts],
                              [
                                "Financiamento",
                                propostaEscolhida.financiamento,
                              ],
                              [
                                "Parcelas até as chaves",
                                (propostaEscolhida.preChaves ?? []).reduce(
                                  (soma, valor) => soma + valor,
                                  0,
                                ) || null,
                              ],
                              [
                                "Parcelas depois das chaves",
                                (propostaEscolhida.posChaves ?? []).reduce(
                                  (soma, valor) => soma + valor,
                                  0,
                                ) || null,
                              ],
                            ] as Array<[string, number | null]>
                          ).map(([nome, valor]) => {
                            const PlanoIcon =
                              nome === "FGTS"
                                ? Landmark
                                : nome === "Financiamento"
                                  ? Building2
                                  : nome.startsWith("Parcelas até")
                                    ? KeyRound
                                    : nome.startsWith("Parcelas depois")
                                      ? CalendarDays
                                      : Wallet;
                            return (
                              <TableRow key={nome}>
                                <TableCell>
                                  <span className="inline-flex items-center gap-2">
                                    <PlanoIcon className="size-4 text-muted-foreground" />
                                    {nome}
                                  </span>
                                </TableCell>
                                <TableCell className="text-right tabular-nums">
                                  {typeof valor === "number" && valor > 0
                                    ? brl(valor)
                                    : "—"}
                                </TableCell>
                              </TableRow>
                            );
                          })}
                        </TableBody>
                      </Table>
                    </div>
                  ) : null}
                    <p className="text-xs text-muted-foreground">
                      {form.vendaSemProposta
                        ? "Venda sem proposta ativada. Dá para lançar com VGV e data de venda."
                        : "Obrigatória quando a venda tem VGV e data de venda. Sem proposta, a jornada não fecha por completo."}
                    </p>
                  </div>
                  <PropostaCadastroDialog
                    open={propostaFormOpen}
                    seed={{
                      nome: form.nome,
                      leadId: form.leadId,
                      construtoraId: form.construtoraId,
                      empreendimentoId: form.empreendimentoId,
                      corretorId: form.corretorId,
                      valor: form.vgv,
                    }}
                    onOpenChange={setPropostaFormOpen}
                    onCreated={(proposta) => {
                      const construtora =
                        proposta.construtora ??
                        construtoras.find(
                          (item) => item.id === proposta.construtoraId,
                        ) ??
                        null;
                      const empreendimento =
                        proposta.empreendimento ??
                        empreendimentos.find(
                          (item) => item.id === proposta.empreendimentoId,
                        ) ??
                        null;
                      const criada: Proposta = {
                        ...proposta,
                        construtora: construtora
                          ? {
                              id: construtora.id,
                              nome: construtora.nome,
                              cor:
                                "cor" in construtora
                                  ? construtora.cor
                                  : null,
                            }
                          : null,
                        empreendimento: empreendimento
                          ? {
                              id: empreendimento.id,
                              nome: empreendimento.nome,
                              cidade:
                                "cidade" in empreendimento
                                  ? empreendimento.cidade
                                  : null,
                            }
                          : null,
                      };
                      setPropostas((lista) => [
                        criada,
                        ...lista.filter((item) => item.id !== criada.id),
                      ]);
                      setForm((atual) => ({
                        ...atual,
                        propostaId: criada.id,
                      }));
                      setPropostaValoresId(criada.id);
                      setPropostaFormOpen(false);
                      if (editingId) {
                        void updateDocumentacao(editingId, {
                          propostaId: criada.id,
                        }).catch(() => {
                          toast.error(
                            "A proposta foi criada, mas não ficou vinculada à documentação.",
                          );
                        });
                      }
                    }}
                  />

                <div className="space-y-3 sm:col-span-2 rounded-lg border border-border/60 p-3">
                  <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                    Condições do cliente
                  </p>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-3">
                        <Label htmlFor="temEntrada">Tem entrada?</Label>
                        <Switch
                          id="temEntrada"
                          checked={form.temEntrada}
                          onCheckedChange={(checked) => {
                            setForm((prev) => ({
                              ...prev,
                              temEntrada: checked,
                              valorEntrada: checked ? prev.valorEntrada : "",
                            }));
                          }}
                          disabled={readOnly}
                        />
                      </div>
                      {form.temEntrada && (
                        <Input
                          inputMode="numeric"
                          placeholder="0,00"
                          value={form.valorEntrada}
                          onChange={(e) =>
                            setField(
                              "valorEntrada",
                              maskMoneyInput(e.target.value),
                            )
                          }
                          disabled={readOnly}
                        />
                      )}
                    </div>
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-3">
                        <Label htmlFor="temFgts">Tem FGTS?</Label>
                        <Switch
                          id="temFgts"
                          checked={form.temFgts}
                          onCheckedChange={(checked) => {
                            setForm((prev) => ({
                              ...prev,
                              temFgts: checked,
                              valorFgts: checked ? prev.valorFgts : "",
                            }));
                          }}
                          disabled={readOnly}
                        />
                      </div>
                      {form.temFgts && (
                        <Input
                          inputMode="numeric"
                          placeholder="0,00"
                          value={form.valorFgts}
                          onChange={(e) =>
                            setField(
                              "valorFgts",
                              maskMoneyInput(e.target.value),
                            )
                          }
                          disabled={readOnly}
                        />
                      )}
                    </div>
                  </div>
                </div>

                <div className="space-y-2 sm:col-span-2">
                  <Label htmlFor="obs">OBS</Label>
                  <Textarea
                    id="obs"
                    value={form.obs}
                    onChange={(e) => setField("obs", e.target.value)}
                    disabled={readOnly}
                    rows={3}
                  />
                </div>
              </div>
            </FormSection>
            {formMode === "edit" && editingId ? (
              <div className="px-1 pb-2">
                <DocumentosPanel
                  entityType="documentacao"
                  entityId={editingId}
                  title="Arquivos PDF"
                />
              </div>
            ) : null}
            </>
            )}
          </FormDialogBody>
          <FormDialogActions
            hint={
              formMode === "create" && createLocked
                ? "Tela travada: ao clicar fora, o sistema pergunta se deseja sair."
                : undefined
            }
          >
            {abaDoc === "ficha" && formMode === "create" && (
              <Button
                type="button"
                variant={createLocked ? "secondary" : "outline"}
                onClick={() => setCreateLocked((current) => !current)}
              >
                {createLocked ? (
                  <Lock className="w-4 h-4 mr-1" />
                ) : (
                  <LockOpen className="w-4 h-4 mr-1" />
                )}
                {createLocked ? "Tela travada" : "Travar tela"}
              </Button>
            )}
            <Button
              type="button"
              variant="outline"
              onClick={requestCloseDocDialog}
            >
              {readOnly
                ? "Fechar"
                : formMode === "create" && createLocked
                  ? "Sair"
                  : "Cancelar"}
            </Button>
            {abaDoc === "ficha" && !readOnly && (
              <Button type="submit" loading={saving} loadingText="Salvando...">
                Salvar
              </Button>
            )}
          </FormDialogActions>
        </form>
      </FormDialogShell>

      <FormDialogShell
        open={quickOpen}
        onOpenChange={setQuickOpen}
        icon={<Building className="w-5 h-5" />}
        title="Nova construtora"
      >
        <form
          onSubmit={handleQuickCreate}
          className="flex flex-col flex-1 min-h-0"
        >
          <FormDialogBody>
            <div className="grid gap-4">
              <div className="space-y-2">
                <Label htmlFor="quickNome">Nome *</Label>
                <Input
                  id="quickNome"
                  value={quickNome}
                  onChange={(e) => setQuickNome(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="quickContato">Contato</Label>
                <Input
                  id="quickContato"
                  inputMode="tel"
                  autoComplete="tel"
                  placeholder={PHONE_PLACEHOLDER}
                  value={quickContato}
                  onChange={(e) => setQuickContato(formatPhone(e.target.value))}
                  maxLength={15}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="quickCor">Cor do nome</Label>
                <div className="flex flex-wrap items-center gap-2">
                  <Input
                    id="quickCor"
                    type="color"
                    value={quickCor || "#3b82f6"}
                    onChange={(e) => setQuickCor(e.target.value)}
                    title={catalogColorName(quickCor || "#3b82f6")}
                    aria-label={`Cor atual: ${catalogColorName(quickCor || "#3b82f6")}`}
                    className="h-10 w-14 cursor-pointer p-1"
                  />
                  <Input
                    value={quickCor}
                    onChange={(e) => setQuickCor(e.target.value)}
                    placeholder="#3b82f6"
                    maxLength={7}
                    className="max-w-35 font-mono text-sm"
                  />
                  {quickNome.trim() && quickCor ? (
                    <Badge
                      variant="secondary"
                      className="border-transparent"
                      style={construtoraBadgeStyle(quickCor)}
                    >
                      {quickNome.trim()}
                    </Badge>
                  ) : null}
                </div>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {CONSTRUTORA_CORES_PRESET.map((hex) => (
                    <ColorSwatchButton
                      key={hex}
                      name={catalogColorName(hex)}
                      selected={quickCor?.toLowerCase() === hex.toLowerCase()}
                      className="h-6 w-6 rounded-md border border-border"
                      style={{ backgroundColor: hex }}
                      onClick={() => setQuickCor(hex)}
                    />
                  ))}
                </div>
              </div>
            </div>
          </FormDialogBody>
          <FormDialogActions>
            <Button
              type="button"
              variant="outline"
              onClick={() => setQuickOpen(false)}
            >
              Cancelar
            </Button>
            <Button type="submit" loading={quickSaving} loadingText="Criando...">
              Criar
            </Button>
          </FormDialogActions>
        </form>
      </FormDialogShell>

      <FormDialogShell
        open={empOpen}
        onOpenChange={setEmpOpen}
        icon={<Building2 className="w-5 h-5" />}
        title="Novo empreendimento"
      >
        <form
          onSubmit={handleQuickCreateEmpreendimento}
          className="flex flex-col flex-1 min-h-0"
        >
          <FormDialogBody>
            <div className="grid gap-4">
              <div className="space-y-2">
                <Label htmlFor="empNome">Nome *</Label>
                <Input
                  id="empNome"
                  value={empNome}
                  onChange={(e) => setEmpNome(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="empCidade">Cidade</Label>
                <Input
                  id="empCidade"
                  value={empCidade}
                  onChange={(e) => setEmpCidade(e.target.value)}
                />
              </div>
              <CorPicker
                id="empCor"
                value={empCor}
                onChange={setEmpCor}
                previewLabel={empNome}
              />
            </div>
          </FormDialogBody>
          <FormDialogActions>
            <Button
              type="button"
              variant="outline"
              onClick={() => setEmpOpen(false)}
            >
              Cancelar
            </Button>
            <Button type="submit" loading={empSaving} loadingText="Criando...">
              Criar
            </Button>
          </FormDialogActions>
        </form>
      </FormDialogShell>

      <FormDialogShell
        open={statusOpen !== null}
        onOpenChange={(o) => !o && setStatusOpen(null)}
        icon={<FolderOpen className="w-5 h-5" />}
        title={statusOpen === "status2" ? "Novo status 2" : "Novo status 1"}
      >
        <form
          onSubmit={handleQuickCreateStatus}
          className="flex flex-col flex-1 min-h-0"
        >
          <FormDialogBody>
            <div className="space-y-2">
              <Label htmlFor="statusLabel">Nome do status *</Label>
              <Input
                id="statusLabel"
                value={statusLabel}
                onChange={(e) => setStatusLabel(e.target.value)}
                placeholder="Ex.: Pendente documentação"
                required
              />
            </div>
          </FormDialogBody>
          <FormDialogActions>
            <Button
              type="button"
              variant="outline"
              onClick={() => setStatusOpen(null)}
            >
              Cancelar
            </Button>
            <Button type="submit">Criar</Button>
          </FormDialogActions>
        </form>
      </FormDialogShell>

      <FormDialogShell
        open={fonteOpen}
        onOpenChange={setFonteOpen}
        icon={<FolderOpen className="w-5 h-5" />}
        title="Nova fonte"
      >
        <form
          onSubmit={handleQuickCreateFonte}
          className="flex flex-col flex-1 min-h-0"
        >
          <FormDialogBody>
            <div className="space-y-2">
              <Label htmlFor="fonteLabel">Nome da fonte *</Label>
              <Input
                id="fonteLabel"
                value={fonteLabel}
                onChange={(e) => setFonteLabel(e.target.value)}
                placeholder="Ex.: Indicação"
                required
              />
            </div>
          </FormDialogBody>
          <FormDialogActions>
            <Button
              type="button"
              variant="outline"
              onClick={() => setFonteOpen(false)}
            >
              Cancelar
            </Button>
            <Button type="submit">Criar</Button>
          </FormDialogActions>
        </form>
      </FormDialogShell>

      <AlertDialog
        open={leaveCreateOpen}
        onOpenChange={(next) => {
          if (!next) setLeaveCreateOpen(false);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Sair da criação?</AlertDialogTitle>
            <AlertDialogDescription>
              A tela de criação está travada. Se sair agora, o formulário será
              fechado.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Continuar criando</AlertDialogCancel>
            <AlertDialogAction onClick={closeDocDialog}>Sair</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog
        open={bulkDeleteOpen}
        onOpenChange={(open) => {
          if (!deletingBulk) setBulkDeleteOpen(open);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Excluir {selectedIds.length} documentação(ões)?
            </AlertDialogTitle>
            <AlertDialogDescription>
              A seleção vale para todos os registros da lista, não só os desta página. Esta ação não pode ser desfeita.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deletingBulk}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              disabled={deletingBulk}
              onClick={(event) => {
                event.preventDefault();
                void handleBulkDelete();
              }}
            >
              {deletingBulk ? "Excluindo..." : "Excluir"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog
        open={!!deleteId}
        onOpenChange={(v) => !v && setDeleteId(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir documentação?</AlertDialogTitle>
            <AlertDialogDescription>
              Esta ação não pode ser desfeita.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={() => void handleDelete()}>
              Excluir
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <Dialog open={importHelpOpen} onOpenChange={setImportHelpOpen}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>Importar documentação</DialogTitle>
            <DialogDescription>
              Baixe o modelo Excel, preencha uma ficha por linha e mantenha os
              nomes das colunas sem alterações.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 text-sm">
            <div>
              <p className="font-medium mb-1.5">Colunas do modelo</p>
              <div className="rounded-md border overflow-x-auto overflow-y-hidden">
                <table className="w-full text-[11px]">
                  <thead>
                    <tr className="bg-[var(--logo-wash)] text-left">
                      <th className="p-2 font-medium">Nome</th>
                      <th className="p-2 font-medium">Construtora</th>
                      <th className="p-2 font-medium">Empreendimento</th>
                      <th className="p-2 font-medium">Fonte</th>
                      <th className="p-2 font-medium">Status 1</th>
                      <th className="p-2 font-medium">Status 2</th>
                      <th className="p-2 font-medium">Corretor</th>
                      <th className="p-2 font-medium">Gerente</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr className="border-t text-muted-foreground">
                      <td className="p-2">Maria Silva</td>
                      <td className="p-2">Cyrela</td>
                      <td className="p-2">Torre Aurora</td>
                      <td className="p-2">Indicação</td>
                      <td className="p-2">Em análise</td>
                      <td className="p-2">Andamento</td>
                      <td className="p-2">Rafael Souza</td>
                      <td className="p-2">Juliana Costa</td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <p className="text-xs text-muted-foreground mt-1.5">
                O modelo também contém Data Análise, Data Venda, VGV e
                Observação.
              </p>
            </div>

            <div className="rounded-md border border-primary/30 bg-primary/5 p-3">
              <p className="font-medium text-foreground">
                Atribuição de corretor e gerente
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                Preencha as colunas <strong>Corretor</strong> e{" "}
                <strong>Gerente</strong> com o nome completo usado no cadastro.
                O sistema procura cada profissional pelo nome e vincula a ficha
                automaticamente. Deixe a célula vazia quando não quiser fazer
                uma atribuição.
              </p>
            </div>

            <div>
              <p className="font-medium mb-1.5">Antes de importar</p>
              <ul className="list-disc pl-5 space-y-1 text-muted-foreground">
                <li>
                  <span className="text-foreground">Nome</span> é a única coluna
                  obrigatória
                </li>
                <li>
                  Se o contato não existir, o sistema cria o{" "}
                  <span className="text-foreground">cliente</span> pelo nome
                </li>
                <li>
                  Construtora, empreendimento, fonte e status são vinculados
                  pelo nome e podem ser cadastrados automaticamente, conforme a
                  permissão do usuário
                </li>
                <li>
                  Se um corretor ou gerente ainda não existir, somente um{" "}
                  <span className="text-foreground">administrador</span> poderá
                  criá-lo automaticamente; outros usuários importarão a ficha
                  sem essa atribuição
                </li>
                <li>
                  Use datas no formato{" "}
                  <span className="text-foreground">dd/mm/aaaa</span> e informe
                  o VGV somente com números
                </li>
                <li>
                  Não renomeie, remova ou reorganize os cabeçalhos do modelo
                </li>
              </ul>
            </div>
            <UploadCard
              icon={<FileSpreadsheet className="size-4" />}
              title="Arquivo"
              description="Excel, CSV ou PDF com as fichas."
            >
              <UploadDropzone
                accept=".xlsx,.xls,.csv,.pdf,application/pdf,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                busy={importParsing}
                title="Arraste o arquivo ou clique para enviar"
                hint="O arquivo é lido antes da confirmação"
                formats="XLSX, XLS, CSV ou PDF"
                onFiles={(files) => {
                  const file = files[0];
                  if (!file) return;
                  setImportHelpOpen(false);
                  void handleImportFile(file);
                }}
              />
            </UploadCard>
          </div>

          <DialogFooter className="gap-2 sm:gap-0 flex-col sm:flex-row">
            <Button
              type="button"
              variant="outline"
              onClick={() => downloadDocumentacaoImportTemplate()}
            >
              <FileSpreadsheet className="w-4 h-4 mr-1" />
              Baixar modelo Excel
            </Button>
            <Button
              type="button"
              loading={importParsing}
              loadingText="Lendo arquivo..."
              onClick={() => importInputRef.current?.click()}
            >
              <Upload className="w-4 h-4 mr-1" />
              Escolher arquivo
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={importOpen} onOpenChange={setImportOpen}>
        <DialogContent className="max-w-4xl max-h-[85vh] flex flex-col">
          <DialogHeader>
            <DialogTitle>Confirmar importação</DialogTitle>
            <DialogDescription>
              {importFileName ? `Arquivo: ${importFileName}. ` : ""}
              Revise as linhas antes de confirmar. Linhas inválidas serão
              ignoradas.
            </DialogDescription>
          </DialogHeader>
          <div className="overflow-auto flex-1 min-h-0 border rounded-md">
            <table className="w-full text-sm">
              <thead className="sticky top-0 bg-[var(--logo-wash)] backdrop-blur">
                <tr className="text-left text-muted-foreground border-b">
                  <th className="p-2 font-medium">Nome</th>
                  <th className="p-2 font-medium">Empreendimento</th>
                  <th className="p-2 font-medium">Status</th>
                  <th className="p-2 font-medium">Resultado</th>
                </tr>
              </thead>
              <tbody>
                {importRows.map((row, index) => (
                  <tr
                    key={`${row.nome}-${index}`}
                    className={cn(
                      "border-b last:border-0",
                      row.error && "bg-destructive/5",
                    )}
                  >
                    <td className="p-2">{row.nome || "—"}</td>
                    <td className="p-2">{row.empreendimentoNome || "—"}</td>
                    <td className="p-2 text-xs">
                      {row.status1} · {row.status2}
                    </td>
                    <td className="p-2">
                      {row.error ? (
                        <span className="text-xs text-destructive">
                          {row.error}
                        </span>
                      ) : (
                        <span className="text-xs text-emerald-600 dark:text-emerald-400">
                          OK
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-xs text-muted-foreground">
            {importRows.filter((r) => !r.error).length} válido(s) ·{" "}
            {importRows.filter((r) => r.error).length} inválido(s) (serão
            ignorados)
          </p>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              type="button"
              variant="outline"
              disabled={importSaving}
              onClick={() => setImportOpen(false)}
            >
              Cancelar
            </Button>
            <Button
              type="button"
              loading={importSaving}
              loadingText="Importando..."
              disabled={importRows.every((r) => Boolean(r.error))}
              onClick={() => void confirmImport()}
            >
              Importar válidos
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
