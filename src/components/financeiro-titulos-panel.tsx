import {
  Fragment,
  useCallback,
  useEffect,
  useMemo,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { PageHeader } from "@/components/app-shell";
import { TreeChildLead, TreeParentLead } from "@/components/finance-tree";
import {
  isMockArvoreId,
  mockTitulosArvore,
  mocksArvoreAtivos,
  withMockTitulos,
} from "@/lib/financeiro-mock-arvore";
import { HideFinanceValuesButton } from "@/components/hide-finance-values-button";
import { useHideFinanceiroValues } from "@/lib/financeiro-prefs";
import { TablePager } from "@/components/table-pager";
import { Card } from "@/components/ui/card";
import { useTablePager } from "@/lib/use-table-pager";
import { ComissaoLancamentoDialog } from "@/components/comissao-lancamento-dialog";
import { GuardarComprovanteDialog } from "@/components/guardar-comprovante-dialog";
import { DocumentosPanel } from "@/components/documentos-panel";
import { CategoriaSearchSelect } from "@/components/categoria-search-select";
import { PagePanel } from "@/components/page-panel";
import { FinanceKpiCard } from "@/components/finance-kpi-card";
import { FILTRO_CAMPO, FiltrosPainel } from "@/components/filtros-painel";
import {
  DetailField,
  FormDialogActions,
  FormDialogBody,
  FormDialogShell,
  FormSection,
} from "@/components/form-dialog";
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
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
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
import { PLATFORM_TENANT_ID } from "@/lib/platform-tenant";
import {
  baixarTitulo,
  createDespesaTipo,
  createParceiro,
  createRecebimentoTipo,
  createTitulo,
  createTitulosParcelado,
  deleteTitulo,
  deleteTitulosGrupo,
  fetchDespesaTipos,
  fetchParceiros,
  fetchRecebimentoTipos,
  fetchTitulos,
  updateTitulo,
  updateTitulosGrupo,
} from "@/lib/financeiro-api";
import {
  createPlatformContratoComTitulos,
  type PlatformContratoStatus,
  type PlatformContratoTipo,
} from "@/lib/platform-contratos-api";
import { createPlatformFornecedorContratoComTitulos } from "@/lib/platform-fornecedor-contratos-api";
import { PLANO_LABELS, type TenantPlano } from "@/lib/tenant-modules";
import { fetchTenants, type Tenant } from "@/lib/tenants-api";
import {
  getVistaParcelas,
  VISTA_PARCELAS_EVENT,
  type VistaParcelas,
} from "@/lib/financeiro-prefs";
import { cn, digitsOnly, formatCpfCnpj } from "@/lib/utils";
import { canFinanceiroAction } from "@/lib/permissions";
import {
  FILTER_BAR_SHELL,
  FILTER_CONTROL,
  FILTER_LABEL,
  FILTER_SEARCH_ICON,
  FILTER_VISTA_BTN,
  FILTER_VISTA_BTN_ACTIVE,
  FILTER_VISTA_WRAP,
  TABLE_LUX,
} from "@/lib/filter-bar";
import {
  FORM_CONTROL,
  FORM_OPTION_CARD,
  FORM_OPTION_CARD_ACTIVE,
  FORM_SECTION,
  FORM_STEP_INDEX,
  FORM_STEP_LIST,
  FORM_STEP_TRIGGER,
} from "@/lib/form-surface";
import { SOFT_BTN } from "@/lib/soft-btn";
import { BRAND_GRADIENT_BTN, BRAND_GRADIENT_STYLE } from "@/lib/brand-gradient";
import {
  formatMoneyInput,
  maskMoneyInput,
  parseMoneyInput,
} from "@/lib/money-input";
import {
  brl,
  COMISSAO_PAPEL_LABEL,
  despesaNaturezaLabel,
  formatDate,
  statusBadgeClass,
  statusLabel,
  tituloInadimplente,
  tituloNoIntervalo,
  tituloVisivelNoPeriodo,
  type DespesaTipo,
  type NaturezaDespesa,
  type ParceiroFinanceiro,
  PERIODO_OPTIONS,
  STATUS_OPTIONS,
  type PeriodoFiltro,
  type StatusTitulo,
  type TipoParceiro,
  type TituloFinanceiro,
} from "@/lib/financeiro-mock";
import { Checkbox } from "@/components/ui/checkbox";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  AlertTriangle,
  ArrowDownLeft,
  ArrowRight,
  ArrowUpRight,
  Banknote,
  Building2,
  CheckCircle2,
  Clock3,
  Eye,
  FileText,
  LayoutGrid,
  LayoutList,
  MoreHorizontal,
  Pencil,
  Percent,
  Plus,
  Repeat,
  ScrollText,
  Search,
  Tags,
  Trash2,
  Wallet,
} from "lucide-react";
import { toast } from "sonner";

const NONE = "__none__";
const FORMAS = ["Pix", "TED", "Boleto", "Dinheiro", "Cartão", "Outro"] as const;

type QuickKind = "parceiro" | "categoria" | null;
type TituloFormTab = "dados" | "cobranca" | "contrato" | "confirmacao";
type GrupoParcelaTipo = "adesao" | "mensalidade";

const BAIXA_BTN =
  "h-9 rounded-full border border-emerald-500/35 bg-emerald-500/10 px-3 text-sm text-emerald-700 shadow-none hover:bg-emerald-500/20 hover:text-emerald-800 dark:border-emerald-400/30 dark:bg-emerald-400/10 dark:text-emerald-300 dark:hover:bg-emerald-400/20 dark:hover:text-emerald-200";

function StatusPill({
  status,
  label,
}: {
  status: string;
  label: string;
}) {
  const mapped =
    status === "inadimplente"
      ? "atrasado"
      : status === "aberto"
        ? "pendente"
        : status;
  return (
    <Badge
      variant="outline"
      className={cn(
        statusBadgeClass(
          mapped as "pago" | "pendente" | "atrasado" | "cancelado" | "paga",
        ),
        "h-7 w-auto text-[13px]",
      )}
    >
      {label}
    </Badge>
  );
}

function tituloValorDevido(t: TituloFinanceiro) {
  if (t.status === "atrasado") {
    return Number(t.valorAtualizado ?? t.valor) || 0;
  }
  return Number(t.valor) || 0;
}

function TituloValorCell({ t }: { t: TituloFinanceiro }) {
  const devido = tituloValorDevido(t);
  const encargos = Number(t.valorAtraso) || 0;
  return (
    <div className="text-right">
      <p className="text-sm font-semibold tabular-nums">{brl(devido)}</p>
      {t.status === "atrasado" && encargos > 0 ? (
        <p className="text-[10px] font-medium text-rose-600">
          + {brl(encargos)} atraso
          {t.diasAtraso ? ` · ${t.diasAtraso}d` : ""}
        </p>
      ) : null}
    </div>
  );
}

function TituloAvatarName({
  name,
  extra,
}: {
  name: string;
  extra?: ReactNode;
}) {
  return (
    <div className="flex min-w-0 items-center gap-1.5">
      <span className="truncate text-sm font-medium">{name}</span>
      {extra}
    </div>
  );
}

function ComissaoOrigemBadge({
  titulo,
}: {
  titulo: TituloFinanceiro;
}) {
  if (!titulo.comissaoId) return null;
  const papel = titulo.comissaoPapel
    ? (COMISSAO_PAPEL_LABEL[titulo.comissaoPapel] ?? titulo.comissaoPapel)
    : null;
  return (
    <span className="inline-flex shrink-0 items-center rounded-full bg-violet-500 px-2 py-0.5 text-[10px] font-semibold text-white">
      {papel
        ? `Comissão · ${papel}${titulo.parcela ? ` · ${titulo.parcela}` : ""}`
        : "Comissão"}
    </span>
  );
}

function DetailItem({ label, value }: { label: string; value: string }) {
  return (
    <div className="space-y-1">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="text-sm font-medium wrap-break-word">{value}</p>
    </div>
  );
}

type FormState = {
  descricao: string;
  parceiroId: string;
  categoria: string;
  centro: string;
  vencimento: string;
  valor: string;
  status: StatusTitulo;
  parcela: string;
  natureza: NaturezaDespesa;
};

type ContratoFormState = {
  tenantId: string;
  titulo: string;
  tipo: PlatformContratoTipo;
  plano: TenantPlano;
  status: PlatformContratoStatus;
  dataInicio: string;
  vencimento: string;
  valorAdesao: string;
  valorMensalidade: string;
  observacao: string;
};

const emptyContratoForm = (tenantId = ""): ContratoFormState => ({
  tenantId,
  titulo: "",
  tipo: "assinatura",
  plano: "ouro",
  status: "ativo",
  dataInicio: new Date().toISOString().slice(0, 10),
  vencimento: new Date().toISOString().slice(0, 10),
  valorAdesao: "",
  valorMensalidade: "",
  observacao: "",
});

function todayIso() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function parseValor(raw: string): number {
  return parseMoneyInput(raw);
}

function formatValorInput(n: number): string {
  return formatMoneyInput(n);
}

function addMonthsIso(iso: string, months: number): string {
  const [y, m, d] = iso.slice(0, 10).split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1 + months, d));
  const yy = dt.getUTCFullYear();
  const mm = String(dt.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(dt.getUTCDate()).padStart(2, "0");
  return `${yy}-${mm}-${dd}`;
}

function addDaysIso(iso: string, days: number): string {
  const [y, m, d] = iso.slice(0, 10).split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  const yy = dt.getUTCFullYear();
  const mm = String(dt.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(dt.getUTCDate()).padStart(2, "0");
  return `${yy}-${mm}-${dd}`;
}

const RECORRENCIAS = [
  { value: "unica", label: "Parcela única" },
  { value: "semanal", label: "Semanal" },
  { value: "quinzenal", label: "Quinzenal" },
  { value: "mensal", label: "Mensal" },
  { value: "bimestral", label: "Bimestral" },
  { value: "trimestral", label: "Trimestral" },
  { value: "semestral", label: "Semestral" },
  { value: "anual", label: "Anual" },
] as const;

type Recorrencia = (typeof RECORRENCIAS)[number]["value"];

const RECORRENCIA_QTD_PADRAO: Record<Recorrencia, string> = {
  unica: "1",
  semanal: "4",
  quinzenal: "2",
  mensal: "12",
  bimestral: "6",
  trimestral: "4",
  semestral: "2",
  anual: "2",
};

function addRecorrenciaIso(
  iso: string,
  freq: Recorrencia,
  index: number,
): string {
  if (index <= 0 || freq === "unica") return iso.slice(0, 10);
  if (freq === "semanal") return addDaysIso(iso, 7 * index);
  if (freq === "quinzenal") return addDaysIso(iso, 14 * index);
  if (freq === "mensal") return addMonthsIso(iso, index);
  if (freq === "bimestral") return addMonthsIso(iso, 2 * index);
  if (freq === "trimestral") return addMonthsIso(iso, 3 * index);
  if (freq === "semestral") return addMonthsIso(iso, 6 * index);
  return addMonthsIso(iso, 12 * index);
}

type ParcelaDraft = {
  id?: string;
  vencimento: string;
  valor: string;
  label?: string;
  locked?: boolean;
};

function buildParcelasDraft(
  valorParcela: number,
  quantidade: number,
  primeiroVencimento: string,
  freq: Recorrencia,
  indeterminado = false,
): ParcelaDraft[] {
  const n = Math.max(2, Math.floor(quantidade));
  return Array.from({ length: n }, (_, i) => {
    const vencimento = addRecorrenciaIso(primeiroVencimento, freq, i);
    return {
      vencimento,
      valor: formatValorInput(valorParcela),
      label: indeterminado
        ? mesParcelaLabel(vencimento)
        : `${i + 1}/${n}`,
    };
  });
}

const MESES_PARCELA = [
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

function mesParcelaLabel(iso: string) {
  const [year, month] = iso.slice(0, 7).split("-").map(Number);
  if (!year || !month) return iso.slice(0, 7);
  return `${MESES_PARCELA[month - 1]}/${String(year).slice(2)}`;
}

function emptyForm(
  tipo: "receber" | "pagar",
  defaultCentro = "",
  defaultCategoria = "",
): FormState {
  return {
    descricao: "",
    parceiroId: NONE,
    categoria: defaultCategoria,
    centro: defaultCentro,
    vencimento: todayIso(),
    valor: "",
    status: "aberto",
    parcela: "",
    natureza: "variavel",
  };
}

type DisplayRow =
  | { kind: "single"; titulo: TituloFinanceiro }
  | { kind: "group"; grupoId: string; titulos: TituloFinanceiro[] };

function buildDisplayRows(
  filtered: TituloFinanceiro[],
  vista: VistaParcelas,
): DisplayRow[] {
  if (vista === "lista") {
    return filtered.map((titulo) => ({ kind: "single" as const, titulo }));
  }
  const seen = new Set<string>();
  const out: DisplayRow[] = [];
  for (const t of filtered) {
    if (!t.grupoParcelasId) {
      out.push({ kind: "single", titulo: t });
      continue;
    }
    if (seen.has(t.grupoParcelasId)) continue;
    seen.add(t.grupoParcelasId);
    const titulos = filtered
      .filter((x) => x.grupoParcelasId === t.grupoParcelasId)
      .sort((a, b) => a.vencimento.localeCompare(b.vencimento));
    out.push({ kind: "group", grupoId: t.grupoParcelasId, titulos });
  }
  return out;
}

function groupSummary(titulos: TituloFinanceiro[]) {
  const first = titulos[0];
  const total = titulos.reduce((s, t) => s + tituloValorDevido(t), 0);
  const pagas = titulos.filter((t) => t.status === "pago").length;
  const abertas = titulos.filter(
    (t) => t.status === "aberto" || t.status === "atrasado",
  );
  const proxima = abertas[0] ?? first;
  let statusResumo: StatusTitulo = "aberto";
  if (pagas === titulos.length) statusResumo = "pago";
  else if (titulos.some((t) => t.status === "atrasado"))
    statusResumo = "atrasado";
  else if (titulos.some((t) => t.status === "cancelado") && pagas === 0)
    statusResumo = "cancelado";
  return {
    descricao: first?.descricao ?? "",
    parceiro: first?.parceiro ?? "",
    categoria: first?.categoria || first?.centro || "",
    centro: first?.centro || first?.categoria || "",
    vencimento: proxima?.vencimento ?? first?.vencimento ?? "",
    total,
    n: titulos.length,
    pagas,
    statusResumo,
  };
}

function compactConta(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}

/** Admin da operação Zone Connection (plataforma ou tenant com esse nome). */
function isContaAdmZoneConnection(session: ReturnType<typeof getSession>) {
  if (!session) return false;
  if (session.role === "super_admin") return true;
  if (session.role !== "admin") return false;
  if (
    session.tenantId === PLATFORM_TENANT_ID ||
    session.tenant?.id === PLATFORM_TENANT_ID
  ) {
    return true;
  }
  const name = compactConta(session.tenant?.name ?? "");
  const slug = compactConta(session.tenant?.slug ?? "");
  return name.includes("zoneconnection") || slug.includes("zoneconnection");
}

export function FinanceiroTitulosPanel({
  tipo,
  title,
  description,
  readOnly = false,
  ocultarComissao = false,
}: {
  tipo: "receber" | "pagar";
  title: string;
  description: string;
  readOnly?: boolean;
  /** Comissões não entram na lista nem nos totais (ficam em Comissão). */
  ocultarComissao?: boolean;
}) {
  const navigate = useNavigate();
  const [items, setItems] = useState<TituloFinanceiro[]>([]);
  const [parceiros, setParceiros] = useState<ParceiroFinanceiro[]>([]);
  const [catalogTipos, setCatalogTipos] = useState<DespesaTipo[]>([]);
  const [search, setSearch] = useState("");
  const [periodo, setPeriodo] = useState<PeriodoFiltro>("mes");
  const [ano, setAno] = useState(() => new Date().getFullYear());
  const [mes, setMes] = useState<number | "todos">(
    () => new Date().getMonth() + 1,
  );
  const [dataDe, setDataDe] = useState("");
  const [dataAte, setDataAte] = useState("");
  const [status, setStatus] = useState<StatusTitulo | "todos">("todos");
  const [categoriaFiltro, setCategoriaFiltro] = useState("todos");
  const catalogLabel = tipo === "receber" ? "Categoria" : "Centro de custo";
  const [open, setOpen] = useState(false);
  const [formMode, setFormMode] = useState<"create" | "edit" | "edit-grupo">(
    "create",
  );
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingGrupoId, setEditingGrupoId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(() => emptyForm(tipo));
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<TituloFinanceiro | null>(
    null,
  );
  const [deleteGrupoTarget, setDeleteGrupoTarget] = useState<{
    grupoId: string;
    descricao: string;
    n: number;
    pagas: number;
  } | null>(null);
  const [comprovanteAlvo, setComprovanteAlvo] = useState<{
    entityType: "financeiro_titulo";
    entityId: string;
    descricao: string;
  } | null>(null);
  const [baixarTarget, setBaixarTarget] = useState<TituloFinanceiro | null>(
    null,
  );
  const [detalhesTarget, setDetalhesTarget] = useState<TituloFinanceiro | null>(
    null,
  );
  const [baixarData, setBaixarData] = useState(todayIso());
  const [baixarForma, setBaixarForma] = useState<string>(FORMAS[0]);
  const [busy, setBusy] = useState(false);
  const [quickKind, setQuickKind] = useState<QuickKind>(null);
  const [quickNome, setQuickNome] = useState("");
  const [quickDocumento, setQuickDocumento] = useState("");
  const [quickSaving, setQuickSaving] = useState(false);
  const [parcelado, setParcelado] = useState(false);
  const [recorrencia, setRecorrencia] = useState<Recorrencia>("unica");
  const [recorrenciaIndeterminada, setRecorrenciaIndeterminada] =
    useState(false);
  const [qtdParcelas, setQtdParcelas] = useState("2");
  const [parcelasDraft, setParcelasDraft] = useState<ParcelaDraft[]>([]);
  const [grupoParcelaSelecionada, setGrupoParcelaSelecionada] =
    useState<GrupoParcelaTipo | null>(null);
  const [valorGrupoParcelas, setValorGrupoParcelas] = useState("");
  const [formTab, setFormTab] = useState<TituloFormTab>("dados");
  const session = getSession();
  const aReceberSegueFiltro =
    tipo === "receber" && isContaAdmZoneConnection(session);
  const isPlatformAdmin = session?.role === "super_admin";
  const canUseContrato =
    isPlatformAdmin ||
    session?.role === "admin" ||
    session?.permissions?.modules?.financeiro === true;
  const isAssinaturaPlataforma = isPlatformAdmin && tipo === "receber";
  const [comoContrato, setComoContrato] = useState(false);
  const passosTitulo: { id: TituloFormTab; label: string }[] = comoContrato
    ? [
        { id: "dados", label: tipo === "pagar" ? "Dados e pagamento" : "Dados e cobrança" },
        { id: "contrato", label: "Contrato" },
      ]
    : [
        { id: "dados", label: tipo === "pagar" ? "Dados e pagamento" : "Dados e cobrança" },
        { id: "confirmacao", label: "Confirmação" },
      ];
  const [hideValues] = useHideFinanceiroValues();
  const canCreateFin = !readOnly && canFinanceiroAction(session, "create");
  const canEditFin = !readOnly && canFinanceiroAction(session, "edit");
  const canDeleteFin = !readOnly && canFinanceiroAction(session, "delete");
  const canLancarComissao = tipo === "receber" && canCreateFin;
  const [comissaoDialogOpen, setComissaoDialogOpen] = useState(false);
  const [parcelarAdesao, setParcelarAdesao] = useState(false);
  const [qtdParcelasAdesao, setQtdParcelasAdesao] = useState("2");
  const [contratoForm, setContratoForm] = useState<ContratoFormState>(() =>
    emptyContratoForm(),
  );
  const [tenants, setTenants] = useState<Tenant[]>([]);
  const [origemFiltro, setOrigemFiltro] = useState<
    "todos" | "normal" | "contrato" | "comissao"
  >("todos");
  const [grupoOpen, setGrupoOpen] = useState(false);
  const [grupoTitulos, setGrupoTitulos] = useState<TituloFinanceiro[]>([]);
  const [grupoMeta, setGrupoMeta] = useState<{
    descricao: string;
    parceiro: string;
  } | null>(null);
  const [vistaParcelas, setVistaParcelasState] = useState<VistaParcelas>(() =>
    getVistaParcelas(),
  );
  const [vistaLista, setVistaLista] = useState<"tabela" | "cards">("tabela");
  const [expandedGrupos, setExpandedGrupos] = useState<Set<string>>(() => {
    if (!mocksArvoreAtivos()) return new Set();
    return new Set(
      mockTitulosArvore(tipo)
        .map((titulo) => titulo.grupoParcelasId)
        .filter((id): id is string => Boolean(id)),
    );
  });

  const categorias = useMemo(() => {
    const fromTipos = catalogTipos
      .filter((t) => t.ativo)
      .map((t) => t.nome.trim())
      .filter(Boolean);
    const current = form.categoria.trim();
    const fromItems = items
      .map((t) =>
        tipo === "pagar" ? t.centro || t.categoria : t.categoria || t.centro,
      )
      .filter((c) => c && c.trim());
    return Array.from(
      new Set(
        [
          ...fromTipos,
          ...fromItems,
          ...(current && !fromTipos.includes(current) ? [current] : []),
        ].filter(Boolean),
      ),
    ).sort((a, b) => a.localeCompare(b, "pt-BR"));
  }, [catalogTipos, items, form.categoria, tipo]);

  const load = useCallback(async () => {
    try {
      const origemConsulta =
        origemFiltro !== "todos"
          ? origemFiltro
          : ocultarComissao
            ? "sem_comissao"
            : undefined;
      const [titulos, pars, tipos, tenantList] = await Promise.all([
        fetchTitulos(tipo, undefined, origemConsulta),
        fetchParceiros(),
        isPlatformAdmin
          ? Promise.resolve([] as DespesaTipo[])
          : tipo === "receber"
            ? fetchRecebimentoTipos()
            : fetchDespesaTipos(),
        isAssinaturaPlataforma ? fetchTenants() : Promise.resolve([]),
      ]);
      setItems(withMockTitulos(tipo, titulos));
      setParceiros(pars.filter((p) => p.ativo));
      setCatalogTipos(tipos);
      if (isAssinaturaPlataforma) {
        setTenants(tenantList);
      }
    } catch (err) {
      toast.error(
        err instanceof ApiError
          ? err.message
          : "Não foi possível carregar os títulos.",
      );
    }
  }, [
    tipo,
    origemFiltro,
    ocultarComissao,
    canUseContrato,
    isPlatformAdmin,
    isAssinaturaPlataforma,
  ]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    const sync = () => setVistaParcelasState(getVistaParcelas());
    window.addEventListener("focus", sync);
    window.addEventListener("storage", sync);
    window.addEventListener(VISTA_PARCELAS_EVENT, sync);
    return () => {
      window.removeEventListener("focus", sync);
      window.removeEventListener("storage", sync);
      window.removeEventListener(VISTA_PARCELAS_EVENT, sync);
    };
  }, []);

  const categoriaOptions = useMemo(
    () => [
      {
        value: "todos",
        label:
          tipo === "receber"
            ? "Todas as categorias"
            : "Todos os centros de custo",
      },
      ...categorias.map((c) => ({ value: c, label: c })),
    ],
    [categorias, tipo],
  );

  function catalogFields(nome: string) {
    const label = nome.trim();
    return tipo === "pagar"
      ? { categoria: label, centro: label }
      : { categoria: label, centro: "" };
  }

  function openQuick(kind: Exclude<QuickKind, null>) {
    setQuickKind(kind);
    setQuickNome("");
    setQuickDocumento("");
  }

  async function handleQuickCreate(e: FormEvent) {
    e.preventDefault();
    const nome = quickNome.trim();
    if (nome.length < 2) {
      toast.error("Informe um nome com ao menos 2 caracteres.");
      return;
    }

    if (quickKind === "parceiro") {
      const documento = digitsOnly(quickDocumento);
      if (documento.length !== 11 && documento.length !== 14) {
        toast.error("Informe um CPF (11 dígitos) ou CNPJ (14 dígitos).");
        return;
      }
      setQuickSaving(true);
      try {
        const parceiroTipo: TipoParceiro =
          tipo === "receber" ? "cliente" : "fornecedor";
        const created = await createParceiro({
          nome,
          documento,
          tipo: parceiroTipo,
        });
        setParceiros((prev) =>
          [...prev, created].sort((a, b) =>
            a.nome.localeCompare(b.nome, "pt-BR"),
          ),
        );
        setForm((f) => ({ ...f, parceiroId: created.id }));
        setQuickKind(null);
        toast.success("Parceiro cadastrado.");
      } catch (err) {
        toast.error(
          err instanceof ApiError
            ? err.message
            : "Não foi possível criar o parceiro.",
        );
      } finally {
        setQuickSaving(false);
      }
      return;
    }

    if (quickKind === "categoria") {
      const existing = catalogTipos.find(
        (t) => t.nome.toLowerCase() === nome.toLowerCase(),
      );
      if (existing) {
        setForm((f) => ({ ...f, ...catalogFields(existing.nome) }));
        setQuickKind(null);
        return;
      }
      // Plataforma não usa módulos de centro: só aplica o rótulo no título.
      if (isPlatformAdmin) {
        setForm((f) => ({ ...f, ...catalogFields(nome) }));
        setQuickKind(null);
        toast.success(
          tipo === "receber"
            ? "Categoria aplicada ao título."
            : "Centro de custo aplicado ao título.",
        );
        return;
      }
      setQuickSaving(true);
      try {
        const created =
          tipo === "receber"
            ? await createRecebimentoTipo({
                nome,
                natureza: "variavel",
                ativo: true,
              })
            : await createDespesaTipo({
                nome,
                natureza: form.natureza === "fixa" ? "fixa" : "variavel",
                ativo: true,
              });
        setCatalogTipos((prev) =>
          [...prev, created].sort((a, b) =>
            a.nome.localeCompare(b.nome, "pt-BR"),
          ),
        );
        setForm((f) => ({ ...f, ...catalogFields(created.nome) }));
        setQuickKind(null);
        toast.success(
          tipo === "receber"
            ? "Categoria cadastrada."
            : "Centro de custo cadastrado.",
        );
      } catch (err) {
        toast.error(
          err instanceof ApiError
            ? err.message
            : `Não foi possível criar ${tipo === "receber" ? "a categoria" : "o centro"}.`,
        );
      } finally {
        setQuickSaving(false);
      }
    }
  }

  function ehInadimplente(t: TituloFinanceiro) {
    return tituloInadimplente(t);
  }

  function rotuloStatus(t: TituloFinanceiro) {
    if (ehInadimplente(t)) return { status: "inadimplente", label: "Inadimplente" };
    return { status: t.status, label: statusLabel(t.status) };
  }

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    const now = new Date();
    return items.filter((t) => {
      if (ocultarComissao && t.comissaoId) return false;
      const inadimplente = ehInadimplente(t);
      if (status !== "todos") {
        if (inadimplente) {
          if (status !== "atrasado") return false;
        } else if (t.status !== status) return false;
      }
      if (categoriaFiltro !== "todos") {
        const label =
          tipo === "pagar" ? t.centro || t.categoria : t.categoria || t.centro;
        if (label !== categoriaFiltro) return false;
      }
      const intervaloAtivo = Boolean(dataDe || dataAte);
      if (intervaloAtivo) {
        if (!tituloNoIntervalo(t, dataDe, dataAte) && !inadimplente) return false;
      } else if (typeof mes === "number") {
        const inicio = `${ano}-${String(mes).padStart(2, "0")}-01`;
        const ultimo = new Date(ano, mes, 0);
        const fim = `${ultimo.getFullYear()}-${String(ultimo.getMonth() + 1).padStart(2, "0")}-${String(ultimo.getDate()).padStart(2, "0")}`;
        if (!tituloNoIntervalo(t, inicio, fim) && !inadimplente) return false;
      } else if (!tituloVisivelNoPeriodo(t, periodo, now) && !inadimplente) return false;
      if (!q) return true;
      return (
        t.descricao.toLowerCase().includes(q) ||
        (t.parceiro ?? "").toLowerCase().includes(q) ||
        (t.categoria ?? "").toLowerCase().includes(q)
      );
    });
  }, [
    items,
    search,
    periodo,
    ano,
    mes,
    dataDe,
    dataAte,
    status,
    categoriaFiltro,
    tipo,
    ocultarComissao,
  ]);

  const kpis = useMemo(() => {
    const principal = (r: TituloFinanceiro) => Number(r.valor) || 0;
    const devido = (r: TituloFinanceiro) =>
      r.status === "atrasado"
        ? Number(r.valorAtualizado ?? r.valor) || 0
        : principal(r);
    const baseAberto =
      tipo === "receber" && !aReceberSegueFiltro ? items : rows;
    const noPeriodo = (r: TituloFinanceiro) => !ehInadimplente(r);
    const aberto = baseAberto
      .filter((r) => r.status === "aberto" && noPeriodo(r))
      .reduce((s, r) => s + principal(r), 0);
    const atrasado = baseAberto
      .filter((r) => r.status === "atrasado" && noPeriodo(r))
      .reduce((s, r) => s + devido(r), 0);
    const inadimplente = baseAberto
      .filter((r) => ehInadimplente(r))
      .reduce((s, r) => s + devido(r), 0);
    const pago = rows
      .filter((r) => r.status === "pago")
      .reduce((s, r) => s + principal(r), 0);
    return { aberto, atrasado, pago, inadimplente, aReceber: aberto + atrasado };
  }, [rows, items, tipo, aReceberSegueFiltro]);

  const displayRows = useMemo(
    () => buildDisplayRows(rows, vistaParcelas),
    [rows, vistaParcelas],
  );
  const pager = useTablePager(
    displayRows,
    `${search}|${periodo}|${ano}|${mes}|${dataDe}|${dataAte}|${status}|${categoriaFiltro}|${vistaParcelas}`,
  );

  function toggleGrupo(grupoId: string) {
    setExpandedGrupos((prev) => {
      const next = new Set(prev);
      if (next.has(grupoId)) next.delete(grupoId);
      else next.add(grupoId);
      return next;
    });
  }

  function openBaixar(t: TituloFinanceiro) {
    if (isMockArvoreId(t.id) || isMockArvoreId(t.grupoParcelasId)) {
      toast.message("Título mock só para visualizar a árvore.");
      return;
    }
    setBaixarTarget(t);
    setBaixarData(todayIso());
    setBaixarForma(FORMAS[0]);
  }

  function baixaLabel() {
    return tipo === "receber" ? "Receber" : "Pagar";
  }

  function renderTituloActions(
    t: TituloFinanceiro,
    opts?: {
      hideBaixar?: boolean;
    },
  ) {
    const podeBaixar =
      canEditFin &&
      !opts?.hideBaixar &&
      t.status !== "pago" &&
      t.status !== "cancelado";
    return (
      <div
        className="flex items-center justify-end gap-1"
        onClick={(event) => event.stopPropagation()}
      >
        {podeBaixar ? (
          <Button
            type="button"
            size="sm"
            variant="outline"
            className={BAIXA_BTN}
            onClick={() => openBaixar(t)}
          >
            <Banknote className="mr-1 size-3.5" />
            {baixaLabel()}
          </Button>
        ) : null}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-8 w-8"
              aria-label="Ações da conta"
              title="Ações"
            >
              <MoreHorizontal className="size-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-48">
            <DropdownMenuItem onClick={() => setDetalhesTarget(t)}>
              <Eye className="mr-2 size-4" />
              Ver detalhes
            </DropdownMenuItem>
            {t.comissaoId ? (
              <DropdownMenuItem
                onClick={() =>
                  void navigate({
                    to: "/financeiro/comissao",
                    search: { id: t.comissaoId! },
                  })
                }
              >
                <Percent className="mr-2 size-4" />
                Abrir comissão
              </DropdownMenuItem>
            ) : null}
            {canEditFin ? (
              <DropdownMenuItem onClick={() => openEdit(t)}>
                <Pencil className="mr-2 size-4" />
                {t.grupoParcelasId ? "Editar parcela" : "Editar"}
              </DropdownMenuItem>
            ) : null}
            {canDeleteFin ? (
              <DropdownMenuItem
                className="text-destructive focus:text-destructive"
                onClick={() => setDeleteTarget(t)}
              >
                <Trash2 className="mr-2 size-4" />
                Excluir
              </DropdownMenuItem>
            ) : null}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    );
  }

  function renderGrupoActions(titulos: TituloFinanceiro[]) {
    const first = titulos[0];
    if (!first) return null;
    const summary = groupSummary(titulos);
    return (
      <div
        className="flex items-center justify-end gap-1"
        onClick={(event) => event.stopPropagation()}
      >
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-8 w-8"
              aria-label="Ações do parcelamento"
              title="Ações"
            >
              <MoreHorizontal className="size-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-52">
            <DropdownMenuItem onClick={() => openGrupoDetalhe(titulos)}>
              <Eye className="mr-2 size-4" />
              Ver detalhes
            </DropdownMenuItem>
            {canEditFin ? (
              <DropdownMenuItem onClick={() => void openEditGrupo(titulos)}>
                <Pencil className="mr-2 size-4" />
                Editar todas
              </DropdownMenuItem>
            ) : null}
            {canDeleteFin ? (
              <DropdownMenuItem
                className="text-destructive focus:text-destructive"
                onClick={() =>
                  setDeleteGrupoTarget({
                    grupoId: first.grupoParcelasId || summary.descricao,
                    descricao: summary.descricao,
                    n: summary.n,
                    pagas: summary.pagas,
                  })
                }
              >
                <Trash2 className="mr-2 size-4" />
                Excluir todas
              </DropdownMenuItem>
            ) : null}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    );
  }

  function regenerateParcelas(
    totalRaw: string,
    qtdRaw: string,
    primeiroVenc: string,
    freq: Recorrencia = recorrencia,
  ) {
    const total = parseValor(totalRaw);
    const qtd = Number(qtdRaw);
    if (
      freq === "unica" ||
      !Number.isFinite(total) ||
      total <= 0 ||
      !Number.isFinite(qtd) ||
      qtd < 2
    ) {
      setParcelasDraft([]);
      return;
    }
    setParcelasDraft(
      buildParcelasDraft(
        total,
        qtd,
        primeiroVenc || todayIso(),
        freq,
        recorrenciaIndeterminada && freq === "mensal",
      ),
    );
  }

  function applyRecorrencia(next: Recorrencia) {
    setRecorrencia(next);
    const recorrente = next !== "unica";
    setParcelado(recorrente);
    if (next !== "mensal") setRecorrenciaIndeterminada(false);
    if (!recorrente) {
      setParcelasDraft([]);
      setQtdParcelas("1");
      return;
    }
    const qtd =
      next === "mensal" && recorrenciaIndeterminada
        ? "12"
        : RECORRENCIA_QTD_PADRAO[next];
    setQtdParcelas(qtd);
    regenerateParcelas(form.valor, qtd, form.vencimento, next);
    setFormTab("cobranca");
  }

  function toggleRecorrenciaIndeterminada() {
    const next = !recorrenciaIndeterminada;
    setRecorrenciaIndeterminada(next);
    setParcelado(true);
    setRecorrencia("mensal");
    const qtd = next ? "12" : RECORRENCIA_QTD_PADRAO.mensal;
    setQtdParcelas(qtd);
    setParcelasDraft(
      (() => {
        const total = parseValor(form.valor);
        const n = Number(qtd);
        if (!Number.isFinite(total) || total <= 0 || !Number.isFinite(n) || n < 2) {
          return [];
        }
        return buildParcelasDraft(
          total,
          n,
          form.vencimento || todayIso(),
          "mensal",
          next,
        );
      })(),
    );
    setFormTab("cobranca");
  }

  function isParcelaDoContrato(parcela: ParcelaDraft, grupo: GrupoParcelaTipo) {
    const label = parcela.label?.toLocaleLowerCase("pt-BR") ?? "";
    return grupo === "adesao"
      ? label.startsWith("adesão")
      : label.startsWith("mensalidade");
  }

  function selecionarGrupoParcelas(grupo: GrupoParcelaTipo) {
    setGrupoParcelaSelecionada(grupo);
    setValorGrupoParcelas("");
  }

  function aplicarValorAoGrupoParcelas() {
    if (!grupoParcelaSelecionada) return;
    const valor = parseValor(valorGrupoParcelas);
    if (!Number.isFinite(valor) || valor <= 0) {
      toast.error("Informe um valor válido para as parcelas selecionadas.");
      return;
    }

    setParcelasDraft((prev) =>
      prev.map((parcela) =>
        isParcelaDoContrato(parcela, grupoParcelaSelecionada)
          ? { ...parcela, valor: formatValorInput(valor) }
          : parcela,
      ),
    );
    toast.success(
      `Valor aplicado às parcelas de ${
        grupoParcelaSelecionada === "adesao" ? "adesão" : "mensalidade"
      }.`,
    );
  }

  function openCreate() {
    if (canLancarComissao && origemFiltro === "comissao") {
      setComissaoDialogOpen(true);
      return;
    }
    setFormMode("create");
    setEditingId(null);
    setEditingGrupoId(null);
    const defaultCat = categorias[0] || "";
    const next = emptyForm(tipo, defaultCat, defaultCat);
    setForm(next);
    setParcelado(false);
    setRecorrencia("unica");
    setRecorrenciaIndeterminada(false);
    setQtdParcelas(canUseContrato ? "1" : "2");
    setParcelasDraft([]);
    setGrupoParcelaSelecionada(null);
    setValorGrupoParcelas("");
    setComoContrato(false);
    setParcelarAdesao(false);
    setQtdParcelasAdesao("2");
    setContratoForm(emptyContratoForm(tenants[0]?.id ?? ""));
    setFormTab("dados");
    setOpen(true);
  }

  function openEdit(t: TituloFinanceiro) {
    if (isMockArvoreId(t.id) || isMockArvoreId(t.grupoParcelasId)) {
      toast.message("Título mock só para visualizar a árvore.");
      return;
    }
    setFormMode("edit");
    setEditingId(t.id);
    setEditingGrupoId(null);
    const temParcela = Boolean(t.parcela?.trim());
    setParcelado(temParcela);
    setParcelasDraft([]);
    setGrupoParcelaSelecionada(null);
    setValorGrupoParcelas("");
    setFormTab("dados");
    const cat = t.categoria || t.centro || categorias[0] || "";
    setForm({
      descricao: t.descricao,
      parceiroId: t.parceiroId || NONE,
      categoria: cat,
      centro: cat,
      vencimento: t.vencimento.slice(0, 10),
      valor: formatValorInput(t.valor),
      status: t.status,
      parcela: t.parcela || "",
      natureza: t.natureza === "fixa" ? "fixa" : "variavel",
    });
    setOpen(true);
  }

  async function openEditGrupo(seed: TituloFinanceiro | TituloFinanceiro[]) {
    const seedList = Array.isArray(seed) ? seed : [seed];
    const grupoId = seedList[0]?.grupoParcelasId;
    if (!grupoId) {
      toast.error("Este título não faz parte de um parcelamento.");
      return;
    }

    let rows = items
      .filter((t) => t.grupoParcelasId === grupoId)
      .sort((a, b) => a.vencimento.localeCompare(b.vencimento));
    if (rows.length === 0) {
      try {
        rows = [...(await fetchTitulos(tipo, grupoId))].sort((a, b) =>
          a.vencimento.localeCompare(b.vencimento),
        );
      } catch (err) {
        toast.error(
          err instanceof ApiError
            ? err.message
            : "Não foi possível carregar as parcelas.",
        );
        return;
      }
    }
    if (rows.length === 0) {
      toast.error("Nenhuma parcela encontrada neste grupo.");
      return;
    }

    const base = rows[0];
    setFormMode("edit-grupo");
    setEditingId(null);
    setEditingGrupoId(grupoId);
    setParcelado(false);
    setGrupoOpen(false);
    const cat = base.categoria || base.centro || categorias[0] || "";
    setForm({
      descricao: base.descricao,
      parceiroId: base.parceiroId || NONE,
      categoria: cat,
      centro: cat,
      vencimento: base.vencimento.slice(0, 10),
      valor: formatValorInput(rows.reduce((s, t) => s + t.valor, 0)),
      status: "aberto",
      parcela: "",
      natureza: base.natureza === "fixa" ? "fixa" : "variavel",
    });
    setParcelasDraft(
      rows.map((t) => ({
        id: t.id,
        vencimento: t.vencimento.slice(0, 10),
        valor: formatValorInput(t.valor),
        label: t.parcela || "",
        locked: false,
      })),
    );
    setGrupoParcelaSelecionada(null);
    setValorGrupoParcelas("");
    setFormTab("cobranca");
    setOpen(true);
  }

  function openGrupoDetalhe(titulos: TituloFinanceiro[]) {
    const first = titulos[0];
    if (!first) return;
    setGrupoMeta({ descricao: first.descricao, parceiro: first.parceiro });
    setGrupoTitulos(
      [...titulos].sort((a, b) => a.vencimento.localeCompare(b.vencimento)),
    );
    setGrupoOpen(true);
  }

  async function refreshGrupo(grupoId: string) {
    const rows = await fetchTitulos(tipo, grupoId);
    setGrupoTitulos(
      [...rows].sort((a, b) => a.vencimento.localeCompare(b.vencimento)),
    );
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();

    if (formMode === "create" && comoContrato && canUseContrato) {
      const titulo = contratoForm.titulo.trim();
      if (isAssinaturaPlataforma && !contratoForm.tenantId) {
        setFormTab("contrato");
        toast.error("Selecione a imobiliária.");
        return;
      }
      if (!isAssinaturaPlataforma && form.parceiroId === NONE) {
        setFormTab("dados");
        toast.error(
          tipo === "receber"
            ? "Selecione o cliente ou parceiro."
            : "Selecione o fornecedor.",
        );
        return;
      }
      if (titulo.length < 2) {
        setFormTab("contrato");
        toast.error("Informe o título do contrato.");
        return;
      }
      if (
        isAssinaturaPlataforma &&
        contratoForm.tipo === "assinatura" &&
        !contratoForm.plano
      ) {
        setFormTab("contrato");
        toast.error("Informe o plano da assinatura.");
        return;
      }
      if (!contratoForm.vencimento) {
        setFormTab("contrato");
        toast.error("Informe o vencimento.");
        return;
      }
      if (!form.categoria.trim()) {
        setFormTab("dados");
        toast.error(
          tipo === "receber"
            ? "Selecione a categoria."
            : "Selecione o centro de custo.",
        );
        return;
      }
      const valorAdesao = parseValor(contratoForm.valorAdesao);
      const valorMensalidade = parseValor(contratoForm.valorMensalidade);
      if (
        !Number.isFinite(valorAdesao) ||
        (tipo === "receber" ? valorAdesao <= 0 : valorAdesao < 0)
      ) {
        setFormTab("contrato");
        toast.error("Informe o valor de adesão.");
        return;
      }
      if (!Number.isFinite(valorMensalidade) || valorMensalidade <= 0) {
        setFormTab("contrato");
        toast.error("Informe o valor da mensalidade.");
        return;
      }
      const qtd = parcelado ? Number(qtdParcelas) : 1;
      if (!Number.isFinite(qtd) || qtd < 1) {
        setFormTab("contrato");
        toast.error("Informe a quantidade de mensalidades.");
        return;
      }
      const qtdAdesao = parcelarAdesao ? Number(qtdParcelasAdesao) : 1;
      if (!Number.isFinite(qtdAdesao) || qtdAdesao < 1) {
        setFormTab("contrato");
        toast.error("Informe a quantidade de parcelas da adesão.");
        return;
      }
      setSaving(true);
      try {
        if (isAssinaturaPlataforma) {
          await createPlatformContratoComTitulos({
            tenantId: contratoForm.tenantId,
            titulo,
            tipo: contratoForm.tipo,
            plano:
              contratoForm.tipo === "assinatura" ? contratoForm.plano : null,
            valorAdesao,
            qtdParcelasAdesao: qtdAdesao,
            valorMensalidade,
            qtdMensalidades: qtd,
            dataInicio: contratoForm.dataInicio,
            vencimento: contratoForm.vencimento,
            status: contratoForm.status,
            observacao: contratoForm.observacao.trim() || undefined,
            categoria: form.categoria.trim(),
            parceiroId: form.parceiroId === NONE ? undefined : form.parceiroId,
          });
        } else {
          await createPlatformFornecedorContratoComTitulos({
            parceiroId: form.parceiroId,
            titulo,
            tipo,
            centro:
              tipo === "pagar" ? form.centro.trim() : form.categoria.trim(),
            valorAdesao,
            qtdParcelasAdesao: valorAdesao > 0 ? qtdAdesao : undefined,
            valorMensalidade,
            qtdMensalidades: qtd,
            dataInicio: contratoForm.dataInicio,
            vencimento: contratoForm.vencimento,
            observacao: contratoForm.observacao.trim() || undefined,
          });
        }
        toast.success(
          `Contrato criado com ${qtdAdesao} parcela${qtdAdesao === 1 ? "" : "s"} de adesão e ${qtd} mensalidade${qtd === 1 ? "" : "s"}.`,
        );
        setOpen(false);
        await load();
      } catch (err) {
        toast.error(
          err instanceof ApiError ? err.message : "Não foi possível salvar.",
        );
      } finally {
        setSaving(false);
      }
      return;
    }

    const descricao = form.descricao.trim();
    if (descricao.length < 2) {
      setFormTab("dados");
      toast.error("Informe a descrição.");
      return;
    }
    if (!form.categoria.trim()) {
      setFormTab("dados");
      toast.error(
        tipo === "receber"
          ? "Selecione a categoria."
          : "Selecione o centro de custo.",
      );
      return;
    }
    const catalog = catalogFields(form.categoria);

    if (formMode === "create" && parcelado) {
      if (parcelasDraft.length < 2) {
        setFormTab("cobranca");
        toast.error("Gere ao menos 2 parcelas.");
        return;
      }
      const parcelas: { vencimento: string; valor: number }[] = [];
      for (const p of parcelasDraft) {
        const v = parseValor(p.valor);
        if (!Number.isFinite(v) || v <= 0) {
          setFormTab("cobranca");
          toast.error("Informe um valor válido em todas as parcelas.");
          return;
        }
        if (!p.vencimento) {
          toast.error("Informe o vencimento de todas as parcelas.");
          return;
        }
        parcelas.push({ vencimento: p.vencimento, valor: v });
      }
      setSaving(true);
      try {
        await createTitulosParcelado({
          tipo,
          descricao,
          parceiroId: form.parceiroId === NONE ? undefined : form.parceiroId,
          categoria: catalog.categoria,
          centro: catalog.centro,
          parcelas,
          indeterminado:
            recorrencia === "mensal" && recorrenciaIndeterminada,
          ...(tipo === "pagar" ? { natureza: form.natureza } : {}),
        });
        toast.success(
          recorrencia === "mensal" && recorrenciaIndeterminada
            ? "Conta mensal contínua criada. Os próximos meses entram automaticamente no fluxo de caixa."
            : `${parcelas.length} lançamentos criados. Eles aparecem no fluxo de caixa nas datas de vencimento.`,
        );
        setOpen(false);
        await load();
      } catch (err) {
        toast.error(
          err instanceof ApiError ? err.message : "Não foi possível salvar.",
        );
      } finally {
        setSaving(false);
      }
      return;
    }

    if (formMode === "edit-grupo") {
      if (!editingGrupoId) {
        toast.error("Grupo de parcelas inválido.");
        return;
      }
      const parcelas: {
        id: string;
        vencimento: string;
        valor: number;
      }[] = [];
      for (const p of parcelasDraft) {
        if (!p.id) continue;
        const v = parseValor(p.valor);
        if (!Number.isFinite(v) || v <= 0) {
          toast.error("Informe um valor válido em todas as parcelas.");
          return;
        }
        if (!p.vencimento) {
          toast.error("Informe o vencimento de todas as parcelas.");
          return;
        }
        parcelas.push({ id: p.id, vencimento: p.vencimento, valor: v });
      }
      if (parcelas.length === 0) {
        toast.error("Nenhuma parcela para editar.");
        return;
      }
      setSaving(true);
      try {
        const result = await updateTitulosGrupo(editingGrupoId, {
          descricao,
          parceiroId: form.parceiroId === NONE ? null : form.parceiroId,
          categoria: catalog.categoria,
          centro: catalog.centro,
          ...(tipo === "pagar" ? { natureza: form.natureza } : {}),
          parcelas,
        });
        toast.success(`${result.updated} parcela(s) atualizada(s).`);
        setOpen(false);
        setEditingGrupoId(null);
        await load();
      } catch (err) {
        toast.error(
          err instanceof ApiError ? err.message : "Não foi possível salvar.",
        );
      } finally {
        setSaving(false);
      }
      return;
    }

    const valor = parseValor(form.valor);
    if (!Number.isFinite(valor) || valor <= 0) {
      toast.error("Informe um valor válido.");
      return;
    }
    setSaving(true);
    try {
      const payload = {
        tipo,
        descricao,
        parceiroId: form.parceiroId === NONE ? undefined : form.parceiroId,
        categoria: catalog.categoria,
        centro: catalog.centro,
        vencimento: form.vencimento,
        valor,
        status: form.status,
        parcela:
          formMode === "edit" && !parcelado
            ? ""
            : form.parcela.trim() || undefined,
        ...(tipo === "pagar" ? { natureza: form.natureza } : {}),
      };
      if (formMode === "create") {
        const created = await createTitulo(payload);
        toast.success(
          form.status === "pago"
            ? "Título criado e baixado no fluxo de caixa."
            : "Título criado.",
        );
        if (form.status === "pago") {
          setComprovanteAlvo({
            entityType: "financeiro_titulo",
            entityId: created.id,
            descricao: created.descricao,
          });
        }
      } else if (editingId) {
        await updateTitulo(editingId, {
          ...payload,
          parceiroId: form.parceiroId === NONE ? null : form.parceiroId,
        });
        toast.success("Título atualizado.");
      }
      setOpen(false);
      await load();
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : "Não foi possível salvar.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function onBaixar() {
    if (!baixarTarget) return;
    const grupoId = baixarTarget.grupoParcelasId;
    setBusy(true);
    try {
      await baixarTitulo(baixarTarget.id, {
        dataPagamento: baixarData,
        formaPagamento: baixarForma,
      });
      toast.success(
        tipo === "receber"
          ? "Recebimento registrado."
          : "Pagamento registrado.",
      );
      setComprovanteAlvo({
        entityType: "financeiro_titulo",
        entityId: baixarTarget.id,
        descricao: baixarTarget.descricao,
      });
      setBaixarTarget(null);
      await load();
      if (grupoOpen && grupoId) {
        await refreshGrupo(grupoId);
      }
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : "Não foi possível baixar.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function onDelete() {
    if (!deleteTarget) return;
    setBusy(true);
    try {
      await deleteTitulo(deleteTarget.id);
      toast.success("Título excluído.");
      setDeleteTarget(null);
      await load();
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : "Não foi possível excluir.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function onDeleteGrupo() {
    if (!deleteGrupoTarget) return;
    setBusy(true);
    try {
      const result = await deleteTitulosGrupo(deleteGrupoTarget.grupoId);
      toast.success(
        `${result.deleted} parcela${result.deleted === 1 ? "" : "s"} excluída${result.deleted === 1 ? "" : "s"}.`,
      );
      setDeleteGrupoTarget(null);
      setGrupoOpen(false);
      setGrupoTitulos([]);
      setGrupoMeta(null);
      await load();
    } catch (err) {
      toast.error(
        err instanceof ApiError
          ? err.message
          : "Não foi possível excluir o parcelamento.",
      );
    } finally {
      setBusy(false);
    }
  }

  const mesNome =
    typeof mes === "number"
      ? new Date(ano, mes - 1, 1).toLocaleDateString("pt-BR", {
          month: "long",
        })
      : "";
  const periodoKpi =
    dataDe || dataAte
      ? "no período"
      : mesNome
        ? `em ${mesNome} de ${ano}`
        : periodo === "trimestre"
          ? "neste trimestre"
          : periodo === "ano"
            ? "neste ano"
            : periodo === "tudo"
              ? "no total"
              : "neste mês";

  return (
    <div>
      <PageHeader
        title={title}
        description={description}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <HideFinanceValuesButton />
            {canCreateFin ? (
              <>
                {canLancarComissao ? (
                  <Button
                    type="button"
                    variant="outline"
                    className={SOFT_BTN}
                    onClick={() => setComissaoDialogOpen(true)}
                  >
                    <Percent className="w-4 h-4 mr-1" />
                    Lançar comissão
                  </Button>
                ) : null}
                <Button
                  onClick={openCreate}
                  className={BRAND_GRADIENT_BTN}
                  style={BRAND_GRADIENT_STYLE}
                >
                  <Plus className="w-4 h-4 mr-1" />
                  Novo título
                </Button>
              </>
            ) : null}
          </div>
        }
      />

      <PagePanel
        inset="muted"
        className="mb-4"
        title={
          tipo === "receber"
            ? aReceberSegueFiltro
              ? dataDe || dataAte
                ? "A receber no período"
                : mesNome
                  ? `A receber em ${mesNome}`
                  : periodo === "trimestre"
                    ? "A receber no trimestre"
                    : periodo === "ano"
                      ? "A receber no ano"
                      : periodo === "tudo"
                        ? "A receber no total"
                        : "A receber neste mês"
              : "Tudo a receber"
            : dataDe || dataAte
            ? "Indicadores do período"
            : mesNome
              ? `Indicadores de ${mesNome}`
              : periodo === "trimestre"
                ? "Indicadores do trimestre"
                : periodo === "ano"
                  ? "Indicadores do ano"
                  : periodo === "tudo"
                    ? "Indicadores"
                    : "Indicadores do mês"
        }
        description={
          tipo === "receber"
            ? aReceberSegueFiltro
              ? "A receber e atrasado seguem o período do filtro. Inadimplente soma o que já venceu e ainda não foi pago, em qualquer mês. Recebido segue o mesmo recorte."
              : "A receber soma tudo em aberto e atrasado, de qualquer mês, inclusive comissão. Recebido segue o período filtrado."
            : "Abertos pelo principal. Atrasados com multa de 2% e juros de 1% a.m. (pro rata)."
        }
      >
      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <FinanceKpiCard
          variant="dash"
          label={
            tipo === "receber"
              ? aReceberSegueFiltro
                ? `A receber ${periodoKpi}`
                : "A receber"
              : `A pagar ${periodoKpi}`
          }
          value={tipo === "receber" ? kpis.aReceber : kpis.aberto}
          icon={Clock3}
          tone="teal"
          blurValue={hideValues}
        />
        <FinanceKpiCard
          variant="dash"
          label={
            tipo === "receber" && !aReceberSegueFiltro
              ? "Atrasado"
              : `Atrasado ${periodoKpi}`
          }
          value={kpis.atrasado}
          icon={AlertTriangle}
          tone="rose"
          blurValue={hideValues}
        />
        <FinanceKpiCard
          variant="dash"
          label="Inadimplente"
          value={kpis.inadimplente}
          icon={AlertTriangle}
          tone="rose"
          blurValue={hideValues}
        />
        <FinanceKpiCard
          variant="dash"
          label={
            tipo === "receber" ? `Recebido ${periodoKpi}` : `Pago ${periodoKpi}`
          }
          value={kpis.pago}
          icon={CheckCircle2}
          tone="emerald"
          blurValue={hideValues}
        />
      </section>
      </PagePanel>

      <div className={FILTER_BAR_SHELL}>
        <div className="relative min-w-0 flex-1">
          <Search className={FILTER_SEARCH_ICON} />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar título, parceiro…"
            className={cn("pl-9", FILTER_CONTROL)}
          />
        </div>
        <div className="inline-flex shrink-0 rounded-lg border bg-background p-0.5">
          <Button
            type="button"
            size="sm"
            variant={vistaLista === "tabela" ? "secondary" : "ghost"}
            className="h-8 gap-1.5 px-2.5"
            onClick={() => setVistaLista("tabela")}
          >
            <LayoutList className="h-4 w-4" />
            Tabela
          </Button>
          <Button
            type="button"
            size="sm"
            variant={vistaLista === "cards" ? "secondary" : "ghost"}
            className="h-8 gap-1.5 px-2.5"
            onClick={() => setVistaLista("cards")}
          >
            <LayoutGrid className="h-4 w-4" />
            Cards
          </Button>
        </div>
        <FiltrosPainel
          kicker={tipo === "receber" ? "Contas a receber" : "Contas a pagar"}
          description="Período, status e categoria."
          resultCount={rows.length}
          activeCount={
            [
              periodo !== "mes",
              mes !== new Date().getMonth() + 1,
              ano !== new Date().getFullYear(),
              Boolean(dataDe || dataAte),
              status !== "todos",
              categoriaFiltro !== "todos",
              origemFiltro !== "todos",
            ].filter(Boolean).length
          }
          onClear={() => {
            setSearch("");
            setPeriodo("mes");
            setAno(new Date().getFullYear());
            setMes(new Date().getMonth() + 1);
            setDataDe("");
            setDataAte("");
            setStatus("todos");
            setCategoriaFiltro("todos");
            setOrigemFiltro("todos");
          }}
        >
          <div className="space-y-1.5">
            <Label>Período</Label>
            <Select value={periodo} onValueChange={(v) => setPeriodo(v as PeriodoFiltro)}>
              <SelectTrigger className={FILTRO_CAMPO}><SelectValue /></SelectTrigger>
              <SelectContent>
                {PERIODO_OPTIONS.map((o) => (
                  <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>Ano</Label>
            <Select value={String(ano)} onValueChange={(v) => setAno(Number(v))}>
              <SelectTrigger className={FILTRO_CAMPO}><SelectValue /></SelectTrigger>
              <SelectContent>
                {[1, 0, -1, -2, -3].map((offset) => {
                  const item = new Date().getFullYear() + offset;
                  return <SelectItem key={item} value={String(item)}>{item}</SelectItem>;
                })}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>Mês</Label>
            <Select
              value={mes === "todos" ? "todos" : String(mes)}
              onValueChange={(v) => setMes(v === "todos" ? "todos" : Number(v))}
            >
              <SelectTrigger className={FILTRO_CAMPO}><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="todos">Todos os meses</SelectItem>
                {["Janeiro","Fevereiro","Março","Abril","Maio","Junho","Julho","Agosto","Setembro","Outubro","Novembro","Dezembro"].map((label, index) => (
                  <SelectItem key={label} value={String(index + 1)}>{label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>Status</Label>
            <Select value={status} onValueChange={(v) => setStatus(v as StatusTitulo | "todos")}>
              <SelectTrigger className={FILTRO_CAMPO}><SelectValue /></SelectTrigger>
              <SelectContent>
                {STATUS_OPTIONS.map((o) => (
                  <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>De</Label>
            <Input type="date" value={dataDe} onChange={(e) => setDataDe(e.target.value)} className={FILTRO_CAMPO} />
          </div>
          <div className="space-y-1.5">
            <Label>Até</Label>
            <Input type="date" value={dataAte} onChange={(e) => setDataAte(e.target.value)} className={FILTRO_CAMPO} />
          </div>
          <div className="space-y-1.5">
            <Label>Categoria</Label>
            <Select value={categoriaFiltro} onValueChange={setCategoriaFiltro}>
              <SelectTrigger className={FILTRO_CAMPO}><SelectValue /></SelectTrigger>
              <SelectContent>
                {categoriaOptions.map((o) => (
                  <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <Label>Tipo</Label>
            <div className={cn(FILTER_VISTA_WRAP, "grid h-auto grid-cols-2 sm:flex")}>
              {(
                [
                  { value: "todos", label: "Todas" },
                  { value: "normal", label: "Normais" },
                  ...(canUseContrato ? [{ value: "contrato" as const, label: "Contratos" }] : []),
                  ...(!ocultarComissao ? [{ value: "comissao" as const, label: "Comissão" }] : []),
                ] as const
              ).map((option) => (
                <Button
                  key={option.value}
                  type="button"
                  size="sm"
                  variant={origemFiltro === option.value ? "secondary" : "ghost"}
                  className="h-8 px-3 text-xs"
                  onClick={() =>
                    setOrigemFiltro(option.value as "todos" | "normal" | "contrato" | "comissao")
                  }
                >
                  {option.label}
                </Button>
              ))}
            </div>
          </div>
        </FiltrosPainel>
      </div>

      <Card className="overflow-hidden rounded-2xl">
        {vistaLista === "cards" ? (
          displayRows.length === 0 ? (
            <p className="px-6 py-16 text-center text-sm text-muted-foreground">
              Nenhum título no filtro.
            </p>
          ) : (
            <div className="grid gap-3 p-4 sm:grid-cols-2 xl:grid-cols-3">
              {pager.pageItems.map((row) => {
                if (row.kind === "single") {
                  const t = row.titulo;
                  return (
                    <Card
                      key={t.id}
                      className="cursor-pointer space-y-2 rounded-xl border-black/5 p-3 shadow-sm"
                      onClick={() => setDetalhesTarget(t)}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="min-w-0 text-sm font-medium leading-snug">
                          {t.descricao}
                        </p>
                        <StatusPill
                          status={rotuloStatus(t).status}
                          label={rotuloStatus(t).label}
                        />
                      </div>
                      <div className="flex flex-wrap gap-1">
                        <ComissaoOrigemBadge titulo={t} />
                        {tipo === "pagar" && despesaNaturezaLabel(t.natureza) ? (
                          <span className="inline-flex items-center rounded-full bg-amber-400 px-2 py-0.5 text-[10px] font-semibold text-amber-950">
                            {despesaNaturezaLabel(t.natureza)}
                          </span>
                        ) : null}
                        {t.platformContratoId ? (
                          <span className="inline-flex items-center rounded-full bg-sky-500 px-2 py-0.5 text-[10px] font-semibold text-white">
                            Contrato
                          </span>
                        ) : null}
                      </div>
                      <p className="text-xs uppercase tracking-wide text-muted-foreground">
                        {t.parceiro || "Sem parceiro"}
                      </p>
                      <div className="flex items-start justify-between gap-2 text-xs text-muted-foreground">
                        <span>{t.categoria || t.centro || "—"}</span>
                        <span className="flex flex-col items-end text-right tabular-nums">
                          <span>
                            {t.status === "pago" && t.dataPagamento
                              ? "Data de vencimento: "
                              : null}
                            {formatDate(t.vencimento)}
                          </span>
                          {t.status === "pago" && t.dataPagamento ? (
                            <span>
                              {tipo === "receber"
                                ? "Data do recebimento"
                                : "Data do pagamento"}
                              {": "}
                              {formatDate(t.dataPagamento)}
                            </span>
                          ) : null}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs text-muted-foreground">
                          {t.parcela || "Parcela única"}
                        </span>
                        <TituloValorCell t={t} />
                      </div>
                      <div className="flex justify-end">{renderTituloActions(t)}</div>
                    </Card>
                  );
                }
                const summary = groupSummary(row.titulos);
                const expanded = expandedGrupos.has(row.grupoId);
                const isContrato = row.titulos.some((titulo) =>
                  Boolean(titulo.platformContratoId),
                );
                return (
                  <Card
                    key={row.grupoId}
                    className="space-y-2 rounded-xl border-violet-300/50 bg-violet-500/[0.10] p-3 shadow-sm dark:border-violet-400/30 dark:bg-violet-400/[0.12]"
                  >
                    <div
                      className="w-full cursor-pointer space-y-2 text-left"
                      onClick={() => openGrupoDetalhe(row.titulos)}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <TreeParentLead
                          expanded={expanded}
                          onToggle={() => toggleGrupo(row.grupoId)}
                        >
                          <p className="min-w-0 text-sm font-medium leading-snug">
                            {summary.descricao}
                          </p>
                        </TreeParentLead>
                        <StatusPill
                          status={summary.statusResumo}
                          label={
                            summary.pagas === summary.n
                              ? statusLabel("pago")
                              : `${summary.pagas}/${summary.n} pagas`
                          }
                        />
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {row.titulos.some((titulo) => titulo.comissaoId) ? (
                          <span className="inline-flex items-center rounded-full bg-violet-500 px-2 py-0.5 text-[10px] font-semibold text-white">
                            Comissão
                          </span>
                        ) : null}
                        {isContrato ? (
                          <span className="inline-flex items-center rounded-full bg-sky-500 px-2 py-0.5 text-[10px] font-semibold text-white">
                            Contrato
                          </span>
                        ) : null}
                      </div>
                      <p className="text-xs uppercase tracking-wide text-muted-foreground">
                        {summary.parceiro || "Sem parceiro"}
                      </p>
                      <div className="flex items-center justify-between text-xs text-muted-foreground">
                        <span>
                          {row.titulos.some((titulo) => titulo.recorrenciaIndeterminada)
                            ? "Mensal contínuo"
                            : `${summary.n} parcela${summary.n === 1 ? "" : "s"}`}
                        </span>
                        <span className="text-sm font-semibold tabular-nums text-foreground">
                          {brl(summary.total)}
                        </span>
                      </div>
                    </div>
                    <div className="flex justify-end">
                      {renderGrupoActions(row.titulos)}
                    </div>
                    {expanded
                      ? row.titulos.map((t, index) => (
                          <div
                            key={`${row.grupoId}-${t.id}`}
                            className="cursor-pointer rounded-lg bg-violet-500/[0.08] p-2 dark:bg-violet-400/[0.10]"
                            onClick={() => setDetalhesTarget(t)}
                          >
                            <TreeChildLead
                              last={index === row.titulos.length - 1}
                              align="start"
                            >
                              <div className="space-y-1">
                                <div className="flex items-center justify-between gap-2 text-xs">
                                  <span>Parcela {t.parcela || "—"}</span>
                                  <StatusPill
                                    status={rotuloStatus(t).status}
                                    label={rotuloStatus(t).label}
                                  />
                                </div>
                                <div className="flex items-start justify-between gap-2 text-xs text-muted-foreground">
                                  <span className="flex flex-col tabular-nums">
                                    <span>
                                      {t.status === "pago" && t.dataPagamento
                                        ? "Data de vencimento: "
                                        : null}
                                      {formatDate(t.vencimento)}
                                    </span>
                                    {t.status === "pago" && t.dataPagamento ? (
                                      <span>
                                        {tipo === "receber"
                                          ? "Data do recebimento"
                                          : "Data do pagamento"}
                                        {": "}
                                        {formatDate(t.dataPagamento)}
                                      </span>
                                    ) : null}
                                  </span>
                                  <TituloValorCell t={t} />
                                </div>
                                {renderTituloActions(t)}
                              </div>
                            </TreeChildLead>
                          </div>
                        ))
                      : null}
                  </Card>
                );
              })}
            </div>
          )
        ) : (
        <Table className={TABLE_LUX}>
          <TableHeader>
            <TableRow>
              <TableHead>Descrição</TableHead>
              <TableHead>Parceiro</TableHead>
              <TableHead>{tipo === "pagar" ? "Centro" : "Categoria"}</TableHead>
              <TableHead>Vencimento</TableHead>
              <TableHead>Parcela</TableHead>
              <TableHead className="text-right">Valor</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="w-42 text-right">Ações</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {displayRows.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={8}
                  className="h-24 text-center text-sm text-muted-foreground"
                >
                  Nenhum título no filtro.
                </TableCell>
              </TableRow>
            ) : (
              pager.pageItems.map((row) => {
                if (row.kind === "single") {
                  const t = row.titulo;
                  return (
                    <TableRow
                      key={t.id}
                      className="cursor-pointer hover:bg-muted/40"
                      onClick={() => setDetalhesTarget(t)}
                    >
                      <TableCell className="max-w-72">
                        <TituloAvatarName
                          name={t.descricao}
                          extra={
                            <>
                              <ComissaoOrigemBadge titulo={t} />
                              {tipo === "pagar" &&
                              despesaNaturezaLabel(t.natureza) ? (
                                <span className="inline-flex shrink-0 items-center rounded-full bg-amber-400 px-2 py-0.5 text-[10px] font-semibold text-amber-950">
                                  {despesaNaturezaLabel(t.natureza)}
                                </span>
                              ) : null}
                              {t.platformContratoId ? (
                                <span className="inline-flex shrink-0 items-center rounded-full bg-sky-500 px-2 py-0.5 text-[10px] font-semibold text-white">
                                  Contrato
                                </span>
                              ) : null}
                            </>
                          }
                        />
                      </TableCell>
                      <TableCell className="max-w-40 text-sm uppercase tracking-wide text-muted-foreground">
                        {t.parceiro || "—"}
                      </TableCell>
                      <TableCell className="max-w-32 truncate text-sm text-muted-foreground">
                        {t.categoria || t.centro || "—"}
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-xs text-muted-foreground tabular-nums">
                        {formatDate(t.vencimento)}
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {t.parcela || "—"}
                      </TableCell>
                      <TableCell className="text-right">
                        <TituloValorCell t={t} />
                      </TableCell>
                      <TableCell>
                        <StatusPill
                          status={rotuloStatus(t).status}
                          label={rotuloStatus(t).label}
                        />
                      </TableCell>
                      <TableCell>{renderTituloActions(t)}</TableCell>
                    </TableRow>
                  );
                }

                const summary = groupSummary(row.titulos);
                const expanded = expandedGrupos.has(row.grupoId);
                const isContrato = row.titulos.some((titulo) =>
                  Boolean(titulo.platformContratoId),
                );
                return (
                  <Fragment key={row.grupoId}>
                    <TableRow
                      className="cursor-pointer bg-violet-500/[0.10] hover:bg-violet-500/[0.16] dark:bg-violet-400/[0.12] dark:hover:bg-violet-400/[0.18]"
                      onClick={() => openGrupoDetalhe(row.titulos)}
                    >
                      <TableCell className="max-w-72">
                        <TreeParentLead
                          expanded={expanded}
                          onToggle={() => toggleGrupo(row.grupoId)}
                        >
                          <TituloAvatarName
                            name={summary.descricao}
                            extra={
                              <>
                                {row.titulos.some((titulo) => titulo.comissaoId) ? (
                                  <span className="inline-flex shrink-0 items-center rounded-full bg-violet-500 px-2 py-0.5 text-[10px] font-semibold text-white">
                                    Comissão
                                  </span>
                                ) : null}
                                {isContrato ? (
                                  <span className="inline-flex shrink-0 items-center rounded-full bg-sky-500 px-2 py-0.5 text-[10px] font-semibold text-white">
                                    Contrato
                                  </span>
                                ) : null}
                              </>
                            }
                          />
                        </TreeParentLead>
                      </TableCell>
                      <TableCell className="max-w-40 text-sm uppercase tracking-wide text-muted-foreground">
                        {summary.parceiro || "—"}
                      </TableCell>
                      <TableCell className="max-w-32 truncate text-sm text-muted-foreground">
                        {summary.categoria || summary.centro || "—"}
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-xs text-muted-foreground tabular-nums">
                        {summary.vencimento
                          ? formatDate(summary.vencimento)
                          : "—"}
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {row.titulos.some(
                          (titulo) => titulo.recorrenciaIndeterminada,
                        )
                          ? "Mensal contínuo"
                          : `${summary.n} parcela${summary.n === 1 ? "" : "s"}`}
                      </TableCell>
                      <TableCell className="text-right text-sm font-semibold tabular-nums">
                        {brl(summary.total)}
                      </TableCell>
                      <TableCell>
                        <StatusPill
                          status={summary.statusResumo}
                          label={
                            summary.pagas === summary.n
                              ? statusLabel("pago")
                              : `${summary.pagas}/${summary.n} pagas`
                          }
                        />
                      </TableCell>
                      <TableCell>{renderGrupoActions(row.titulos)}</TableCell>
                    </TableRow>
                    {expanded
                      ? row.titulos.map((t, index) => (
                          <TableRow
                            key={`${row.grupoId}-${t.id}`}
                            className="cursor-pointer bg-violet-500/[0.05] hover:bg-violet-500/[0.10] dark:bg-violet-400/[0.07] dark:hover:bg-violet-400/[0.12]"
                            onClick={() => setDetalhesTarget(t)}
                          >
                            <TableCell className="text-sm text-muted-foreground">
                              <TreeChildLead
                                last={index === row.titulos.length - 1}
                              >
                                Parcela {t.parcela || "—"}
                              </TreeChildLead>
                            </TableCell>
                            <TableCell className="max-w-40 text-sm uppercase tracking-wide text-muted-foreground">
                              {t.parceiro || "—"}
                            </TableCell>
                            <TableCell className="max-w-32 truncate text-sm text-muted-foreground">
                              {t.categoria || t.centro || "—"}
                            </TableCell>
                            <TableCell className="whitespace-nowrap text-xs text-muted-foreground tabular-nums">
                              {formatDate(t.vencimento)}
                            </TableCell>
                            <TableCell className="text-sm text-muted-foreground">
                              {t.parcela || "—"}
                            </TableCell>
                            <TableCell className="text-right">
                              <TituloValorCell t={t} />
                            </TableCell>
                            <TableCell>
                              <StatusPill
                                status={rotuloStatus(t).status}
                                label={rotuloStatus(t).label}
                              />
                            </TableCell>
                            <TableCell>{renderTituloActions(t)}</TableCell>
                          </TableRow>
                        ))
                      : null}
                  </Fragment>
                );
              })
            )}
          </TableBody>
        </Table>
        )}
        <TablePager
          page={pager.page}
          totalPages={pager.totalPages}
          total={pager.total}
          onPageChange={pager.setPage}
        />
      </Card>

      <ComissaoLancamentoDialog
        open={comissaoDialogOpen}
        onOpenChange={setComissaoDialogOpen}
        mode="create"
        via="titulo"
        createSuccessMessage="Comissão lançada — também aparece em Comissões."
        onSaved={() => {
          void load();
        }}
      />

      <FormDialogShell
        open={open}
        onOpenChange={setOpen}
        icon={<Banknote className="w-5 h-5" />}
        title={
          formMode === "create"
            ? comoContrato
              ? "Novo contrato"
              : "Novo título"
            : formMode === "edit-grupo"
              ? "Editar parcelas"
              : "Editar título"
        }
        description={
          formMode === "edit-grupo"
            ? "Altere os dados comuns e o vencimento/valor de todas as parcelas, inclusive as pagas."
            : formMode === "edit" && form.status === "pago"
              ? "Título pago: alterações sincronizam o lançamento no fluxo de caixa."
              : tipo === "receber"
                ? "Conta a receber vinculada ao fluxo de caixa."
                : "Conta a pagar vinculada ao fluxo de caixa."
        }
        footer={
          <FormDialogActions>
            <Button
              type="button"
              variant="outline"
              className={SOFT_BTN}
              onClick={() => {
                const atual = passosTitulo.findIndex((item) => item.id === formTab);
                if (atual <= 0) setOpen(false);
                else setFormTab(passosTitulo[atual - 1].id);
              }}
            >
              {passosTitulo.findIndex((item) => item.id === formTab) <= 0 ? "Cancelar" : "Voltar"}
            </Button>
            {passosTitulo.findIndex((item) => item.id === formTab) < passosTitulo.length - 1 ? (
              <Button
                type="button"
                className={BRAND_GRADIENT_BTN}
                style={BRAND_GRADIENT_STYLE}
                onClick={() => {
                  const atual = passosTitulo.findIndex((item) => item.id === formTab);
                  setFormTab(passosTitulo[Math.min(passosTitulo.length - 1, atual + 1)].id);
                }}
              >
                Próximo
                <ArrowRight className="ml-1.5 size-4" />
              </Button>
            ) : (
              <Button
                type="submit"
                form="titulo-form"
                loading={saving}
                loadingText="Salvando..."
                className={BRAND_GRADIENT_BTN}
                style={BRAND_GRADIENT_STYLE}
              >
                Salvar
              </Button>
            )}
          </FormDialogActions>
        }
      >
        <FormDialogBody className="lg:grid lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start lg:gap-5">
          <form
            id="titulo-form"
            className="space-y-5 [&_label]:text-xs [&_label]:font-medium [&_label]:text-muted-foreground"
            onSubmit={onSubmit}
          >
            <ol className="flex items-center gap-2 overflow-x-auto pb-1">
              {passosTitulo.map((item, index) => {
                const ativo = item.id === formTab;
                const feito = passosTitulo.findIndex((passo) => passo.id === formTab) > index;
                return (
                  <li key={item.id} className="flex items-center gap-2">
                    <button type="button" onClick={() => setFormTab(item.id)} className="flex items-center gap-2">
                      <span className={cn("grid size-7 place-items-center rounded-full text-xs font-semibold", ativo || feito ? "bg-[#079ED4] text-white" : "bg-[#E6EEF2] text-[#5C6B76]")}>
                        {index + 1}
                      </span>
                      <span className={cn("whitespace-nowrap text-sm", ativo ? "font-semibold text-[#0B3148]" : "text-[#8B98A3]")}>{item.label}</span>
                    </button>
                    {index < passosTitulo.length - 1 ? <span className="mx-1 hidden h-px w-8 bg-[#E2E8EC] sm:block" /> : null}
                  </li>
                );
              })}
            </ol>

            <FormSection
              icon={
                formTab === "dados" ? (
                  <FileText className="h-4 w-4" />
                ) : formTab === "contrato" ? (
                  <ScrollText className="h-4 w-4" />
                ) : (
                  <Wallet className="h-4 w-4" />
                )
              }
              className={FORM_SECTION}
              title={
                formTab === "contrato"
                  ? "Configuração do contrato"
                  : formTab === "confirmacao"
                    ? "Confirmação"
                    : tipo === "pagar"
                      ? "Dados e pagamento"
                      : "Dados e cobrança"
              }
              description={
                formTab === "contrato"
                  ? "Valores de adesão, mensalidade e vigência."
                  : formTab === "confirmacao"
                    ? "Revise os dados antes de salvar."
                    : tipo === "pagar"
                      ? "Descrição, fornecedor, vencimento e valor."
                      : "Descrição, parceiro, vencimento e valor."
              }
            >
              {formTab === "confirmacao" ? (
                <dl className="grid gap-3 text-sm sm:grid-cols-2">
                  <DetailItem label="Descrição" value={form.descricao || "—"} />
                  <DetailItem label={tipo === "pagar" ? "Fornecedor" : "Parceiro"} value={parceiros.find((item) => item.id === form.parceiroId)?.nome || "—"} />
                  <DetailItem label={catalogLabel} value={form.categoria || "—"} />
                  <DetailItem label="Valor" value={brl(parseValor(form.valor) || 0)} />
                  <DetailItem label="Vencimento" value={form.vencimento ? formatDate(form.vencimento) : "—"} />
                  <DetailItem label="Status" value={statusLabel(form.status)} />
                </dl>
              ) : null}
              <div className={cn("grid items-end gap-3 sm:grid-cols-2", formTab === "confirmacao" && "hidden")}>
                {!comoContrato && formTab === "dados" ? (
                  <div className="space-y-1.5">
                    <Label>Descrição *</Label>
                    <Input
                      value={form.descricao}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, descricao: e.target.value }))
                      }
                      required
                    />
                  </div>
                ) : null}
                {formTab === "dados" ? (
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <Label>
                        {tipo === "pagar" ? "Fornecedor" : "Parceiro"}
                        {comoContrato && !isAssinaturaPlataforma ? " *" : ""}
                      </Label>
                      <Button
                        type="button"
                        variant="link"
                        className="h-auto p-0 text-xs"
                        onClick={() => openQuick("parceiro")}
                      >
                        {tipo === "pagar"
                          ? "+ Novo fornecedor"
                          : "+ Novo parceiro"}
                      </Button>
                    </div>
                    <Select
                      value={form.parceiroId}
                      onValueChange={(v) =>
                        setForm((f) => ({ ...f, parceiroId: v }))
                      }
                    >
                      <SelectTrigger className={FORM_CONTROL}>
                        <SelectValue
                          placeholder={
                            comoContrato && !isAssinaturaPlataforma
                              ? "Selecione"
                              : "Opcional"
                          }
                        />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value={NONE}>—</SelectItem>
                        {parceiros.map((p) => (
                          <SelectItem key={p.id} value={p.id}>
                            {p.nome}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                ) : null}
                {canUseContrato &&
                formMode === "create" &&
                formTab === "dados" ? (
                  <div
                    className={cn(
                      FORM_OPTION_CARD,
                      comoContrato && FORM_OPTION_CARD_ACTIVE,
                    )}
                  >
                    <Checkbox
                      id="titulo-contrato"
                      className="mt-0.5"
                      checked={comoContrato}
                      onCheckedChange={(checked) => {
                        const on = checked === true;
                        setComoContrato(on);
                        setFormTab(on ? "contrato" : "dados");
                        if (on) {
                          setParcelado(false);
                          setRecorrencia("unica");
                          setRecorrenciaIndeterminada(false);
                          setParcelasDraft([]);
                          setQtdParcelas("1");
                          setParcelarAdesao(false);
                          setQtdParcelasAdesao("2");
                          setContratoForm((f) => ({
                            ...f,
                            titulo: form.descricao || f.titulo,
                            tenantId: f.tenantId || tenants[0]?.id || "",
                            vencimento: form.vencimento || f.vencimento,
                          }));
                        } else {
                          setQtdParcelas("2");
                          setParcelarAdesao(false);
                        }
                      }}
                    />
                    <div className="min-w-0 flex-1">
                      <Label
                        htmlFor="titulo-contrato"
                        className="cursor-pointer"
                      >
                        Contrato
                      </Label>
                    </div>
                  </div>
                ) : null}
                {canLancarComissao &&
                formMode === "create" &&
                formTab === "dados" ? (
                  <div className={FORM_OPTION_CARD}>
                    <Checkbox
                      id="titulo-comissao"
                      className="mt-0.5"
                      checked={false}
                      onCheckedChange={(checked) => {
                        if (checked === true) {
                          setOpen(false);
                          setComissaoDialogOpen(true);
                        }
                      }}
                    />
                    <div className="min-w-0 flex-1">
                      <Label
                        htmlFor="titulo-comissao"
                        className="cursor-pointer"
                      >
                        Comissão
                      </Label>
                    </div>
                  </div>
                ) : null}
                {!comoContrato &&
                formMode === "create" &&
                formTab === "dados" ? (
                  <div className="space-y-1.5">
                    <Label>Conta fixa ou recorrente</Label>
                    <Select
                      value={recorrencia}
                      onValueChange={(value) =>
                        applyRecorrencia(value as Recorrencia)
                      }
                    >
                      <SelectTrigger className={FORM_CONTROL}>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {RECORRENCIAS.map((item) => (
                          <SelectItem key={item.value} value={item.value}>
                            {item.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                ) : null}
                {tipo === "pagar" &&
                (formTab === "dados" || formMode === "edit-grupo") ? (
                  <div className="space-y-1.5">
                    <Label>Tipo de despesa *</Label>
                    <div className={cn(FILTER_VISTA_WRAP, "h-9 p-0.5")}>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className={cn(
                          "h-8 rounded-full px-4",
                          form.natureza === "fixa"
                            ? FILTER_VISTA_BTN_ACTIVE
                            : FILTER_VISTA_BTN,
                        )}
                        onClick={() =>
                          setForm((f) => ({ ...f, natureza: "fixa" }))
                        }
                      >
                        Fixa
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className={cn(
                          "h-8 rounded-full px-4",
                          form.natureza === "variavel"
                            ? FILTER_VISTA_BTN_ACTIVE
                            : FILTER_VISTA_BTN,
                        )}
                        onClick={() =>
                          setForm((f) => ({ ...f, natureza: "variavel" }))
                        }
                      >
                        Variável
                      </Button>
                    </div>
                  </div>
                ) : null}
                {comoContrato &&
                canUseContrato &&
                formMode === "create" &&
                formTab === "contrato" ? (
                  <>
                    {isAssinaturaPlataforma ? (
                      <div className="sm:col-span-2 space-y-1.5">
                        <Label>Imobiliária *</Label>
                        <Select
                          value={contratoForm.tenantId || undefined}
                          onValueChange={(v) =>
                            setContratoForm((f) => ({ ...f, tenantId: v }))
                          }
                        >
                          <SelectTrigger className={FORM_CONTROL}>
                            <SelectValue placeholder="Selecione" />
                          </SelectTrigger>
                          <SelectContent>
                            {tenants.map((t) => (
                              <SelectItem key={t.id} value={t.id}>
                                {t.name} ({PLANO_LABELS[t.plano]})
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    ) : null}
                    <div className="sm:col-span-2 space-y-1.5">
                      <Label>Título do contrato *</Label>
                      <Input
                        value={contratoForm.titulo}
                        onChange={(e) =>
                          setContratoForm((f) => ({
                            ...f,
                            titulo: e.target.value,
                          }))
                        }
                        placeholder={
                          isAssinaturaPlataforma
                            ? "Ex.: Assinatura anual Ouro"
                            : "Ex.: Contrato de locação"
                        }
                      />
                    </div>
                    {isAssinaturaPlataforma ? (
                      <div className="space-y-1.5">
                        <Label>Tipo</Label>
                        <Select
                          value={contratoForm.tipo}
                          onValueChange={(v) =>
                            setContratoForm((f) => ({
                              ...f,
                              tipo: v as PlatformContratoTipo,
                            }))
                          }
                        >
                          <SelectTrigger className={FORM_CONTROL}>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="assinatura">
                              Assinatura
                            </SelectItem>
                            <SelectItem value="financeiro">
                              Financeiro
                            </SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    ) : null}
                    {isAssinaturaPlataforma ? (
                      <div className="space-y-1.5">
                        <Label>Status</Label>
                        <Select
                          value={contratoForm.status}
                          onValueChange={(v) =>
                            setContratoForm((f) => ({
                              ...f,
                              status: v as PlatformContratoStatus,
                            }))
                          }
                        >
                          <SelectTrigger className={FORM_CONTROL}>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="proposta">Proposta</SelectItem>
                            <SelectItem value="ativo">Ativo</SelectItem>
                            <SelectItem value="atrasado">Atrasado</SelectItem>
                            <SelectItem value="suspenso">Suspenso</SelectItem>
                            <SelectItem value="cancelado">Cancelado</SelectItem>
                            <SelectItem value="encerrado">Encerrado</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    ) : null}
                    {isAssinaturaPlataforma &&
                    contratoForm.tipo === "assinatura" ? (
                      <div className="sm:col-span-2 space-y-1.5">
                        <Label>Plano</Label>
                        <Select
                          value={contratoForm.plano}
                          onValueChange={(v) =>
                            setContratoForm((f) => ({
                              ...f,
                              plano: v as TenantPlano,
                            }))
                          }
                        >
                          <SelectTrigger className={FORM_CONTROL}>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {(Object.keys(PLANO_LABELS) as TenantPlano[]).map(
                              (p) => (
                                <SelectItem key={p} value={p}>
                                  {PLANO_LABELS[p]}
                                </SelectItem>
                              ),
                            )}
                          </SelectContent>
                        </Select>
                      </div>
                    ) : null}
                    <div className="space-y-1.5">
                      <Label>Início *</Label>
                      <Input
                        type="date"
                        value={contratoForm.dataInicio}
                        onChange={(e) =>
                          setContratoForm((f) => ({
                            ...f,
                            dataInicio: e.target.value,
                          }))
                        }
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label>Vencimento / próximo *</Label>
                      <Input
                        type="date"
                        value={contratoForm.vencimento}
                        onChange={(e) =>
                          setContratoForm((f) => ({
                            ...f,
                            vencimento: e.target.value,
                          }))
                        }
                      />
                    </div>
                    <div className="space-y-1.5 rounded-lg border border-primary/20 bg-primary/3 p-3">
                      <Label className="text-primary">
                        Adesão · valor total (R$){" "}
                        {tipo === "receber" ? "*" : "(opcional)"}
                      </Label>
                      <Input
                        inputMode="numeric"
                        value={contratoForm.valorAdesao}
                        onChange={(e) =>
                          setContratoForm((f) => ({
                            ...f,
                            valorAdesao: maskMoneyInput(e.target.value),
                          }))
                        }
                        placeholder="0,00"
                      />
                    </div>
                    <div className="space-y-1.5 rounded-lg border border-sky-500/20 bg-sky-500/3 p-3">
                      <Label className="text-sky-700 dark:text-sky-300">
                        Mensalidade · valor por cobrança (R$) *
                      </Label>
                      <Input
                        inputMode="numeric"
                        value={contratoForm.valorMensalidade}
                        onChange={(e) =>
                          setContratoForm((f) => ({
                            ...f,
                            valorMensalidade: maskMoneyInput(e.target.value),
                          }))
                        }
                        placeholder="0,00"
                      />
                    </div>
                    <div className="sm:col-span-2 flex items-start gap-3 rounded-lg border border-primary/20 bg-primary/3 px-3 py-2.5">
                      <Checkbox
                        id="contrato-adesao-parcelada"
                        className="mt-0.5"
                        checked={parcelarAdesao}
                        onCheckedChange={(checked) => {
                          const on = checked === true;
                          setParcelarAdesao(on);
                          setQtdParcelasAdesao(on ? "2" : "1");
                        }}
                      />
                      <div className="min-w-0 flex-1">
                        <Label
                          htmlFor="contrato-adesao-parcelada"
                          className="cursor-pointer"
                        >
                          Parcelar adesão
                        </Label>
                        <p className="text-xs text-muted-foreground">
                          Divide o valor total da adesão em títulos mensais
                          separados.
                        </p>
                      </div>
                    </div>
                    {parcelarAdesao ? (
                      <div className="sm:col-span-2 space-y-1.5 rounded-lg border border-primary/20 bg-primary/3 p-3">
                        <Label>Qtd. parcelas da adesão *</Label>
                        <Input
                          type="number"
                          min={2}
                          max={120}
                          value={qtdParcelasAdesao}
                          onChange={(e) => setQtdParcelasAdesao(e.target.value)}
                        />
                      </div>
                    ) : null}
                    <div className="sm:col-span-2 flex items-start gap-3 rounded-lg border border-sky-500/20 bg-sky-500/3 px-3 py-2.5">
                      <Checkbox
                        id="contrato-parcelado"
                        className="mt-0.5"
                        checked={parcelado}
                        onCheckedChange={(checked) => {
                          const on = checked === true;
                          setParcelado(on);
                          setQtdParcelas(on ? "3" : "1");
                        }}
                      />
                      <div className="min-w-0 flex-1">
                        <Label
                          htmlFor="contrato-parcelado"
                          className="cursor-pointer"
                        >
                          Parcelar mensalidades
                        </Label>
                        <p className="text-xs text-muted-foreground">
                          Sem parcelar: adesão + 1 mensalidade no vencimento.
                        </p>
                      </div>
                    </div>
                    {parcelado ? (
                      <div className="sm:col-span-2 space-y-1.5 rounded-lg border border-sky-500/20 bg-sky-500/3 p-3">
                        <Label>Qtd. mensalidades *</Label>
                        <Input
                          type="number"
                          min={1}
                          max={120}
                          value={qtdParcelas}
                          onChange={(e) => setQtdParcelas(e.target.value)}
                        />
                      </div>
                    ) : null}
                    <div className="sm:col-span-2 space-y-1.5">
                      <Label>Observação</Label>
                      <Input
                        value={contratoForm.observacao}
                        onChange={(e) =>
                          setContratoForm((f) => ({
                            ...f,
                            observacao: e.target.value,
                          }))
                        }
                        placeholder="Opcional"
                      />
                    </div>
                  </>
                ) : null}
                {!comoContrato &&
                (formTab === "dados" || formTab === "cobranca") &&
                formMode === "create" ? (
                  <div className="sm:col-span-2 space-y-1.5">
                    <Label>Recorrência</Label>
                    <Select
                      value={recorrencia}
                      onValueChange={(value) =>
                        applyRecorrencia(value as Recorrencia)
                      }
                    >
                      <SelectTrigger className={FORM_CONTROL}>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {RECORRENCIAS.map((item) => (
                          <SelectItem key={item.value} value={item.value}>
                            {item.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <p className="text-xs text-muted-foreground">
                      {recorrencia === "unica"
                        ? "Um único lançamento na data de vencimento."
                        : "Conta fixa no período: mesmo valor em cada vencimento, visível no fluxo de caixa."}
                    </p>
                  </div>
                ) : null}
                {!comoContrato &&
                (formTab === "dados" || formTab === "cobranca") &&
                formMode === "edit" ? (
                  <div
                    className={cn(
                      FORM_OPTION_CARD,
                      parcelado && FORM_OPTION_CARD_ACTIVE,
                    )}
                  >
                    <Checkbox
                      id="titulo-parcelado"
                      className="mt-0.5"
                      checked={parcelado}
                      onCheckedChange={(checked) => {
                        const on = checked === true;
                        setParcelado(on);
                        if (!on) {
                          setParcelasDraft([]);
                          setForm((f) => ({ ...f, parcela: "" }));
                        }
                      }}
                    />
                    <div className="min-w-0 flex-1">
                      <Label
                        htmlFor="titulo-parcelado"
                        className="cursor-pointer"
                      >
                        Parcelar
                      </Label>
                      <p className="text-xs text-muted-foreground">
                        Ative para informar o rótulo da parcela (ex.: 1/3).
                      </p>
                    </div>
                  </div>
                ) : null}
                {!comoContrato &&
                (formTab === "dados" || formTab === "cobranca") &&
                formMode !== "edit-grupo" ? (
                  <>
                    <div className="space-y-1.5">
                      <Label>
                        {parcelado && formMode === "create"
                          ? "1º vencimento *"
                          : "Vencimento *"}
                      </Label>
                      <Input
                        type="date"
                        value={form.vencimento}
                        onChange={(e) => {
                          const vencimento = e.target.value;
                          setForm((f) => ({ ...f, vencimento }));
                          if (parcelado && formMode === "create") {
                            regenerateParcelas(
                              form.valor,
                              qtdParcelas,
                              vencimento,
                            );
                          }
                        }}
                        required
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label>
                        {parcelado && formMode === "create"
                          ? "Valor de cada parcela (R$) *"
                          : "Valor (R$) *"}
                      </Label>
                      <Input
                        inputMode="numeric"
                        value={form.valor}
                        onChange={(e) => {
                          const valor = maskMoneyInput(e.target.value);
                          setForm((f) => ({ ...f, valor }));
                          if (parcelado && formMode === "create") {
                            regenerateParcelas(
                              valor,
                              qtdParcelas,
                              form.vencimento,
                            );
                          }
                        }}
                        required={!parcelado || formMode === "edit"}
                      />
                    </div>
                  </>
                ) : null}
                {!comoContrato &&
                (formTab === "dados" || formTab === "cobranca") &&
                parcelado &&
                formMode === "create" &&
                recorrencia === "mensal" ? (
                  <div className="sm:col-span-2">
                    <Button
                      type="button"
                      variant={recorrenciaIndeterminada ? "default" : "outline"}
                      className={cn(
                        "w-full sm:w-auto",
                        recorrenciaIndeterminada
                          ? BRAND_GRADIENT_BTN
                          : SOFT_BTN,
                      )}
                      style={
                        recorrenciaIndeterminada
                          ? BRAND_GRADIENT_STYLE
                          : undefined
                      }
                      onClick={toggleRecorrenciaIndeterminada}
                    >
                      <Repeat className="w-4 h-4 mr-1.5" />
                      {recorrenciaIndeterminada
                        ? "Repetindo todo mês (sem prazo)"
                        : "Repetir todo mês por tempo indeterminado"}
                    </Button>
                    {recorrenciaIndeterminada ? (
                      <p className="mt-1.5 text-xs text-muted-foreground">
                        Continua todo mês até você encerrar o grupo, sem data
                        de término. As parcelas seguintes entram
                        automaticamente.
                      </p>
                    ) : null}
                  </div>
                ) : null}
                {!comoContrato &&
                (formTab === "dados" || formTab === "cobranca") &&
                parcelado &&
                formMode === "create" &&
                !recorrenciaIndeterminada ? (
                  <div className="sm:col-span-2 space-y-1.5">
                    <Label>Quantidade *</Label>
                    <Input
                      type="number"
                      min={2}
                      max={120}
                      value={qtdParcelas}
                      onChange={(e) => {
                        const next = e.target.value;
                        setQtdParcelas(next);
                        regenerateParcelas(form.valor, next, form.vencimento);
                      }}
                    />
                    <p className="text-xs text-muted-foreground">
                      Quantas vezes o lançamento se repete (
                      {RECORRENCIAS.find((r) => r.value === recorrencia)?.label.toLowerCase()}
                      ).
                    </p>
                  </div>
                ) : null}
                {!comoContrato &&
                (formTab === "dados" || formTab === "cobranca") &&
                parcelado &&
                formMode === "edit" ? (
                  <div className="space-y-1.5">
                    <Label>Parcela</Label>
                    <Input
                      value={form.parcela}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, parcela: e.target.value }))
                      }
                      placeholder="Ex.: 1/3"
                    />
                  </div>
                ) : null}
                {((formTab === "dados" || formTab === "cobranca") &&
                  !comoContrato &&
                  parcelado &&
                  formMode === "create" &&
                  parcelasDraft.length > 0) ||
                ((formTab === "dados" || formTab === "cobranca") && formMode === "edit-grupo") ? (
                  <div className="sm:col-span-2 space-y-2">
                    <Label>
                      {formMode === "edit-grupo"
                        ? "Todas as parcelas"
                        : "Parcelas"}
                    </Label>
                    {formMode === "edit-grupo" &&
                    (parcelasDraft.some((p) =>
                      isParcelaDoContrato(p, "adesao"),
                    ) ||
                      parcelasDraft.some((p) =>
                        isParcelaDoContrato(p, "mensalidade"),
                      )) ? (
                      <div className="rounded-lg border border-primary/20 bg-primary/3 p-3 space-y-3">
                        <div>
                          <p className="text-sm font-medium">
                            Editar parcelas do contrato
                          </p>
                          <p className="text-xs text-muted-foreground">
                            Selecione um grupo para alterar o valor de todas as
                            suas parcelas de uma vez.
                          </p>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {parcelasDraft.some((p) =>
                            isParcelaDoContrato(p, "adesao"),
                          ) ? (
                            <Button
                              type="button"
                              size="sm"
                              variant={
                                grupoParcelaSelecionada === "adesao"
                                  ? "default"
                                  : "outline"
                              }
                              onClick={() => selecionarGrupoParcelas("adesao")}
                            >
                              Adesão (
                              {
                                parcelasDraft.filter((p) =>
                                  isParcelaDoContrato(p, "adesao"),
                                ).length
                              }
                              )
                            </Button>
                          ) : null}
                          {parcelasDraft.some((p) =>
                            isParcelaDoContrato(p, "mensalidade"),
                          ) ? (
                            <Button
                              type="button"
                              size="sm"
                              variant={
                                grupoParcelaSelecionada === "mensalidade"
                                  ? "default"
                                  : "outline"
                              }
                              onClick={() =>
                                selecionarGrupoParcelas("mensalidade")
                              }
                            >
                              Mensalidades (
                              {
                                parcelasDraft.filter((p) =>
                                  isParcelaDoContrato(p, "mensalidade"),
                                ).length
                              }
                              )
                            </Button>
                          ) : null}
                        </div>
                        {grupoParcelaSelecionada ? (
                          <div className="flex flex-col gap-2 sm:flex-row">
                            <Input
                              inputMode="numeric"
                              value={valorGrupoParcelas}
                              onChange={(e) =>
                                setValorGrupoParcelas(
                                  maskMoneyInput(e.target.value),
                                )
                              }
                              placeholder={`Valor por parcela de ${
                                grupoParcelaSelecionada === "adesao"
                                  ? "adesão"
                                  : "mensalidade"
                              }`}
                            />
                            <Button
                              type="button"
                              onClick={aplicarValorAoGrupoParcelas}
                            >
                              Aplicar valor
                            </Button>
                          </div>
                        ) : null}
                      </div>
                    ) : null}
                    <div className="max-h-56 overflow-y-auto rounded-lg border border-border/60 divide-y divide-border/50">
                      {parcelasDraft.map((p, idx) => (
                        <div
                          key={p.id ?? `parcela-${idx}`}
                          className={`grid grid-cols-[auto_1fr_1fr] gap-2 items-center p-2 ${
                            grupoParcelaSelecionada &&
                            isParcelaDoContrato(p, grupoParcelaSelecionada)
                              ? "bg-primary/10"
                              : ""
                          }`}
                        >
                          <span className="text-xs text-muted-foreground w-12">
                            {p.label || `${idx + 1}/${parcelasDraft.length}`}
                          </span>
                          <Input
                            type="date"
                            value={p.vencimento}
                            onChange={(e) => {
                              const vencimento = e.target.value;
                              setParcelasDraft((prev) =>
                                prev.map((row, i) =>
                                  i === idx ? { ...row, vencimento } : row,
                                ),
                              );
                            }}
                          />
                          <Input
                            inputMode="decimal"
                            value={p.valor}
                            onChange={(e) => {
                              const valor = maskMoneyInput(e.target.value);
                              setParcelasDraft((prev) =>
                                prev.map((row, i) =>
                                  i === idx ? { ...row, valor } : row,
                                ),
                              );
                            }}
                          />
                        </div>
                      ))}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Total:{" "}
                      {brl(
                        parcelasDraft.reduce(
                          (s, p) => s + (parseValor(p.valor) || 0),
                          0,
                        ),
                      )}
                      {formMode === "edit-grupo"
                        ? " · Alterações em parcelas pagas atualizam o lançamento no fluxo."
                        : ""}
                    </p>
                  </div>
                ) : null}
                {formTab === "dados" ||
                (formMode === "edit-grupo" && formTab === "cobranca") ? (
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <Label>{catalogLabel} *</Label>
                      <Button
                        type="button"
                        variant="link"
                        className="h-auto p-0 text-xs"
                        onClick={() => openQuick("categoria")}
                      >
                        +{" "}
                        {tipo === "receber" ? "Nova categoria" : "Novo centro"}
                      </Button>
                    </div>
                    <CategoriaSearchSelect
                      value={form.categoria}
                      options={categorias}
                      className={FORM_CONTROL}
                      onChange={(v) => {
                        const match = catalogTipos.find(
                          (item) =>
                            item.nome.toLowerCase() === v.trim().toLowerCase(),
                        );
                        setForm((f) => ({
                          ...f,
                          ...catalogFields(v),
                          ...(tipo === "pagar" && match
                            ? {
                                natureza:
                                  match.natureza === "fixa"
                                    ? "fixa"
                                    : "variavel",
                              }
                            : {}),
                        }));
                      }}
                      placeholder={
                        tipo === "receber"
                          ? "Buscar categoria…"
                          : "Buscar centro de custo…"
                      }
                    />
                  </div>
                ) : null}
                {formMode !== "edit-grupo" &&
                !comoContrato &&
                formTab === "dados" &&
                !(parcelado && formMode === "create") ? (
                  <div className="space-y-1.5">
                    <Label>Status</Label>
                    <Select
                      value={form.status}
                      onValueChange={(v) =>
                        setForm((f) => ({
                          ...f,
                          status: v as StatusTitulo,
                        }))
                      }
                    >
                      <SelectTrigger className={FORM_CONTROL}>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="aberto">Aberto</SelectItem>
                        <SelectItem value="atrasado">Atrasado</SelectItem>
                        <SelectItem value="cancelado">Cancelado</SelectItem>
                        <SelectItem value="pago">
                          {formMode === "create" ? "Pago já" : "Pago"}
                        </SelectItem>
                      </SelectContent>
                    </Select>
                    {form.status === "pago" ? (
                      <p className="text-[11px] text-muted-foreground">
                        {formMode === "create"
                          ? "Já entra como pago/recebido no fluxo de caixa."
                          : "Mudar para Aberto/Atrasado/Cancelado estorna a baixa no fluxo de caixa."}
                      </p>
                    ) : null}
                  </div>
                ) : null}
              </div>
            </FormSection>
          </form>
          <aside className="lg:sticky lg:top-0">
            <div className="rounded-2xl border border-[#E2E8EC] bg-white p-4 shadow-sm dark:border-white/10 dark:bg-[#1c2430]">
              <p className="text-sm font-medium text-[#0B3148] dark:text-white">
                {tipo === "pagar" ? "Resumo da conta" : "Resumo da cobrança"}
              </p>
              <div className="mt-3 rounded-xl bg-[#E7F6FC] px-3 py-3 dark:bg-[#132833]">
                <p className="text-xs text-[#05749E]">Valor</p>
                <p className="text-2xl font-semibold text-[#0B3148] dark:text-white">{brl(parseValor(form.valor) || 0)}</p>
              </div>
              <dl className="mt-4 space-y-2 text-sm">
                <div className="flex justify-between gap-3"><dt className="text-[#8B98A3]">Vencimento</dt><dd>{form.vencimento ? formatDate(form.vencimento) : "—"}</dd></div>
                <div className="flex justify-between gap-3"><dt className="text-[#8B98A3]">{tipo === "pagar" ? "Fornecedor" : "Parceiro"}</dt><dd className="truncate">{parceiros.find((item) => item.id === form.parceiroId)?.nome || "—"}</dd></div>
                <div className="flex justify-between gap-3"><dt className="text-[#8B98A3]">{catalogLabel}</dt><dd className="truncate">{form.categoria || form.centro || "—"}</dd></div>
                <div className="flex justify-between gap-3"><dt className="text-[#8B98A3]">Status</dt><dd>{statusLabel(form.status)}</dd></div>
              </dl>
            </div>
          </aside>
        </FormDialogBody>
      </FormDialogShell>

      <FormDialogShell
        open={quickKind !== null}
        onOpenChange={(o) => !o && setQuickKind(null)}
        icon={
          quickKind === "parceiro" ? (
            <Building2 className="w-5 h-5" />
          ) : (
            <Tags className="w-5 h-5" />
          )
        }
        title={
          quickKind === "parceiro"
            ? tipo === "pagar"
              ? "Novo fornecedor"
              : "Novo parceiro"
            : tipo === "receber"
              ? "Nova categoria"
              : "Novo centro de custo"
        }
        description={
          quickKind === "categoria"
            ? tipo === "receber"
              ? "Fica disponível em Contas a receber."
              : "Fica disponível em Contas a pagar."
            : "Criação rápida para usar neste título."
        }
        footer={
          <FormDialogActions>
            <Button
              type="button"
              variant="outline"
              className={SOFT_BTN}
              onClick={() => setQuickKind(null)}
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              form="quick-financeiro-form"
              loading={quickSaving}
              loadingText="Criando..."
              className={BRAND_GRADIENT_BTN}
              style={BRAND_GRADIENT_STYLE}
            >
              Criar
            </Button>
          </FormDialogActions>
        }
      >
        <FormDialogBody>
          <form
            id="quick-financeiro-form"
            className="space-y-3"
            onSubmit={handleQuickCreate}
          >
            <div className="space-y-1.5">
              <Label htmlFor="quick-fin-nome">Nome *</Label>
              <Input
                id="quick-fin-nome"
                value={quickNome}
                onChange={(e) => setQuickNome(e.target.value)}
                placeholder={
                  quickKind === "parceiro"
                    ? "Ex.: RedBull"
                    : quickKind === "categoria"
                      ? "Ex.: Aluguel"
                      : "Ex.: Comercial"
                }
                autoFocus
                required
              />
            </div>
            {quickKind === "parceiro" ? (
              <div className="space-y-1.5">
                <Label htmlFor="quick-fin-doc">CPF / CNPJ *</Label>
                <Input
                  id="quick-fin-doc"
                  inputMode="numeric"
                  autoComplete="off"
                  value={quickDocumento}
                  onChange={(e) =>
                    setQuickDocumento(formatCpfCnpj(e.target.value))
                  }
                  placeholder="000.000.000-00 ou 00.000.000/0000-00"
                  maxLength={18}
                  required
                />
              </div>
            ) : null}
          </form>
        </FormDialogBody>
      </FormDialogShell>

      <FormDialogShell
        open={!!baixarTarget}
        onOpenChange={(o) => !o && setBaixarTarget(null)}
        icon={<Banknote className="w-5 h-5" />}
        title={
          tipo === "receber"
            ? baixarTarget?.parcela
              ? "Receber parcela"
              : "Registrar recebimento"
            : baixarTarget?.parcela
              ? "Pagar parcela"
              : "Registrar pagamento"
        }
        description={
          baixarTarget
            ? `${baixarTarget.descricao}${
                baixarTarget.parcela ? ` · Parcela ${baixarTarget.parcela}` : ""
              }`
            : undefined
        }
        footer={
          <FormDialogActions>
            <Button
              type="button"
              variant="outline"
              onClick={() => setBaixarTarget(null)}
            >
              Cancelar
            </Button>
            <Button
              type="button"
              loading={busy}
              loadingText="Confirmando..."
              onClick={() => void onBaixar()}
            >
              {tipo === "receber" ? "Confirmar recebimento" : "Confirmar pagamento"}
            </Button>
          </FormDialogActions>
        }
      >
        {baixarTarget ? (
          <FormDialogBody className="mx-auto w-full max-w-5xl">
            <FormSection title={tipo === "receber" ? "Conta a receber" : "Conta a pagar"}>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                <DetailField label="Descrição" value={baixarTarget.descricao} />
                <DetailField
                  label={tipo === "receber" ? "Parceiro" : "Fornecedor"}
                  value={baixarTarget.parceiro || "—"}
                />
                <DetailField
                  label={tipo === "receber" ? "Categoria" : "Centro de custo"}
                  value={baixarTarget.categoria || baixarTarget.centro || "—"}
                />
                <DetailField
                  label="Parcela"
                  value={baixarTarget.parcela || "Única"}
                />
                <DetailField
                  label="Vencimento"
                  value={formatDate(baixarTarget.vencimento)}
                />
                <DetailField
                  label="Status"
                  value={
                    <Badge
                      variant="outline"
                      className={statusBadgeClass(baixarTarget.status)}
                    >
                      {rotuloStatus(baixarTarget).label}
                    </Badge>
                  }
                />
              </div>
            </FormSection>
            <FormSection title={tipo === "receber" ? "Recebimento" : "Pagamento"}>
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="rounded-2xl border border-border/70 bg-muted/30 px-4 py-3">
                  <p className="text-xs text-muted-foreground">Valor</p>
                  <p className="mt-1 text-lg font-semibold tabular-nums">
                    {brl(tituloValorDevido(baixarTarget))}
                  </p>
                  {(baixarTarget.valorAtraso ?? 0) > 0 ? (
                    <p className="mt-1 text-xs text-rose-600">
                      Principal {brl(baixarTarget.valor)} + multa{" "}
                      {brl(baixarTarget.multa ?? 0)} + juros{" "}
                      {brl(baixarTarget.juros ?? 0)}
                    </p>
                  ) : null}
                </div>
                <div className="rounded-2xl border border-border/70 bg-muted/30 px-4 py-3">
                  <p className="text-xs text-muted-foreground">Vencimento</p>
                  <p className="mt-1 text-lg font-semibold">
                    {formatDate(baixarTarget.vencimento)}
                  </p>
                </div>
                <div className="space-y-1.5 rounded-2xl border border-border/70 bg-muted/30 px-4 py-3">
                  <Label htmlFor="titulo-baixa-data">
                    {tipo === "receber"
                      ? "Data do recebimento"
                      : "Data do pagamento"}
                  </Label>
                  <Input
                    id="titulo-baixa-data"
                    type="date"
                    value={baixarData}
                    onChange={(e) => setBaixarData(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5 rounded-2xl border border-border/70 bg-muted/30 px-4 py-3 sm:col-span-3">
                  <Label>Forma de pagamento</Label>
                  <Select value={baixarForma} onValueChange={setBaixarForma}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {FORMAS.map((f) => (
                        <SelectItem key={f} value={f}>
                          {f}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <p className="text-xs text-muted-foreground">
                O lançamento entra no fluxo de caixa como realizado.
              </p>
            </FormSection>
            {isMockArvoreId(baixarTarget.id) ? null : (
              <DocumentosPanel
                entityType="financeiro_titulo"
                entityId={baixarTarget.id}
                title="Documentos"
                allowUpload={canEditFin}
                showConjuge={false}
                tagsTitle="Categorias"
                tagsDescription="Opcional. Crie ou marque a categoria do documento."
              />
            )}
          </FormDialogBody>
        ) : null}
      </FormDialogShell>

      <GuardarComprovanteDialog
        alvo={comprovanteAlvo}
        onClose={() => setComprovanteAlvo(null)}
      />

      <FormDialogShell
        open={!!detalhesTarget}
        onOpenChange={(open) => !open && setDetalhesTarget(null)}
        icon={<Eye className="size-5" />}
        title={
          detalhesTarget?.grupoParcelasId
            ? `Parcela ${detalhesTarget.parcela || "—"}`
            : tipo === "receber"
              ? "Detalhes do recebimento"
              : "Detalhes da dívida"
        }
        description={
          detalhesTarget
            ? `${detalhesTarget.descricao}${
                detalhesTarget.parceiro ? ` · ${detalhesTarget.parceiro}` : ""
              }`
            : undefined
        }
        className="max-w-2xl"
        footer={
          <FormDialogActions>
            <Button
              type="button"
              variant="outline"
              onClick={() => setDetalhesTarget(null)}
            >
              Fechar
            </Button>
            {detalhesTarget?.comissaoId ? (
              <Button asChild variant="outline">
                <Link
                  to="/financeiro/comissao"
                  search={{ id: detalhesTarget.comissaoId }}
                >
                  <Percent className="mr-2 size-4" />
                  Abrir comissão
                </Link>
              </Button>
            ) : null}
            {canEditFin &&
            detalhesTarget &&
            detalhesTarget.status !== "pago" &&
            detalhesTarget.status !== "cancelado" ? (
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  const alvo = detalhesTarget;
                  setDetalhesTarget(null);
                  openBaixar(alvo);
                }}
              >
                <Banknote className="mr-2 size-4" />
                {baixaLabel()}
              </Button>
            ) : null}
            {canEditFin && detalhesTarget ? (
              <Button
                type="button"
                onClick={() => {
                  const alvo = detalhesTarget;
                  setDetalhesTarget(null);
                  openEdit(alvo);
                }}
              >
                <Pencil className="mr-2 size-4" />
                Editar
              </Button>
            ) : null}
          </FormDialogActions>
        }
      >
        {detalhesTarget ? (
          <FormDialogBody>
            <FormSection
              title={
                detalhesTarget.grupoParcelasId
                  ? "Parcela"
                  : tipo === "receber"
                    ? "Recebimento"
                    : "Dívida"
              }
            >
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                <DetailField label="Descrição" value={detalhesTarget.descricao} />
                <DetailField
                  label={tipo === "receber" ? "Parceiro" : "Fornecedor"}
                  value={detalhesTarget.parceiro || "—"}
                />
                <DetailField
                  label={tipo === "receber" ? "Categoria" : "Centro de custo"}
                  value={
                    detalhesTarget.categoria || detalhesTarget.centro || "—"
                  }
                />
                <DetailField
                  label="Vencimento"
                  value={formatDate(detalhesTarget.vencimento)}
                />
                <DetailField
                  label="Parcela"
                  value={detalhesTarget.parcela || "Única"}
                />
                <DetailField
                  label="Valor"
                  value={brl(tituloValorDevido(detalhesTarget))}
                />
                <DetailField
                  label="Status"
                  value={
                    <Badge
                      variant="outline"
                      className={statusBadgeClass(detalhesTarget.status)}
                    >
                      {rotuloStatus(detalhesTarget).label}
                    </Badge>
                  }
                />
                {detalhesTarget.natureza ? (
                  <DetailField
                    label="Natureza"
                    value={despesaNaturezaLabel(detalhesTarget.natureza) || "—"}
                  />
                ) : null}
                {detalhesTarget.dataPagamento ? (
                  <>
                    <DetailField
                      label={
                        tipo === "receber"
                          ? "Data do recebimento"
                          : "Data do pagamento"
                      }
                      value={formatDate(detalhesTarget.dataPagamento)}
                    />
                    <DetailField
                      label="Forma de pagamento"
                      value={detalhesTarget.formaPagamento || "—"}
                    />
                  </>
                ) : null}
              </div>
              {detalhesTarget.status === "atrasado" &&
              (detalhesTarget.valorAtraso ?? 0) > 0 ? (
                <p className="text-xs text-rose-600">
                  Principal {brl(detalhesTarget.valor)} + multa{" "}
                  {brl(detalhesTarget.multa ?? 0)} + juros{" "}
                  {brl(detalhesTarget.juros ?? 0)} ({detalhesTarget.diasAtraso}{" "}
                  dia
                  {(detalhesTarget.diasAtraso ?? 0) === 1 ? "" : "s"})
                </p>
              ) : null}
            </FormSection>

            {isMockArvoreId(detalhesTarget.id) ? (
              <p className="text-sm text-muted-foreground">
                Título mock só para visualizar a árvore. Os documentos entram nas contas reais.
              </p>
            ) : (
              <DocumentosPanel
                entityType="financeiro_titulo"
                entityId={detalhesTarget.id}
                title="Documentos"
                allowUpload={canEditFin}
                showConjuge={false}
                tagsTitle="Categorias"
                tagsDescription="Opcional. Crie ou marque a categoria do documento."
              />
            )}
          </FormDialogBody>
        ) : null}
      </FormDialogShell>

      <FormDialogShell
        open={grupoOpen}
        onOpenChange={(o) => {
          if (!o) {
            setGrupoOpen(false);
            setGrupoTitulos([]);
            setGrupoMeta(null);
          }
        }}
        icon={<Eye className="size-5" />}
        title={
          tipo === "receber" ? "Detalhes do recebimento" : "Detalhes da dívida"
        }
        description={
          grupoMeta
            ? `${grupoMeta.descricao}${
                grupoMeta.parceiro ? ` · ${grupoMeta.parceiro}` : ""
              }`
            : undefined
        }
        className="max-w-2xl"
        footer={
          <FormDialogActions>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setGrupoOpen(false);
                setGrupoTitulos([]);
                setGrupoMeta(null);
              }}
            >
              Fechar
            </Button>
            {canEditFin && grupoTitulos.length > 0 ? (
              <Button
                type="button"
                onClick={() => {
                  const rows = grupoTitulos;
                  setGrupoOpen(false);
                  void openEditGrupo(rows);
                }}
              >
                <Pencil className="mr-2 size-4" />
                Editar
              </Button>
            ) : null}
          </FormDialogActions>
        }
      >
        <FormDialogBody>
          {(() => {
            const first = grupoTitulos[0];
            const pagas = grupoTitulos.filter((t) => t.status === "pago");
            const total = grupoTitulos.reduce((s, t) => s + t.valor, 0);
            const totalPago = pagas.reduce((s, t) => s + t.valor, 0);
            return (
              <>
                <FormSection title={tipo === "receber" ? "Recebimento" : "Dívida"}>
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    <DetailField
                      label="Descrição"
                      value={grupoMeta?.descricao || first?.descricao || "—"}
                    />
                    <DetailField
                      label={tipo === "receber" ? "Parceiro" : "Fornecedor"}
                      value={grupoMeta?.parceiro || first?.parceiro || "—"}
                    />
                    <DetailField
                      label={tipo === "receber" ? "Categoria" : "Centro de custo"}
                      value={first?.categoria || first?.centro || "—"}
                    />
                    <DetailField
                      label="Parcelas"
                      value={`${grupoTitulos.length}`}
                    />
                    <DetailField label="Total" value={brl(total)} />
                    <DetailField label="Em aberto" value={brl(total - totalPago)} />
                  </div>
                  {grupoTitulos.some((t) => t.recorrenciaIndeterminada) ? (
                    <p className="text-xs text-muted-foreground">
                      Recorrência sem data de término. Novas parcelas entram
                      automaticamente à frente.
                    </p>
                  ) : null}
                </FormSection>
                <FormSection title="Parcelas">
                  <div className="space-y-2">
                    {grupoTitulos.map((t) => {
                      const pago = t.status === "pago";
                      return (
                        <div
                          key={t.id}
                          className="flex cursor-pointer flex-wrap items-center justify-between gap-2 rounded-xl border border-border/70 px-3 py-2"
                          onClick={() => {
                            setGrupoOpen(false);
                            setDetalhesTarget(t);
                          }}
                        >
                          <div>
                            <p className="text-sm font-medium">
                              Parcela {t.parcela || "—"}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {brl(t.valor)}
                              {pago && t.dataPagamento
                                ? ` · ${tipo === "receber" ? "recebido" : "pago"} em ${formatDate(t.dataPagamento)}`
                                : ` · vence ${formatDate(t.vencimento)}`}
                            </p>
                          </div>
                          {pago ? (
                            <Badge
                              variant="outline"
                              className={statusBadgeClass("pago")}
                            >
                              {statusLabel("pago")}
                            </Badge>
                          ) : canEditFin && t.status !== "cancelado" ? (
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              className={BAIXA_BTN}
                              onClick={(event) => {
                                event.stopPropagation();
                                setGrupoOpen(false);
                                openBaixar(t);
                              }}
                            >
                              <Banknote className="mr-1 size-3.5" />
                              {baixaLabel()}
                            </Button>
                          ) : (
                            <Badge
                              variant="outline"
                              className={statusBadgeClass(t.status)}
                            >
                              {rotuloStatus(t).label}
                            </Badge>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </FormSection>
                {first && !isMockArvoreId(first.id) ? (
                  <DocumentosPanel
                    entityType="financeiro_titulo"
                    entityId={first.id}
                    title="Documentos"
                    allowUpload={canEditFin}
                    showConjuge={false}
                    tagsTitle="Categorias"
                    tagsDescription="Opcional. Crie ou marque a categoria do documento."
                  />
                ) : null}
              </>
            );
          })()}
        </FormDialogBody>
      </FormDialogShell>

      <AlertDialog
        open={!!deleteTarget}
        onOpenChange={(o) => !o && setDeleteTarget(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir título?</AlertDialogTitle>
            <AlertDialogDescription>
              {deleteTarget?.descricao}.
              {deleteTarget?.status === "pago"
                ? " O lançamento no fluxo de caixa também será removido e os totais do dashboard serão atualizados."
                : " Esta ação não pode ser desfeita."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={busy}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              disabled={busy}
              onClick={(e) => {
                e.preventDefault();
                void onDelete();
              }}
            >
              Excluir
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog
        open={!!deleteGrupoTarget}
        onOpenChange={(o) => !o && setDeleteGrupoTarget(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir todas as parcelas?</AlertDialogTitle>
            <AlertDialogDescription>
              {deleteGrupoTarget
                ? `${deleteGrupoTarget.descricao} — ${deleteGrupoTarget.n} parcela${deleteGrupoTarget.n === 1 ? "" : "s"}${
                    deleteGrupoTarget.pagas > 0
                      ? ` (${deleteGrupoTarget.pagas} já paga${deleteGrupoTarget.pagas === 1 ? "" : "s"})`
                      : ""
                  }. Remove o parcelamento inteiro, inclusive baixas no fluxo de caixa.`
                : null}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={busy}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              disabled={busy}
              onClick={(e) => {
                e.preventDefault();
                void onDeleteGrupo();
              }}
            >
              Excluir todas
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
