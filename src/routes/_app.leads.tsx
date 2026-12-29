import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { PageHeader } from "@/components/app-shell";
import { UploadCard, UploadDropzone } from "@/components/upload-card";
import { dashCardTone, type FinanceKpiTone } from "@/components/finance-kpi-card";
import { FlowTrack } from "@/components/flow-bar";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card } from "@/components/ui/card";
import { SkeletonTableRows } from "@/components/skeletons";
import { TablePager } from "@/components/table-pager";
import { useDeferredLoading } from "@/hooks/use-deferred-loading";
import { useTablePager } from "@/lib/use-table-pager";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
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
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Lightbulb,
  Mail,
  Phone,
  Plus,
  Search,
  Filter,
  Download,
  MoreHorizontal,
  Copy,
  MessageCircle,
  UserPlus,
  MapPin,
  Wallet,
  Sparkles,
  CalendarClock,
  Eye,
  Pencil,
  Trash2,
  UserMinus,
  Upload,
  Ban,
  FileSpreadsheet,
  FileText,
  Loader2,
  Share2,
  Snowflake,
  Inbox,
  Repeat,
  Briefcase,
  BadgeCheck,
  UserCheck,
  UserX,
  ClipboardList,
  UserRoundCog,
  UserRoundPlus,
  Users,
  Layers,
  UserRound,
  Flame,
  TriangleAlert,
  Building2,
  Globe,
  CalendarDays,
  Link2,
  Target,
  ExternalLink,
  type LucideIcon,
} from "lucide-react";
import {
  brl,
  isLeadCarteiraPropria,
  prioridadeBadgeClass,
  splitPendingInteresseKeys,
  type Lead,
} from "@/lib/crm-types";
import { MeuLeadBadge } from "@/components/meu-lead-badge";
import { LeadCadastroOrigemBadge } from "@/components/lead-cadastro-origem";
import { TornarClienteDialog } from "@/components/tornar-cliente-button";
import { EmpreendimentosInteressePanel } from "@/components/empreendimentos-interesse-panel";
import {
  DEFAULT_CATALOG_COLOR,
  funnelStageHeaderClass,
  funnelStageHeaderStyle,
} from "@/lib/catalog-colors";
import { getSession } from "@/lib/auth";
import { BRAND_GRADIENT_STYLE } from "@/lib/brand-gradient";
import { getGerenteVerLeadsGerais } from "@/lib/clientes-nav-prefs";
import { canAccessRoute } from "@/lib/permissions";
import { contratoTemplatesForRole } from "@/lib/contratos-templates";
import {
  canViewTeamData,
  canWriteTriagem as roleCanWriteTriagem,
  canReassignLead,
  canSeeRetrabalhoLead,
  isCorretorLike,
} from "@/lib/permissions";
import { canUserAction, sessionHasModuleVerb } from "@/lib/user-permissions";
import { leadPodeRedistribuir } from "@/lib/documentacao-status";
import { TableSortSelect } from "@/components/table-sort-select";
import {
  DEFAULT_TABLE_SORT,
  sortByTableOrder,
  type TableSort,
} from "@/lib/table-sort";
import { useLiveLeads } from "@/lib/leads-store";
import { loadLostLeads, type LostLead } from "@/lib/lost-leads-cache";
import { useCatalog } from "@/lib/catalog-store";
import { LostMotivoFields } from "@/components/lost-motivo-fields";
import { lostLeadAvatarClass } from "@/components/lost-leads-lux";
import { importLeads, fetchLeadById, mapApiLead, checkImportDuplicates, desvincularCorretoresApi, fetchIndicadoresPeriodo } from "@/lib/leads-api";
import {
  conferirEnvioLeadsFrios,
  devolverLeadFrio,
  enviarLeadsFrios,
  type EnvioFrioLinha,
} from "@/lib/leads-frios-api";
import { fetchEquipes, type Equipe } from "@/lib/equipes-api";
import {
  downloadImportTemplate,
  exportLeadsToExcel,
  exportLeadsToPdf,
  parseLeadsFromFile,
  applyImportConflictErrors,
  type ImportExistingIndex,
  type ParsedImportLead,
} from "@/lib/leads-io";
import {
  LeadOrigemLiberacaoBadge,
  LeadRoletaBadge,
  resolveLeadOrigemLiberacao,
} from "@/components/lead-origem-liberacao-badge";
import { LeadReatribuirDialog } from "@/components/lead-reatribuir-dialog";
import { LeadsDistribuirDialog } from "@/components/leads-distribuir-dialog";
import {
  whatsAppDigits,
  formatLeadPhone,
  formatPhone,
  isAcceptedLeadPhone,
  isValidPhone,
  phoneDigits,
  PHONE_INVALID_MESSAGE,
  PHONE_PLACEHOLDER,
} from "@/lib/phone";
import { isPlaceholderEmail } from "@/lib/email";
import type { LeadProspeccao } from "@/lib/lead-prospeccao";
import { compactProspeccao, PROSPECCAO_SIM_NAO } from "@/lib/lead-prospeccao";
import { toast } from "sonner";
import { cn, userFacingError } from "@/lib/utils";
import { ArquivosDialog } from "@/components/arquivos-dialog";
import { ContatoContratoFields } from "@/components/contato-contrato-fields";
import { CampoCep } from "@/lib/cep-lookup";
import { DocumentosPanel } from "@/components/documentos-panel";
import {
  FormDialogActions,
  FormDialogBody,
  FormDialogShell,
  FormSection,
  FormSectionNav,
} from "@/components/form-dialog";
import { LeadDetalheDialog } from "@/components/lead-detalhe-dialog";
import {
  LeadAtividadeDialog,
  type LeadAtividadePrompt,
} from "@/components/lead-atividade-dialog";
import { useTenantTheme } from "@/lib/tenant-theme";
import { ApiError } from "@/lib/api";
import { FILTRO_CAMPO, FiltrosPainel } from "@/components/filtros-painel";
import {
  FILTER_CONTROL,
  FILTER_SEARCH_ICON,
  TABLE_LUX,
  TABLE_SHELL,
} from "@/lib/filter-bar";
import {
  formatMoneyInput,
  maskMoneyInput,
  parseOptionalMoneyInput,
} from "@/lib/money-input";

type DistribuicaoFilter =
  | "all"
  | "chegaram"
  | "retrabalho"
  | "distribuidos"
  | "reatribuidos"
  | "meus"
  | "baseFria";

type LeadsSearch = {
  distribuicao?: DistribuicaoFilter;
  parados?: boolean;
  atrasados?: boolean;
};

const DIAS_PARADO = 3;

function isLeadParado(lead: Lead, dias = DIAS_PARADO): boolean {
  const raw = lead.updatedAtIso || lead.updatedAt;
  if (!raw) return false;
  const br = raw.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  const t = br
    ? new Date(Number(br[3]), Number(br[2]) - 1, Number(br[1])).getTime()
    : new Date(raw).getTime();
  if (Number.isNaN(t)) return false;
  return t < Date.now() - dias * 24 * 60 * 60 * 1000;
}

/** Mesmo critério visual da ficha: prazo, inatividade ou follow-up vencido. */
function isLeadAtrasado(lead: Lead): boolean {
  return lead.monitoramento?.visual === "vermelho";
}

function googleMapsSearchUrl(
  ...parts: Array<string | null | undefined>
): string | null {
  const query = parts
    .map((part) => part?.trim())
    .filter(Boolean)
    .join(", ");
  if (!query) return null;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

export const Route = createFileRoute("/_app/leads")({
  head: () => ({ meta: [{ title: "Leads — Zone Connection" }] }),
  validateSearch: (search: Record<string, unknown>): LeadsSearch => {
    const result: LeadsSearch = {};
    const d = search.distribuicao;
    if (
      d === "chegaram" ||
      d === "retrabalho" ||
      d === "distribuidos" ||
      d === "reatribuidos" ||
      d === "all" ||
      d === "meus" ||
      d === "baseFria"
    ) {
      result.distribuicao = d;
    }
    if (
      search.parados === true ||
      search.parados === "1" ||
      search.parados === "true"
    ) {
      result.parados = true;
    }
    if (
      search.atrasados === true ||
      search.atrasados === "1" ||
      search.atrasados === "true"
    ) {
      result.atrasados = true;
    }
    return result;
  },
  component: LeadsPage,
});

type FormState = {
  nome: string;
  telefone: string;
  email: string;
  origem: string;
  interesse: Lead["interesse"];
  cidade: string;
  bairro: string;
  prioridade: Lead["prioridade"];
  temperatura: "Quente" | "Morno" | "Frio";
  /** Renda mensal do cliente (opcional); só dígitos no input. */
  renda: string;
  /** Tipo de renda (CLT, autônomo, etc.). */
  tipoRenda: string;
  /** Estado civil do cliente (opcional). */
  estadoCivil: string;
  cpf: string;
  rg: string;
  endereco: string;
  cep: string;
  /** Orçamento máximo para imóvel (opcional). */
  orcamentoMax: string;
  /** Mínimo de quartos desejado. */
  quartosMin: string;
  /** Mínimo de vagas desejado. */
  vagasMin: string;
  pendingEmpreendimentoIds: string[];
  /** UUID da equipe (gerente). Vazio = sem seleção. */
  equipeId: string;
  /** UUID do corretor. "__pool__" = pool da equipe. Vazio = sem seleção. */
  corretorId: string;
  /** YYYY-MM-DD — cadastro retroativo. */
  createdAt: string;
  prospeccao: {
    endereco: string;
    instagram: string;
    site: string;
    linkedin: string;
    atuacao: string;
    lancamentos: string;
    usados: string;
    locacao: string;
    administracao: string;
    crmIdentificado: string;
    tecnologia: string;
    sinais: string;
    quemAbordar: string;
    produtoIndicado: string;
    fit: string;
    motivoFit: string;
  };
};

const todayInput = () => new Date().toISOString().slice(0, 10);

type PeriodoModo = "hoje" | "dia" | "semana" | "mes" | "personalizado";

function formatDiaLocal(d: Date) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

/** Dia local (YYYY-MM-DD) em que o lead chegou à imobiliária. */
function diaRecebimento(iso: string | null | undefined) {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso.slice(0, 10);
  return formatDiaLocal(d);
}

/** Intervalo inclusivo de chegada, conforme o modo escolhido no filtro. */
function intervaloRecebimento(
  modo: PeriodoModo | "",
  dia: string,
  mes: string,
  inicio: string,
  fim: string,
): { start: string; end: string } | null {
  const hoje = formatDiaLocal(new Date());
  if (modo === "hoje") return { start: hoje, end: hoje };
  if (modo === "dia" && dia) return { start: dia, end: dia };
  if (modo === "semana" && (dia || hoje)) {
    dia = dia || hoje;
    const d = new Date(`${dia}T12:00:00`);
    if (Number.isNaN(d.getTime())) return null;
    const offset = d.getDay() === 0 ? -6 : 1 - d.getDay();
    const start = new Date(d);
    start.setDate(d.getDate() + offset);
    const end = new Date(start);
    end.setDate(start.getDate() + 6);
    return { start: formatDiaLocal(start), end: formatDiaLocal(end) };
  }
  if (modo === "mes") {
    mes = /^\d{4}-\d{2}$/.test(mes) ? mes : hoje.slice(0, 7);
    const [y, m] = mes.split("-").map(Number);
    const start = new Date(y, m - 1, 1, 12);
    const end = new Date(y, m, 0, 12);
    return { start: formatDiaLocal(start), end: formatDiaLocal(end) };
  }
  if (modo === "personalizado" && inicio && fim) {
    return inicio <= fim
      ? { start: inicio, end: fim }
      : { start: fim, end: inicio };
  }
  return null;
}

function limiteIso(dia: string, fimDoDia: boolean) {
  const [y, m, d] = dia.split("-").map(Number);
  const date = new Date(y, (m || 1) - 1, d || 1, fimDoDia ? 23 : 0, fimDoDia ? 59 : 0, fimDoDia ? 59 : 0, fimDoDia ? 999 : 0);
  return date.toISOString();
}

const emptyProspeccaoForm = () => ({
  endereco: "",
  instagram: "",
  site: "",
  linkedin: "",
  atuacao: "",
  lancamentos: "",
  usados: "",
  locacao: "",
  administracao: "",
  crmIdentificado: "",
  tecnologia: "",
  sinais: "",
  quemAbordar: "",
  produtoIndicado: "",
  fit: "",
  motivoFit: "",
});

function leadProspeccaoToForm(p?: LeadProspeccao | null) {
  return {
    endereco: p?.endereco ?? "",
    instagram: p?.instagram ?? "",
    site: p?.site ?? "",
    linkedin: p?.linkedin ?? "",
    atuacao: p?.atuacao ?? "",
    lancamentos: p?.lancamentos ?? "",
    usados: p?.usados ?? "",
    locacao: p?.locacao ?? "",
    administracao: p?.administracao ?? "",
    crmIdentificado: p?.crmIdentificado ?? "",
    tecnologia: p?.tecnologia ?? "",
    sinais: p?.sinais ?? "",
    quemAbordar: p?.quemAbordar ?? "",
    produtoIndicado: p?.produtoIndicado ?? "",
    fit: p?.fit != null ? String(p.fit) : "",
    motivoFit: p?.motivoFit ?? "",
  };
}

function formProspeccaoToPayload(
  p: FormState["prospeccao"],
): LeadProspeccao | null {
  const fitRaw = p.fit.trim().replace(",", ".");
  const fit = fitRaw ? Number(fitRaw) : null;
  return (
    compactProspeccao({
      endereco: p.endereco.trim() || null,
      instagram: p.instagram.trim() || null,
      site: p.site.trim() || null,
      linkedin: p.linkedin.trim() || null,
      atuacao: p.atuacao.trim() || null,
      lancamentos: p.lancamentos.trim() || null,
      usados: p.usados.trim() || null,
      locacao: p.locacao.trim() || null,
      administracao: p.administracao.trim() || null,
      crmIdentificado: p.crmIdentificado.trim() || null,
      tecnologia: p.tecnologia.trim() || null,
      sinais: p.sinais.trim() || null,
      quemAbordar: p.quemAbordar.trim() || null,
      produtoIndicado: p.produtoIndicado.trim() || null,
      fit: Number.isFinite(fit) ? fit : null,
      motivoFit: p.motivoFit.trim() || null,
    }) ?? null
  );
}

const ORIGEM_CHIP = [
  "bg-[#F04464] text-white",
  "bg-[#12B76A] text-white",
  "bg-[#F79009] text-white",
  "bg-[#2E90FA] text-white",
  "bg-[#875BF7] text-white",
  "bg-[#EE46BC] text-white",
  "bg-[#0E9384] text-white",
  "bg-[#EF6820] text-white",
];

function origemChipClass(origem: string) {
  let n = 0;
  for (const ch of origem) n = (n + ch.charCodeAt(0)) % ORIGEM_CHIP.length;
  return ORIGEM_CHIP[n];
}

const emptyForm = (origemDefault = ""): FormState => ({
  nome: "",
  telefone: "",
  email: "",
  origem: origemDefault,
  interesse: "Comprar",
  cidade: "",
  bairro: "",
  prioridade: "Média",
  temperatura: "Morno",
  renda: "",
  tipoRenda: "",
  estadoCivil: "",
  cpf: "",
  rg: "",
  endereco: "",
  cep: "",
  orcamentoMax: "",
  quartosMin: "",
  vagasMin: "",
  pendingEmpreendimentoIds: [],
  equipeId: "",
  corretorId: "",
  createdAt: todayInput(),
  prospeccao: emptyProspeccaoForm(),
});

type FormMode = "create" | "edit";

type PlatformLeadTab =
  | "empresa"
  | "localizacao"
  | "digital"
  | "operacao"
  | "fit"
  | "funil";

type TenantLeadSection = "contato" | "documentos" | "qualificacao";

const TENANT_LEAD_SECTIONS: { id: TenantLeadSection; label: string }[] = [
  { id: "contato", label: "Contato" },
  { id: "documentos", label: "Documentos" },
  { id: "qualificacao", label: "Interesse" },
];

function LeadInput({
  id,
  label,
  required,
  optional,
  filled,
  icon,
  children,
}: {
  id: string;
  label: string;
  required?: boolean;
  optional?: boolean;
  filled?: boolean;
  icon?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id} className="text-xs font-medium">
        {label}
        {required ? <span className="text-destructive"> *</span> : null}
        {optional ? <span className="font-normal text-muted-foreground"> (opcional)</span> : null}
      </Label>
      <div className="relative">
        {icon ? (
          <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">
            {icon}
          </span>
        ) : null}
        {children}
        {filled ? (
          <Check className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-in zoom-in text-emerald-500 duration-200" />
        ) : null}
      </div>
    </div>
  );
}

function LeadFormProgress({ form }: { form: FormState }) {
  const texto = (valor: string) => valor.trim().length > 0;
  const campos = [
    form.nome.trim().length > 2,
    form.telefone.replace(/\D/g, "").length >= 10,
    form.email.includes("@"),
    texto(form.origem),
    texto(form.equipeId),
    texto(form.corretorId),
    texto(form.createdAt),
    texto(form.cpf),
    texto(form.rg),
    texto(form.endereco),
    texto(form.cep),
    texto(form.renda),
    texto(form.tipoRenda),
    texto(form.estadoCivil),
    texto(form.orcamentoMax),
    texto(form.quartosMin),
    texto(form.vagasMin),
    texto(form.cidade),
    texto(form.bairro),
    form.pendingEmpreendimentoIds.length > 0,
  ];
  const total = campos.length;
  const preenchidos = campos.filter(Boolean).length;
  const pct = Math.round((preenchidos / total) * 100);
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-xs text-muted-foreground">
        <span>{preenchidos} de {total} campos</span>
        <span>{pct}% concluído</span>
      </div>
      <FlowTrack
        percent={pct}
        tone={pct >= 100 ? "emerald" : pct >= 70 ? "sky" : "navy"}
      />
    </div>
  );
}

function leadToForm(lead: Lead): FormState {
  const temp =
    (["Quente", "Morno", "Frio"] as const).find((t) => lead.tags.includes(t)) ??
    "Morno";
  return {
    nome: lead.nome,
    telefone: formatLeadPhone(lead.telefone),
    email: isPlaceholderEmail(lead.email) ? "" : lead.email,
    origem: lead.origem,
    interesse: lead.interesse,
    cidade: lead.cidade,
    bairro: lead.bairro,
    prioridade: lead.prioridade,
    temperatura: temp,
    renda: lead.renda != null ? formatMoneyInput(lead.renda) : "",
    tipoRenda: lead.tipoRenda ?? "",
    estadoCivil: lead.estadoCivil ?? "",
    cpf: lead.cpf ?? "",
    rg: lead.rg ?? "",
    endereco: lead.endereco ?? "",
    cep: lead.cep ?? "",
    orcamentoMax:
      lead.orcamentoMax != null ? formatMoneyInput(lead.orcamentoMax) : "",
    quartosMin: lead.quartosMin != null ? String(lead.quartosMin) : "",
    vagasMin: lead.vagasMin != null ? String(lead.vagasMin) : "",
    pendingEmpreendimentoIds: [],
    equipeId: lead.equipeId ?? "",
    corretorId: lead.corretorId ?? (lead.equipeId ? "__pool__" : ""),
    createdAt: lead.createdAt?.slice(0, 10) || todayInput(),
    prospeccao: leadProspeccaoToForm(lead.prospeccao),
  };
}

const TIPO_RENDA_OPTIONS = [
  "CLT",
  "Autônomo",
  "Empresário",
  "Funcionário público",
  "Aposentado",
  "Renda mista",
  "Outros",
] as const;

const LEADS_PRIMARY_BTN =
  "!h-9 !rounded-lg border-0 bg-[#079ED4] px-3.5 text-[13px] font-medium text-white shadow-none before:hidden hover:bg-[#0689b8] hover:brightness-100";

const LEADS_SECONDARY_BTN =
  "!h-9 !rounded-lg border border-[#E2E8EC] bg-white px-3 text-[13px] font-medium text-[#16324A] shadow-none hover:border-[#B7D7E6] hover:bg-[#F3FAFD] hover:text-[#16324A] dark:border-white/15 dark:bg-[#1c2430] dark:text-[#f8fafc] dark:hover:border-[#079ED4]/50 dark:hover:bg-[#243044] dark:hover:text-[#f8fafc]";

function LeadKpi({
  label,
  value,
  icon: Icon,
  tone = "teal",
  active = false,
  onClick,
  guia,
}: {
  label: string;
  value: number;
  icon: LucideIcon;
  tone?: FinanceKpiTone;
  active?: boolean;
  onClick: () => void;
  guia?: string;
}) {
  const paint = dashCardTone(tone);
  return (
    <button
      type="button"
      data-guia={guia}
      onClick={onClick}
      className={cn(
        "flex h-full min-w-0 cursor-pointer flex-col rounded-xl border px-3.5 py-3 text-left",
        paint.card,
        active && "ring-2 ring-[#079ED4]/45",
      )}
    >
      <span className="flex items-center gap-2">
        <span className={cn("grid size-9 shrink-0 place-items-center rounded-full", paint.disc)}>
          <Icon className="size-4" />
        </span>
        <span className={cn("min-w-0 text-[13px] leading-tight", paint.label)}>{label}</span>
      </span>
      <span className={cn("mt-2 text-[22px] font-semibold leading-none tracking-tight tabular-nums", paint.ink)}>
        {value.toLocaleString("pt-BR")}
      </span>
    </button>
  );
}

const LOTE_IMPORTACAO = 500;
const LOTE_IMPORTACAO_BYTES = 70_000;

function emailDeImportacao(email?: string) {
  const valor = email?.trim() ?? "";
  if (!valor) return undefined;
  if (valor.length > 255) return undefined;
  if (
    !/^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+$/.test(
      valor,
    )
  ) {
    return undefined;
  }
  return valor;
}

function fatiarImportacao<T>(itens: T[]): T[][] {
  const encoder = new TextEncoder();
  const lotes: T[][] = [];
  let lote: T[] = [];
  let bytes = 2;
  for (const item of itens) {
    const tamanho = encoder.encode(JSON.stringify(item)).length + 1;
    if (
      lote.length > 0 &&
      (lote.length >= LOTE_IMPORTACAO || bytes + tamanho > LOTE_IMPORTACAO_BYTES)
    ) {
      lotes.push(lote);
      lote = [];
      bytes = 2;
    }
    lote.push(item);
    bytes += tamanho;
  }
  if (lote.length > 0) lotes.push(lote);
  return lotes;
}

function LeadsPage() {
  const navigate = useNavigate();
  const user = getSession();
  const canSeeTeam = user ? canViewTeamData(user.role) : false;
  const canViewOthers = user
    ? canUserAction(user.role, user.permissions, "leads.viewOthers")
    : false;
  const canExportLeads = user
    ? canUserAction(user.role, user.permissions, "leads.export")
    : false;
  const canDeleteLeads = user
    ? canUserAction(user.role, user.permissions, "leads.delete")
    : false;
  const canCreateLeads =
    user?.role === "super_admin" || sessionHasModuleVerb(user, "leads", "create");
  const isCorretor = !canSeeTeam && !canViewOthers;
  const canWriteTriagem = roleCanWriteTriagem(user?.role);
  const { isModuleEnabled, modules } = useTenantTheme();
  const friosAtivos = modules.leadsFrios === true;
  const canAgenda = isModuleEnabled("agenda");
  const canDistribuir = user?.role === "admin" || user?.role === "gerente";
  const canReassign = canReassignLead(user?.role);
  const isAdmin = user?.role === "admin";
  const isGerente = user?.role === "gerente";
  const gerenteVerLeadsGerais = isGerente && getGerenteVerLeadsGerais();
  const isPlatformAdmin = user?.role === "super_admin";
  const canContratos = Boolean(
    user &&
      canAccessRoute(
        user.role,
        "/contratos",
        user.tenant?.modules ?? null,
        user.tenant?.plano,
        user.permissions,
      ),
  );
  const contratoModelos = useMemo(
    () => contratoTemplatesForRole(user?.role),
    [user?.role],
  );
  const [contratoLead, setContratoLead] = useState<Lead | null>(null);
  const [arquivosLead, setArquivosLead] = useState<Lead | null>(null);
  const showTeamColumns = !isCorretor && !isPlatformAdmin;
  const leadTableColSpan = isPlatformAdmin ? 10 : showTeamColumns ? 8 : 7;
  /** Só admin/analista filtram entre várias equipes. Gerente não filtra por outras. */
  const canFilterEquipe = user?.role === "admin" || user?.role === "analista";

  const {
    leads: allLeads,
    addLead,
    updateLead,
    markLeadLost,
    markLeadsLost,
    deleteLead: purgeLeadById,
    deleteLeads: purgeLeadsByIds,
    applyLead,
    loading,
    assignees,
    refresh,
  } = useLiveLeads();
  const showLeadSkeleton = useDeferredLoading(loading && allLeads.length === 0);
  const {
    funnelStages,
    origens: origemOptions,
    colorByLabel,
    refresh: refreshCatalog,
  } = useCatalog();
  const origensFiltro = useMemo(() => {
    const vistas = allLeads
      .map((lead) => lead.origem?.trim())
      .filter((origem): origem is string => Boolean(origem));
    return [...new Set([...origemOptions, ...vistas])].sort((a, b) =>
      a.localeCompare(b, "pt-BR"),
    );
  }, [allLeads, origemOptions]);
  // Backend atribui a etapa inicial (Novo lead) quando stage é omitido.
  const defaultStageName =
    funnelStages.find((s) => s.id === "novo")?.name ??
    funnelStages[0]?.name ??
    "Novo lead";

  const importInputRef = useRef<HTMLInputElement>(null);
  const [importHelpOpen, setImportHelpOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [importRows, setImportRows] = useState<ParsedImportLead[]>([]);
  const [importParsing, setImportParsing] = useState(false);
  const [importSaving, setImportSaving] = useState(false);
  const [importProgresso, setImportProgresso] = useState<{
    enviados: number;
    total: number;
  } | null>(null);
  const [importFileName, setImportFileName] = useState("");
  const [importEditingInvalids, setImportEditingInvalids] = useState(false);
  const [importExisting, setImportExisting] = useState<ImportExistingIndex>({
    phones: {},
    emails: {},
  });
  const [distribuirOpen, setDistribuirOpen] = useState(false);
  const [desvincularOpen, setDesvincularOpen] = useState(false);
  const [desvinculando, setDesvinculando] = useState(false);

  const leads = useMemo(() => {
    const scoped =
      isCorretor && user
        ? allLeads.filter(
            (l) => l.corretorId === user.id || l.corretor === user.name,
          )
        : allLeads;
    return scoped.filter((l) => l.tipo === "lead");
  }, [allLeads, isCorretor, user]);

  /** Responsáveis ativos para atribuição (corretores + própria carteira). */
  const corretorAssignees = useMemo(
    () =>
      assignees.filter(
        (a) =>
          !a.role ||
          isCorretorLike(a.role) ||
          ((isAdmin || isGerente) &&
            (a.role === "admin" || a.role === "gerente") &&
            a.id === user?.id),
      ),
    [assignees, isAdmin, isGerente, user?.id],
  );

  const [open, setOpen] = useState(false);
  const [formMode, setFormMode] = useState<FormMode>("create");
  const [platformLeadTab, setPlatformLeadTab] =
    useState<PlatformLeadTab>("empresa");
  const [tenantLeadSection, setTenantLeadSection] =
    useState<TenantLeadSection>("contato");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(() => emptyForm());
  const [deleteLead, setDeleteLead] = useState<Lead | null>(null);
  const [deleteMotivo, setDeleteMotivo] = useState("");
  const [deleteMotivoOutro, setDeleteMotivoOutro] = useState("");
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);
  const [bulkDeleting, setBulkDeleting] = useState(false);
  const [bulkMotivo, setBulkMotivo] = useState("");
  const [bulkMotivoOutro, setBulkMotivoOutro] = useState("");
  const [purgeLead, setPurgeLead] = useState<Lead | null>(null);
  const [bulkPurgeOpen, setBulkPurgeOpen] = useState(false);
  const [bulkPurging, setBulkPurging] = useState(false);
  const [enviandoFrios, setEnviandoFrios] = useState(false);
  const [frioConferencia, setFrioConferencia] = useState<{
    prontos: EnvioFrioLinha[];
    jaNoBolsao: EnvioFrioLinha[];
  } | null>(null);
  const [selectScopeOpen, setSelectScopeOpen] = useState(false);
  const [detailLead, setDetailLead] = useState<Lead | null>(null);
  const [tornarClienteLead, setTornarClienteLead] = useState<Lead | null>(null);
  const [reassignLead, setReassignLead] = useState<Lead | null>(null);
  const [atividadePrompt, setAtividadePrompt] =
    useState<LeadAtividadePrompt | null>(null);

  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<TableSort>(DEFAULT_TABLE_SORT);
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [stageFilter, setStageFilter] = useState<string>("all");
  /** UUID do corretor ou "all". */
  const [corretorFilter, setCorretorFilter] = useState<string>("all");
  /** UUID da equipe ou "all". */
  const [equipeFilter, setEquipeFilter] = useState<string>("all");
  const [equipes, setEquipes] = useState<Equipe[]>([]);
  const [prioridadeFilter, setPrioridadeFilter] = useState<string>("all");
  const [tipoRendaFilter, setTipoRendaFilter] = useState<string>("all");
  const [origemFilter, setOrigemFilter] = useState<string>("all");
  const [periodoModo, setPeriodoModo] = useState<PeriodoModo | "">("");
  const [periodoDia, setPeriodoDia] = useState("");
  const [periodoMes, setPeriodoMes] = useState("");
  const [periodoInicio, setPeriodoInicio] = useState("");
  const [periodoFim, setPeriodoFim] = useState("");
  const [lostLeads, setLostLeads] = useState<LostLead[]>([]);
  const [indicadores, setIndicadores] = useState({
    recebidos: 0,
    distribuidos: 0,
    perdas: 0,
  });
  const periodoRecebimento = useMemo(
    () =>
      intervaloRecebimento(
        periodoModo,
        periodoDia,
        periodoMes,
        periodoInicio,
        periodoFim,
      ),
    [periodoModo, periodoDia, periodoMes, periodoInicio, periodoFim],
  );

  useEffect(() => {
    if (!showTeamColumns || !periodoRecebimento) return;
    let cancelled = false;
    void fetchIndicadoresPeriodo(
      limiteIso(periodoRecebimento.start, false),
      limiteIso(periodoRecebimento.end, true),
    )
      .then((data) => {
        if (!cancelled) setIndicadores(data);
      })
      .catch(() => {
        if (!cancelled) {
          setIndicadores({ recebidos: 0, distribuidos: 0, perdas: 0 });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [showTeamColumns, periodoRecebimento]);

  useEffect(() => {
    if (!periodoRecebimento) return;
    let cancelled = false;
    void loadLostLeads()
      .then((list) => {
        if (!cancelled) setLostLeads(list);
      })
      .catch(() => {
        if (!cancelled) setLostLeads([]);
      });
    return () => {
      cancelled = true;
    };
  }, [periodoRecebimento]);
  const routeSearch = Route.useSearch();
  /** Separação pool (chegaram) × já atribuídos a equipe/corretor. */
  const [distribuicaoFilter, setDistribuicaoFilter] =
    useState<DistribuicaoFilter>(routeSearch.distribuicao ?? "all");
  const [paradosFilter, setParadosFilter] = useState(() =>
    Boolean(routeSearch.parados),
  );
  const [atrasadosFilter, setAtrasadosFilter] = useState(() =>
    Boolean(routeSearch.atrasados),
  );
  useEffect(() => {
    if (routeSearch.distribuicao) {
      setDistribuicaoFilter(routeSearch.distribuicao);
    }
  }, [routeSearch.distribuicao]);

  useEffect(() => {
    if (!isPlatformAdmin) return;
    setDistribuicaoFilter("all");
    if (routeSearch.distribuicao) {
      void navigate({ to: "/leads", search: {}, replace: true });
    }
  }, [isPlatformAdmin, routeSearch.distribuicao, navigate]);

  useEffect(() => {
    setParadosFilter(Boolean(routeSearch.parados));
  }, [routeSearch.parados]);

  useEffect(() => {
    setAtrasadosFilter(Boolean(routeSearch.atrasados));
  }, [routeSearch.atrasados]);

  /** Filtro de corretor: gerente só vê a própria equipe (não outras). */
  const corretorFilterOptions = useMemo(() => {
    if (!isGerente || !user) return corretorAssignees;
    const minhaEquipe = equipes.find((e) => e.gerenteId === user.id);
    const idsEquipe = new Set(minhaEquipe?.membros.map((m) => m.id) ?? []);
    return corretorAssignees.filter(
      (a) => a.id === user.id || idsEquipe.has(a.id),
    );
  }, [corretorAssignees, isGerente, user, equipes]);

  useEffect(() => {
    if (!canDistribuir && !canFilterEquipe) return;
    let cancelled = false;
    void fetchEquipes()
      .then((list) => {
        if (!cancelled) setEquipes(list);
      })
      .catch(() => {
        if (!cancelled) setEquipes([]);
      });
    return () => {
      cancelled = true;
    };
  }, [canDistribuir, canFilterEquipe]);

  /** Equipes ativas para o select de gerente (admin) / corretores (gerente). */
  const equipesAtivas = useMemo(
    () => equipes.filter((e) => e.status === "ativo"),
    [equipes],
  );

  const formEquipe = useMemo(
    () => equipesAtivas.find((e) => e.id === form.equipeId) ?? null,
    [equipesAtivas, form.equipeId],
  );

  /** Corretores disponíveis no form conforme equipe selecionada (admin/gerente). */
  const formCorretorOptions = useMemo(() => {
    const selfOption =
      user && (isAdmin || isGerente)
        ? [
            {
              id: user.id,
              name: `${user.name} (eu)`,
              role: user.role,
              status: "ativo" as const,
            },
          ]
        : [];
    if (!isAdmin && !isGerente) return [];

    if (formEquipe) {
      const membros = formEquipe.membros.filter(
        (m) => isCorretorLike(m.role) && m.status === "ativo",
      );
      return [...selfOption, ...membros];
    }

    // Sem equipe: todos os corretores do tenant (assignees).
    const todos = corretorAssignees
      .filter((a) => isCorretorLike(a.role) || !a.role)
      .map((a) => ({
        id: a.id,
        name: a.name,
        role: "corretor" as const,
        status: "ativo" as const,
      }));
    return [...selfOption, ...todos.filter((c) => c.id !== user?.id)];
  }, [isAdmin, isGerente, formEquipe, corretorAssignees, user]);

  useEffect(() => {
    const t = window.setTimeout(() => setDebouncedSearch(search.trim()), 300);
    return () => window.clearTimeout(t);
  }, [search]);

  const filtersActive =
    debouncedSearch !== "" ||
    stageFilter !== "all" ||
    corretorFilter !== "all" ||
    (canFilterEquipe && equipeFilter !== "all") ||
    prioridadeFilter !== "all" ||
    tipoRendaFilter !== "all" ||
    origemFilter !== "all" ||
    Boolean(periodoRecebimento) ||
    (isCorretor
      ? distribuicaoFilter === "chegaram" || distribuicaoFilter === "baseFria"
      : distribuicaoFilter !== "all") ||
    paradosFilter ||
    atrasadosFilter;

  const isLeadRetrabalho = (l: Lead) =>
    l.origemAtrasoLiberacao === "retrabalho";
  const temTagRetrabalho = (l: Lead) =>
    isLeadRetrabalho(l) || l.triagemOrigemHerdada === "retrabalho";
  const isLeadChegou = (l: Lead) =>
    !isLeadRetrabalho(l) &&
    !l.corretorId &&
    (isGerente ? true : !l.equipeId);
  const isLeadDistribuido = (l: Lead) =>
    isGerente ? Boolean(l.corretorId) : Boolean(l.corretorId || l.equipeId);
  const isLeadBaseFria = (l: Lead) => l.baseFria === true;
  const isLeadReatribuido = (l: Lead) =>
    resolveLeadOrigemLiberacao(l)?.kind === "reatribuido" ||
    Boolean(l.roletaRedistribuido);

  // Filtra no cliente sobre a lista já carregada no store — evita round-trip
  // ao Postgres remoto a cada mudança de filtro.
  const filteredLeads = useMemo(() => {
    const scoped = canSeeRetrabalhoLead(user?.role)
      ? leads.filter((l) => {
          if (!isLeadRetrabalho(l)) return true;
          if (user?.role === "admin" || user?.role === "super_admin") return true;
          if (!l.equipeId) return true;
          return equipes.some(
            (equipe) => equipe.id === l.equipeId && equipe.gerenteId === user?.id,
          );
        })
      : leads.filter((l) => !isLeadRetrabalho(l));
    const ativosIds = new Set(scoped.map((l) => l.id));
    const noPeriodo = (iso: string | null | undefined) => {
      if (!periodoRecebimento) return true;
      const dia = diaRecebimento(iso);
      return dia >= periodoRecebimento.start && dia <= periodoRecebimento.end;
    };
    const pool: Lead[] = periodoRecebimento
      ? [
          ...scoped,
          ...lostLeads.filter(
            (l) => !ativosIds.has(l.id) && noPeriodo(l.createdAt),
          ),
        ]
      : scoped;
    if (!filtersActive) return pool;
    const q = debouncedSearch.toLowerCase();
    const qDigits = phoneDigits(debouncedSearch);
    const equipeMembros =
      equipeFilter === "all" || equipeFilter === "none"
        ? null
        : new Set(
            equipes
              .find((e) => e.id === equipeFilter)
              ?.membros.map((m) => m.id) ?? [],
          );
    const anyEquipeMembroIds =
      equipeFilter === "none"
        ? new Set(equipes.flatMap((e) => e.membros.map((m) => m.id)))
        : null;
    return pool.filter((l) => {
      if (q) {
        const hay = `${l.nome} ${l.email} ${l.telefone}`.toLowerCase();
        const phoneOk =
          qDigits.length >= 3 && phoneDigits(l.telefone).includes(qDigits);
        if (!hay.includes(q) && !phoneOk) return false;
      }
      if (stageFilter !== "all" && l.stage !== stageFilter) return false;
      if (!isCorretor && corretorFilter !== "all") {
        if (corretorFilter === "__none__") {
          // Pool admin: sem equipe e sem corretor (igual "Chegaram").
          if (l.corretorId || l.equipeId) return false;
        } else if (corretorFilter === "__equipe_pool__") {
          // Já na equipe, ainda sem corretor individual.
          if (l.corretorId || !l.equipeId) return false;
        } else if (l.corretorId !== corretorFilter) {
          return false;
        }
      }
      if (canFilterEquipe && !isCorretor && equipeFilter === "none") {
        if (l.equipeId) return false;
        if (l.corretorId && anyEquipeMembroIds?.has(l.corretorId)) return false;
      } else if (canFilterEquipe && !isCorretor && equipeFilter !== "all") {
        const inPool = l.equipeId === equipeFilter;
        const inMembros =
          Boolean(l.corretorId) && Boolean(equipeMembros?.has(l.corretorId!));
        if (!inPool && !inMembros) return false;
      }
      if (prioridadeFilter !== "all" && l.prioridade !== prioridadeFilter)
        return false;
      if (tipoRendaFilter !== "all" && (l.tipoRenda || "") !== tipoRendaFilter)
        return false;
      if (origemFilter !== "all" && l.origem !== origemFilter) return false;
      if (periodoRecebimento && !noPeriodo(l.createdAt)) return false;
      if (distribuicaoFilter === "chegaram" && !isLeadChegou(l))
        return false;
      if (
        !isCorretor &&
        distribuicaoFilter === "retrabalho" &&
        !isLeadRetrabalho(l)
      )
        return false;
      if (
        !isCorretor &&
        distribuicaoFilter === "distribuidos" &&
        !isLeadDistribuido(l)
      )
        return false;
      if (
        !isCorretor &&
        distribuicaoFilter === "reatribuidos" &&
        !isLeadReatribuido(l)
      )
        return false;
      if (
        isGerente &&
        distribuicaoFilter === "meus" &&
        !isLeadCarteiraPropria(l, user?.id)
      )
        return false;
      if (friosAtivos) {
        if (distribuicaoFilter === "baseFria") {
          if (!isLeadBaseFria(l)) return false;
        } else if (isLeadBaseFria(l)) {
          return false;
        }
      }
      if (paradosFilter && !isLeadParado(l)) return false;
      if (atrasadosFilter && !isLeadAtrasado(l)) return false;
      return true;
    });
  }, [
    leads,
    lostLeads,
    periodoRecebimento,
    filtersActive,
    debouncedSearch,
    stageFilter,
    corretorFilter,
    equipeFilter,
    equipes,
    prioridadeFilter,
    tipoRendaFilter,
    origemFilter,
    distribuicaoFilter,
    paradosFilter,
    atrasadosFilter,
    isCorretor,
    isGerente,
    friosAtivos,
    canFilterEquipe,
    user?.id,
    user?.role,
  ]);

  const sortedLeads = useMemo(
    () =>
      sortByTableOrder(
        filteredLeads,
        sort,
        (l) => l.nome,
        (l) => (l.origemBaseFria ? l.updatedAtIso ?? l.createdAt : l.createdAt),
      ),
    [filteredLeads, sort],
  );

  const leadsPager = useTablePager(
    sortedLeads,
    [
      debouncedSearch,
      stageFilter,
      corretorFilter,
      equipeFilter,
      prioridadeFilter,
      tipoRendaFilter,
      origemFilter,
      periodoRecebimento,
      distribuicaoFilter,
      paradosFilter,
      atrasadosFilter,
      sort,
    ].join("|"),
  );

  const leadDoCorretorFiltro = (l: Lead) => {
    if (isCorretor || corretorFilter === "all") return true;
    if (corretorFilter === "__none__") return !l.corretorId && !l.equipeId;
    if (corretorFilter === "__equipe_pool__") return !l.corretorId && Boolean(l.equipeId);
    return l.corretorId === corretorFilter;
  };

  const leadsDoFiltroCorretor = useMemo(
    () => leads.filter(leadDoCorretorFiltro),
    [leads, isCorretor, corretorFilter],
  );

  const distribuicaoCounts = useMemo(() => {
    let chegaram = 0;
    let retrabalho = 0;
    let distribuidos = 0;
    let reatribuidos = 0;
    let meus = 0;
    let baseFria = 0;
    let foraDaBase = 0;
    for (const l of leadsDoFiltroCorretor) {
      if (friosAtivos && isLeadBaseFria(l)) {
        baseFria += 1;
        continue;
      }
      foraDaBase += 1;
      if (isLeadRetrabalho(l)) retrabalho += 1;
      else if (isLeadChegou(l)) chegaram += 1;
      else if (isLeadDistribuido(l)) distribuidos += 1;
      if (isLeadReatribuido(l)) reatribuidos += 1;
      if (isLeadCarteiraPropria(l, user?.id)) meus += 1;
    }
    return {
      chegaram,
      retrabalho,
      distribuidos,
      reatribuidos,
      meus,
      baseFria,
      todos: foraDaBase,
    };
  }, [leadsDoFiltroCorretor, user?.id, isGerente, friosAtivos]);

  const corretorEspecifico =
    !isCorretor &&
    corretorFilter !== "all" &&
    corretorFilter !== "__none__" &&
    corretorFilter !== "__equipe_pool__";

  const kpiCounts = useMemo(() => {
    let alta = 0;
    let novos = 0;
    let aprovados = 0;
    let atrasados = 0;
    for (const l of leadsDoFiltroCorretor) {
      if (friosAtivos && isLeadBaseFria(l)) continue;
      if (l.prioridade === "Alta") alta += 1;
      if (isLeadAtrasado(l)) atrasados += 1;
      const stage = funnelStages.find((s) => s.id === l.stage);
      if (stage?.papel === "inicial" || l.stage === "novo") novos += 1;
      if (stage?.papel === "aprovado") aprovados += 1;
    }
    const perdas = lostLeads.filter(leadDoCorretorFiltro).length;
    return {
      total: distribuicaoCounts.todos,
      baseFria: distribuicaoCounts.baseFria,
      alta,
      novos,
      aprovados,
      perdas,
      chegaram: distribuicaoCounts.chegaram,
      retrabalho: distribuicaoCounts.retrabalho,
      distribuidos: distribuicaoCounts.distribuidos,
      reatribuidos: distribuicaoCounts.reatribuidos,
      meus: distribuicaoCounts.meus,
      atrasados,
    };
  }, [leadsDoFiltroCorretor, funnelStages, distribuicaoCounts, lostLeads, corretorFilter, isCorretor, friosAtivos]);

  /** Contagem de leads ativos por corretor (respeita demais filtros, ignora filtro de corretor). */
  const leadsAtivosPorCorretor = useMemo(() => {
    if (isCorretor) return [];

    const q = debouncedSearch.toLowerCase();
    const qDigits = phoneDigits(debouncedSearch);
    const equipeMembros =
      equipeFilter === "all" || equipeFilter === "none"
        ? null
        : new Set(
            equipes
              .find((e) => e.id === equipeFilter)
              ?.membros.map((m) => m.id) ?? [],
          );
    const anyEquipeMembroIds =
      equipeFilter === "none"
        ? new Set(equipes.flatMap((e) => e.membros.map((m) => m.id)))
        : null;

    const scoped = leads.filter((l) => {
      if (q) {
        const hay = `${l.nome} ${l.email} ${l.telefone}`.toLowerCase();
        const phoneOk =
          qDigits.length >= 3 && phoneDigits(l.telefone).includes(qDigits);
        if (!hay.includes(q) && !phoneOk) return false;
      }
      if (stageFilter !== "all" && l.stage !== stageFilter) return false;
      if (canFilterEquipe && equipeFilter === "none") {
        if (l.equipeId) return false;
        if (l.corretorId && anyEquipeMembroIds?.has(l.corretorId)) return false;
      } else if (canFilterEquipe && equipeFilter !== "all") {
        const inPool = l.equipeId === equipeFilter;
        const inMembros =
          Boolean(l.corretorId) && Boolean(equipeMembros?.has(l.corretorId!));
        if (!inPool && !inMembros) return false;
      }
      if (prioridadeFilter !== "all" && l.prioridade !== prioridadeFilter)
        return false;
      if (tipoRendaFilter !== "all" && (l.tipoRenda || "") !== tipoRendaFilter)
        return false;
      if (origemFilter !== "all" && l.origem !== origemFilter) return false;
      return true;
    });

    const byId = new Map<string, { id: string; name: string; count: number }>();
    // Gerente: só chips da própria equipe (mesma lista do select de filtro).
    for (const a of corretorFilterOptions) {
      byId.set(a.id, { id: a.id, name: a.name, count: 0 });
    }

    let naoDistribuidos = 0;
    let equipeSemCorretor = 0;
    for (const l of scoped) {
      if (!l.corretorId) {
        if (!l.equipeId) naoDistribuidos += 1;
        else equipeSemCorretor += 1;
        continue;
      }
      const existing = byId.get(l.corretorId);
      if (existing) {
        existing.count += 1;
      } else if (!isGerente) {
        // Admin/analista: inclui corretores que aparecem nos leads.
        byId.set(l.corretorId, {
          id: l.corretorId,
          name: l.corretor || "Corretor",
          count: 1,
        });
      }
    }

    const rows = [...byId.values()].sort(
      (a, b) => b.count - a.count || a.name.localeCompare(b.name, "pt-BR"),
    );
    if (naoDistribuidos > 0) {
      rows.push({
        id: "__none__",
        name: "Sem corretor atribuído",
        count: naoDistribuidos,
      });
    }
    if (equipeSemCorretor > 0) {
      rows.push({
        id: "__equipe_pool__",
        name: "Na equipe sem corretor",
        count: equipeSemCorretor,
      });
    }
    return rows;
  }, [
    isCorretor,
    isGerente,
    leads,
    debouncedSearch,
    stageFilter,
    equipeFilter,
    equipes,
    prioridadeFilter,
    tipoRendaFilter,
    origemFilter,
    canFilterEquipe,
    corretorFilterOptions,
  ]);

  function clearFilters() {
    setSearch("");
    setDebouncedSearch("");
    setStageFilter("all");
    setCorretorFilter("all");
    setEquipeFilter("all");
    setPrioridadeFilter("all");
    setTipoRendaFilter("all");
    setOrigemFilter("all");
    setDistribuicaoFilter("all");
    setParadosFilter(false);
    setAtrasadosFilter(false);
    void navigate({ to: "/leads", search: {}, replace: true });
  }

  function equipeLabel(lead: Lead): string {
    if (lead.equipe) return lead.equipe;
    if (lead.corretorId) {
      const eq = equipes.find((e) =>
        e.membros.some((m) => m.id === lead.corretorId),
      );
      if (eq) return eq.name;
    }
    return "—";
  }

  function openCreate() {
    setFormMode("create");
    setEditingId(null);
    setPlatformLeadTab("empresa");
    setTenantLeadSection("contato");
    void refreshCatalog({ silent: true });
    // Sem vínculo: lead fica no pool do admin para distribuição.
    setForm({
      ...emptyForm(),
      equipeId: "",
      corretorId: "",
    });
    setOpen(true);
  }

  function openEdit(lead: Lead) {
    setFormMode("edit");
    setEditingId(lead.id);
    setPlatformLeadTab("empresa");
    setTenantLeadSection("contato");
    const next = leadToForm(lead);
    if (!next.equipeId && lead.corretorId) {
      const eq = equipesAtivas.find((e) =>
        e.membros.some((m) => m.id === lead.corretorId),
      );
      if (eq) next.equipeId = eq.id;
    }
    setForm(next);
    setOpen(true);
  }

  function setField<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  function setProspeccao(
    key: keyof FormState["prospeccao"],
    value: string,
  ) {
    setForm((prev) => ({
      ...prev,
      prospeccao: { ...prev.prospeccao, [key]: value },
    }));
  }

  async function copyLeadPhone(telefone: string) {
    const value = formatPhone(telefone).trim() || telefone.trim();
    if (!phoneDigits(value)) {
      toast.error("Este lead não tem telefone.");
      return;
    }
    try {
      await navigator.clipboard.writeText(value);
      toast.success("Telefone copiado.");
    } catch {
      toast.error("Não foi possível copiar.");
    }
  }

  function openLeadWhatsApp(telefone: string) {
    const e164 = whatsAppDigits(telefone);
    if (!e164) {
      toast.error("Este lead não tem telefone.");
      return;
    }
    window.open(`https://wa.me/${e164}`, "_blank", "noopener,noreferrer");
  }

  function openLeadMaps(lead: Lead) {
    const url = googleMapsSearchUrl(
      lead.prospeccao?.endereco,
      lead.bairro,
      lead.cidade,
    );
    if (!url) {
      toast.error("Este lead não tem endereço no cadastro.");
      return;
    }
    window.open(url, "_blank", "noopener,noreferrer");
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const nome = form.nome.trim();
    const telefone = form.telefone.trim();
    const email = form.email.trim();

    if (!nome || !telefone) {
      setTenantLeadSection("contato");
      toast.error("Preencha nome e telefone.");
      return;
    }
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      toast.error("Informe um e-mail válido ou deixe em branco.");
      return;
    }
    if (!isAcceptedLeadPhone(telefone)) {
      toast.error(
        "Informe um telefone com DDD, ex.: (81) 99999-9999, ou internacional com +, ex.: +351912345678.",
      );
      return;
    }
    if (form.origem && !origemOptions.includes(form.origem)) {
      toast.error("Selecione uma origem válida.");
      return;
    }

    const rendaParsed = parseOptionalMoneyInput(String(form.renda));
    const rendaNum =
      rendaParsed != null ? Math.round(rendaParsed) : null;
    const orcamentoParsed = parseOptionalMoneyInput(String(form.orcamentoMax));
    const orcamentoMax =
      orcamentoParsed != null ? Math.round(orcamentoParsed) : null;
    const quartosMin = form.quartosMin.trim()
      ? Number.parseInt(form.quartosMin, 10)
      : null;
    const vagasMin = form.vagasMin.trim()
      ? Number.parseInt(form.vagasMin, 10)
      : null;
    const otherTags =
      formMode === "edit" && editingId
        ? (leads
            .find((l) => l.id === editingId)
            ?.tags.filter((t) => !["Quente", "Morno", "Frio"].includes(t)) ??
          [])
        : [];
    const tags = [form.temperatura, ...otherTags];
    const emailFinal =
      email || `contato.${phoneDigits(telefone)}@sem-email.local`;
    const origemFinal =
      form.origem.trim() || (formMode === "edit" ? "Não informado" : "");

    let equipeId: string | null | undefined;
    let corretorId: string | null | undefined;
    if (isCorretor) {
      equipeId = undefined;
      corretorId = undefined;
    } else if (isAdmin || isGerente) {
      const wantsPool = form.corretorId === "__pool__";
      const hasCorretor =
        Boolean(form.corretorId) &&
        form.corretorId !== "__pool__" &&
        form.corretorId !== "__none__";

      if (!form.equipeId && !hasCorretor && !wantsPool) {
        if (isGerente && !gerenteVerLeadsGerais) {
          const poolEquipe =
            equipesAtivas.find((e) => e.gerenteId === user?.id)?.id ?? "";
          if (!poolEquipe) {
            toast.error(
              "Selecione a sua equipe. Sem a opção do admin, o gerente não acessa o pool geral.",
            );
            return;
          }
          equipeId = poolEquipe;
          corretorId = null;
        } else {
          equipeId = null;
          corretorId = null;
        }
      } else if (wantsPool) {
        const poolEquipe =
          form.equipeId ||
          (isGerente
            ? (equipesAtivas.find((e) => e.gerenteId === user?.id)?.id ?? "")
            : "");
        if (!poolEquipe) {
          toast.error(
            "Para deixar no pool, selecione o gerente/equipe responsável.",
          );
          return;
        }
        equipeId = poolEquipe;
        corretorId = null;
      } else {
        equipeId = form.equipeId || null;
        corretorId = hasCorretor ? form.corretorId : null;
      }
    }

    const editingLead =
      formMode === "edit" && editingId
        ? leads.find((item) => item.id === editingId)
        : undefined;
    if (editingLead && !leadPodeRedistribuir(editingLead)) {
      const mudouDono =
        (corretorId !== undefined && corretorId !== editingLead.corretorId) ||
        (equipeId !== undefined &&
          equipeId !== (editingLead.equipeId ?? null));
      if (mudouDono) {
        toast.error("Lead com agendamento aberto ou a partir da etapa de análise não pode ser redistribuído.");
        return;
      }
      equipeId = undefined;
      corretorId = undefined;
    }

    try {
      if (formMode === "edit" && editingId) {
        await updateLead(editingId, {
          nome,
          telefone,
          email: emailFinal,
          origem: origemFinal,
          interesse: form.interesse,
          cidade: form.cidade.trim(),
          bairro: form.bairro.trim(),
          prioridade: form.prioridade,
          renda: rendaNum,
          tipoRenda: form.tipoRenda.trim() || null,
          estadoCivil: form.estadoCivil.trim() || null,
          cpf: form.cpf.trim() || null,
          rg: form.rg.trim() || null,
          endereco: form.endereco.trim() || null,
          cep: form.cep.trim() || null,
          orcamentoMax,
          quartosMin: Number.isFinite(quartosMin) ? quartosMin : null,
          vagasMin: Number.isFinite(vagasMin) ? vagasMin : null,
          tags,
          ...(isPlatformAdmin
            ? { prospeccao: formProspeccaoToPayload(form.prospeccao) }
            : {}),
          ...(equipeId !== undefined ? { equipeId } : {}),
          ...(corretorId !== undefined ? { corretorId } : {}),
          ...(form.createdAt ? { createdAt: form.createdAt } : {}),
        });
        setOpen(false);
        toast.success(`Lead ${nome} atualizado.`);
        return;
      }

      await addLead({
        tipo: "lead",
        nome,
        telefone,
        email: emailFinal,
        origem: origemFinal,
        interesse: form.interesse,
        cidade: form.cidade.trim(),
        bairro: form.bairro.trim(),
        prioridade: form.prioridade,
        ...(rendaNum != null ? { renda: rendaNum } : {}),
        ...(form.tipoRenda.trim() ? { tipoRenda: form.tipoRenda.trim() } : {}),
        ...(form.estadoCivil.trim()
          ? { estadoCivil: form.estadoCivil.trim() }
          : {}),
        ...(form.cpf.trim() ? { cpf: form.cpf.trim() } : {}),
        ...(form.rg.trim() ? { rg: form.rg.trim() } : {}),
        ...(form.endereco.trim() ? { endereco: form.endereco.trim() } : {}),
        ...(form.cep.trim() ? { cep: form.cep.trim() } : {}),
        ...(orcamentoMax != null ? { orcamentoMax } : {}),
        ...(Number.isFinite(quartosMin) && quartosMin != null
          ? { quartosMin }
          : {}),
        ...(Number.isFinite(vagasMin) && vagasMin != null ? { vagasMin } : {}),
        ...(isPlatformAdmin
          ? { prospeccao: formProspeccaoToPayload(form.prospeccao) }
          : {}),
        tags,
        ...(equipeId !== undefined ? { equipeId } : {}),
        ...(corretorId !== undefined ? { corretorId } : {}),
        ...(form.createdAt ? { createdAt: form.createdAt } : {}),
        ...(form.pendingEmpreendimentoIds.length
          ? splitPendingInteresseKeys(form.pendingEmpreendimentoIds)
          : {}),
      });
      setOpen(false);
      toast.success(`Lead ${nome} criado com sucesso.`);
    } catch (err) {
      toast.error(userFacingError(err, "Não foi possível salvar o lead."));
    }
  }

  const allVisibleIds = useMemo(
    () => leadsPager.pageItems.map((l) => l.id),
    [leadsPager.pageItems],
  );
  const allSelected =
    allVisibleIds.length > 0 &&
    allVisibleIds.every((id) => selectedIds.has(id));
  const someSelected = allVisibleIds.some((id) => selectedIds.has(id));
  const selectedCount = selectedIds.size;

  function toggleSelectAll(checked: boolean) {
    if (!checked) {
      setSelectedIds(new Set());
      return;
    }
    if (filteredLeads.length > allVisibleIds.length) {
      setSelectScopeOpen(true);
      return;
    }
    setSelectedIds(new Set(allVisibleIds));
  }

  function selectOnlyPage() {
    setSelectedIds(new Set(allVisibleIds));
    setSelectScopeOpen(false);
  }

  function selectEveryFiltered() {
    setSelectedIds(new Set(filteredLeads.map((lead) => lead.id)));
    setSelectScopeOpen(false);
  }

  function toggleSelectOne(id: string, checked: boolean) {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (checked) next.add(id);
      else next.delete(id);
      return next;
    });
  }

  async function abrirEnvioFrios(ids: string[]) {
    if (!friosAtivos || ids.length === 0 || enviandoFrios) return;
    setEnviandoFrios(true);
    try {
      const conferencia = await conferirEnvioLeadsFrios(ids);
      setFrioConferencia({
        prontos: conferencia.prontos,
        jaNoBolsao: conferencia.jaNoBolsao,
      });
    } catch (err) {
      toast.error(
        err instanceof ApiError
          ? err.message
          : "Não foi possível conferir o bolsão.",
      );
    } finally {
      setEnviandoFrios(false);
    }
  }

  async function confirmarEnvioFrios() {
    const ids = frioConferencia?.prontos.map((lead) => lead.id) ?? [];
    if (ids.length === 0 || enviandoFrios) return;
    setEnviandoFrios(true);
    try {
      const result = await enviarLeadsFrios(ids);
      setSelectedIds((prev) => {
        const next = new Set(prev);
        for (const id of ids) next.delete(id);
        return next;
      });
      setFrioConferencia(null);
      await refresh({ silent: true });
      toast.success(
        result.updated === 1
          ? "1 lead enviado para o bolsão."
          : `${result.updated} leads enviados para o bolsão.`,
      );
    } catch (err) {
      toast.error(
        err instanceof ApiError
          ? err.message
          : "Não foi possível enviar para leads frios.",
      );
    } finally {
      setEnviandoFrios(false);
    }
  }

  async function confirmDesvincular() {
    const ids = [...selectedIds];
    if (ids.length === 0) return;
    setDesvinculando(true);
    try {
      const result = await desvincularCorretoresApi(ids);
      setSelectedIds(new Set());
      setDesvincularOpen(false);
      await refresh({ silent: true });
      if (result.updated === 0) {
        toast.error(
          "Nenhum lead foi desvinculado. Leads em venda ou sem corretor ficam de fora.",
        );
        return;
      }
      toast.success(
        result.skipped > 0
          ? `${result.updated} lead(s) desvinculado(s). ${result.skipped} ficaram de fora.`
          : `${result.updated} lead(s) desvinculado(s) do corretor.`,
      );
    } catch (err) {
      toast.error(
        err instanceof ApiError
          ? err.message
          : "Não foi possível desvincular os leads.",
      );
    } finally {
      setDesvinculando(false);
    }
  }

  async function confirmDelete() {
    if (!deleteLead) return;
    const motivo =
      deleteMotivo === "__outro__"
        ? deleteMotivoOutro.trim()
        : deleteMotivo.trim();
    if (!motivo) {
      toast.error("Selecione ou informe o motivo da exclusão.");
      return;
    }
    try {
      const id = deleteLead.id;
      const nome = deleteLead.nome;
      setDeleteLead(null);
      setDeleteMotivo("");
      setDeleteMotivoOutro("");
      setSelectedIds((prev) => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
      toast.success(`Lead ${nome} movido para Leads Perdidos.`);
      await markLeadLost(id, motivo);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Não foi possível excluir o lead.",
      );
    }
  }

  async function confirmBulkDelete() {
    const motivo =
      bulkMotivo === "__outro__" ? bulkMotivoOutro.trim() : bulkMotivo.trim();
    if (!motivo) {
      toast.error("Selecione ou informe o motivo da exclusão.");
      return;
    }
    const ids = [...selectedIds];
    if (ids.length === 0) return;
    setBulkDeleteOpen(false);
    setBulkMotivo("");
    setBulkMotivoOutro("");
    setBulkDeleting(true);
    try {
      const result = await markLeadsLost(ids, motivo);
      setSelectedIds(new Set());
      if (detailLead && ids.includes(detailLead.id)) setDetailLead(null);
      if (result.skipped === 0) {
        toast.success(
          result.updated === 1
            ? "1 lead movido para Leads Perdidos."
            : `${result.updated} leads movidos para Leads Perdidos.`,
        );
      } else {
        toast.error(
          `${result.updated} excluído(s), ${result.skipped} com erro.`,
        );
      }
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : "Não foi possível excluir os leads.",
      );
    } finally {
      setBulkDeleting(false);
    }
  }

  async function confirmPurge() {
    if (!purgeLead) return;
    const id = purgeLead.id;
    const nome = purgeLead.nome;
    setPurgeLead(null);
    if (detailLead?.id === id) setDetailLead(null);
    setSelectedIds((prev) => {
      const next = new Set(prev);
      next.delete(id);
      return next;
    });
    try {
      await purgeLeadById(id);
      toast.success(`Lead ${nome} excluído permanentemente.`);
    } catch (err) {
      toast.error(
        userFacingError(err, "Não foi possível excluir o lead permanentemente."),
      );
    }
  }

  async function confirmBulkPurge() {
    const ids = [...selectedIds];
    if (ids.length === 0) return;
    setBulkPurgeOpen(false);
    setBulkPurging(true);
    try {
      const result = await purgeLeadsByIds(ids);
      setSelectedIds(new Set());
      if (detailLead && ids.includes(detailLead.id)) setDetailLead(null);
      if (result.failed > 0) {
        toast.error(
          `${result.deleted} excluído(s) permanentemente, ${result.failed} com erro.`,
        );
        void refresh();
      } else {
        toast.success(
          result.deleted === 1
            ? "1 lead excluído permanentemente."
            : `${result.deleted} leads excluídos permanentemente.`,
        );
      }
    } catch (err) {
      toast.error(
        userFacingError(err, "Não foi possível excluir os leads permanentemente."),
      );
    } finally {
      setBulkPurging(false);
    }
  }

  function openAtividade(lead: Lead) {
    if (!canWriteTriagem || !canAgenda) return;
    const stageName =
      funnelStages.find((s) => s.id === lead.stage)?.name ?? lead.stage;
    setAtividadePrompt({
      leadId: lead.id,
      leadNome: lead.nome,
      stage: lead.stage,
      stageName,
    });
  }

  async function afterAtividadeCreated(leadId: string) {
    try {
      const next = mapApiLead(await fetchLeadById(leadId));
      applyLead(next);
      setDetailLead((cur) => (cur?.id === leadId ? next : cur));
    } catch {
      void refresh();
    }
  }

  async function handleImportFile(file: File) {
    setImportParsing(true);
    setImportFileName(file.name);
    try {
      const rows = await parseLeadsFromFile(file, {
        origem: origemOptions[0] ?? "Importação",
      });
      if (rows.length === 0) {
        toast.error("Nenhum lead encontrado no arquivo.");
        return;
      }
      let existing: ImportExistingIndex = { phones: {}, emails: {} };
      try {
        const telefones = rows.map((r) => r.telefone).filter((t) => t.trim());
        const emails = rows.map((r) => r.email).filter((e) => e.trim());
        const passos = Math.max(
          Math.ceil(telefones.length / 500),
          Math.ceil(emails.length / 500),
          1,
        );
        for (let i = 0; i < passos; i += 1) {
          const parte = await checkImportDuplicates({
            telefones: telefones.slice(i * 500, (i + 1) * 500),
            emails: emails.slice(i * 500, (i + 1) * 500),
            tipo: "lead",
          });
          existing = {
            phones: { ...existing.phones, ...parte.phones },
            emails: { ...existing.emails, ...parte.emails },
          };
        }
      } catch {
        toast.message(
          "Não foi possível conferir duplicados agora. Os válidos ainda podem ser importados; a base bloqueia telefone/e-mail já cadastrado.",
        );
      }
      setImportExisting(existing);
      setImportRows(applyImportConflictErrors(rows, existing, "lead"));
      setImportEditingInvalids(false);
      setImportOpen(true);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Não foi possível ler o arquivo.",
      );
    } finally {
      setImportParsing(false);
      if (importInputRef.current) importInputRef.current.value = "";
    }
  }

  function patchImportRow(
    index: number,
    patch: Partial<Pick<ParsedImportLead, "nome" | "telefone" | "email" | "cidade" | "origem">>,
  ) {
    setImportRows((prev) =>
      applyImportConflictErrors(
        prev.map((row, i) =>
          i === index ? { ...row, ...patch } : row,
        ),
        importExisting,
        "lead",
      ),
    );
  }

  async function confirmImport() {
    const valid = importRows.filter((r) => !r.error);
    if (valid.length === 0) {
      toast.error("Nenhum lead válido para importar.");
      return;
    }
    const payload = valid.map((r) => {
      const prospeccao = compactProspeccao(r.prospeccao);
      return {
        nome: r.nome,
        telefone: r.telefone,
        email: emailDeImportacao(r.email),
        origem: r.origem || origemOptions[0] || "Importação",
        interesse: r.interesse,
        cidade: r.cidade || undefined,
        bairro: r.bairro || undefined,
        prioridade: r.prioridade,
        renda: r.renda,
        tipoRenda: r.tipoRenda || undefined,
        estadoCivil: r.estadoCivil || undefined,
        ...(prospeccao ? { prospeccao } : {}),
      };
    });
    const lotes = fatiarImportacao(payload);
    setImportSaving(true);
    setImportProgresso({ enviados: 0, total: payload.length });
    let created = 0;
    let failed = 0;
    const errors: Array<{ nome: string; message: string }> = [];
    try {
      for (const lote of lotes) {
        let result;
        try {
          result = await importLeads(lote);
        } catch (err) {
          if (
            err instanceof ApiError &&
            /e-mail válido/i.test(err.message)
          ) {
            try {
              result = await importLeads(
                lote.map((item) => ({ ...item, email: undefined })),
              );
            } catch (retryErr) {
              failed += lote.length;
              errors.push({
                nome: "Lote",
                message:
                  retryErr instanceof ApiError
                    ? retryErr.message
                    : "Não foi possível importar este lote.",
              });
              setImportProgresso((atual) => ({
                enviados: (atual?.enviados ?? 0) + lote.length,
                total: payload.length,
              }));
              continue;
            }
          } else {
            failed += lote.length;
            errors.push({
              nome: "Lote",
              message:
                err instanceof ApiError
                  ? err.message
                  : "Não foi possível importar este lote.",
            });
            setImportProgresso((atual) => ({
              enviados: (atual?.enviados ?? 0) + lote.length,
              total: payload.length,
            }));
            continue;
          }
        }
        created += result.created;
        failed += result.failed;
        errors.push(...result.errors);
        setImportProgresso((atual) => ({
          enviados: (atual?.enviados ?? 0) + lote.length,
          total: payload.length,
        }));
      }
      setImportOpen(false);
      setImportRows([]);
      setImportEditingInvalids(false);
      await refresh({ silent: true });
      await refreshCatalog({ silent: true });
      if (failed > 0) {
        const sample = errors
          .slice(0, 3)
          .map((e) => `${e.nome}: ${e.message}`)
          .join(" · ");
        toast.error(
          `${created} importado(s), ${failed} com erro.${
            sample ? ` ${sample}` : ""
          }`,
        );
      } else {
        toast.success(`${created} lead(s) importado(s).`);
      }
    } catch (err) {
      if (created > 0) {
        await refresh({ silent: true });
      }
      toast.error(
        err instanceof ApiError
          ? `${err.message} ${created} lead(s) já tinham sido importados.`
          : "Não foi possível importar os leads.",
      );
    } finally {
      setImportSaving(false);
      setImportProgresso(null);
    }
  }

  return (
    <div>
      <PageHeader
        title={
          isCorretor ? "Meus leads" : isPlatformAdmin ? "Empresas" : "Leads"
        }
        description={
          loading
            ? "Carregando leads..."
            : filteredLeads.length === distribuicaoCounts.todos && !filtersActive
              ? isCorretor
                ? `${distribuicaoCounts.todos} leads atribuídos a você`
                : isGerente
                  ? `${distribuicaoCounts.todos} leads (equipe + pool do admin)`
                  : isPlatformAdmin
                    ? `${distribuicaoCounts.todos} empresas no funil`
                    : `${distribuicaoCounts.todos} leads de toda a equipe no funil`
              : `${filteredLeads.length} de ${distribuicaoCounts.todos + distribuicaoCounts.baseFria} leads`
        }
        actions={
          <div className="flex w-full flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <input
                ref={importInputRef}
                type="file"
                accept=".xlsx,.xls,.csv,.pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    setImportHelpOpen(false);
                    void handleImportFile(file);
                  }
                }}
              />
              <Button
                variant="outline"
                size="sm"
                disabled={importParsing}
                onClick={() => setImportHelpOpen(true)}
                className={LEADS_SECONDARY_BTN}
                data-guia="leads-importar"
              >
                {importParsing ? (
                  <Loader2 className="w-4 h-4 mr-1 animate-spin" />
                ) : (
                  <Upload className="mr-1.5 size-3.5 text-[#079ED4]" />
                )}
                Importar
              </Button>
              {canDistribuir && selectedCount === 0 ? (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setDistribuirOpen(true)}
                  className={LEADS_SECONDARY_BTN}
                  data-guia="leads-distribuir"
                >
                  <Share2 className="mr-1.5 size-3.5 text-[#079ED4]" />
                  Distribuir
                </Button>
              ) : null}
              {canExportLeads ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={filteredLeads.length === 0}
                    className={LEADS_SECONDARY_BTN}
                    data-guia="leads-exportar"
                  >
                    <Download className="mr-1.5 size-3.5 text-[#079ED4]" />
                    Exportar
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem
                    onClick={() =>
                      exportLeadsToExcel(
                        filteredLeads,
                        `leads-${new Date().toISOString().slice(0, 10)}.xlsx`,
                      )
                    }
                  >
                    <FileSpreadsheet className="w-4 h-4 mr-2" />
                    Excel (.xlsx)
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() =>
                      exportLeadsToPdf(
                        filteredLeads,
                        `leads-${new Date().toISOString().slice(0, 10)}.pdf`,
                        user?.tenant?.name?.trim() || "Imobiliária",
                      )
                    }
                  >
                    <FileText className="w-4 h-4 mr-2" />
                    PDF
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
              ) : null}
            </div>
            {isPlatformAdmin ? (
              <Button
                size="sm"
                asChild
                variant="outline"
                className={cn(LEADS_SECONDARY_BTN, "shrink-0")}
              >
                <Link to="/tenants" search={{ novo: true }}>
                  <Plus className="mr-1.5 size-3.5" />
                  Novo cliente
                </Link>
              </Button>
            ) : null}
            {canCreateLeads ? (
            <Button
              size="sm"
              onClick={openCreate}
              className={cn(LEADS_PRIMARY_BTN, "shrink-0")}
              data-guia="leads-novo"
            >
              <Plus className="mr-1.5 size-3.5" />
              {isPlatformAdmin ? "Nova empresa" : "Novo lead"}
            </Button>
            ) : null}
          </div>
        }
      />

      {selectedCount > 0 ? (
        <div className="mb-4 flex flex-wrap items-center gap-2 rounded-2xl border bg-card px-3 py-2">
          <span className="mr-1 text-sm font-medium text-[#075a82]">
            {selectedCount} selecionado{selectedCount === 1 ? "" : "s"}
          </span>
          {canDistribuir ? (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setDistribuirOpen(true)}
              className={LEADS_SECONDARY_BTN}
            >
              <Share2 className="mr-1.5 size-3.5 text-[#079ED4]" />
              Distribuir
            </Button>
          ) : null}
          {friosAtivos ? (
            <Button
              variant="outline"
              size="sm"
              disabled={enviandoFrios}
              onClick={() => void abrirEnvioFrios([...selectedIds])}
              className={LEADS_SECONDARY_BTN}
            >
              {enviandoFrios ? (
                <Loader2 className="mr-1 size-3.5 animate-spin" />
              ) : (
                <Snowflake className="mr-1.5 size-3.5 text-[#079ED4]" />
              )}
              Lead frio
            </Button>
          ) : null}
          {canDistribuir ? (
            <Button
              variant="outline"
              size="sm"
              disabled={desvinculando}
              onClick={() => setDesvincularOpen(true)}
              className={LEADS_SECONDARY_BTN}
            >
              {desvinculando ? (
                <Loader2 className="mr-1 size-3.5 animate-spin" />
              ) : (
                <UserMinus className="mr-1.5 size-3.5 text-[#079ED4]" />
              )}
              Desvincular
            </Button>
          ) : null}
          {isAdmin || isGerente || canDeleteLeads ? (
            <Button
              variant="outline"
              size="sm"
              disabled={bulkDeleting}
              onClick={() => setBulkDeleteOpen(true)}
              className={LEADS_SECONDARY_BTN}
            >
              {bulkDeleting ? (
                <Loader2 className="mr-1 size-3.5 animate-spin" />
              ) : (
                <Trash2 className="mr-1.5 size-3.5" />
              )}
              Perda
            </Button>
          ) : null}
          {canDeleteLeads ? (
            <Button
              variant="outline"
              size="sm"
              disabled={bulkPurging}
              onClick={() => setBulkPurgeOpen(true)}
              className="rounded-full border-destructive/40 text-destructive hover:bg-destructive/10"
            >
              {bulkPurging ? (
                <Loader2 className="mr-1 size-3.5 animate-spin" />
              ) : (
                <Trash2 className="mr-1.5 size-3.5" />
              )}
              Excluir
            </Button>
          ) : null}
        </div>
      ) : null}

      <FormDialogShell
        open={open}
        onOpenChange={setOpen}
        className="max-w-3xl"
        icon={
          formMode === "edit" ? (
            <Pencil className="w-5 h-5" />
          ) : isPlatformAdmin ? (
            <Building2 className="w-5 h-5" />
          ) : (
            <UserPlus className="w-5 h-5" />
          )
        }
        title={
          formMode === "edit"
            ? isPlatformAdmin
              ? "Editar empresa"
              : "Editar lead"
            : isPlatformAdmin
              ? "Nova empresa"
              : "Novo lead"
        }
        description={
          formMode === "edit"
            ? isPlatformAdmin
              ? "Atualize cada seção da ficha de prospecção."
              : "Atualize os dados por seção."
            : isPlatformAdmin
              ? "Preencha cada seção: empresa, localização, digital, operação e fit."
              : "Preencha as informações do lead. Quanto mais completo, melhor para o seu atendimento!"
        }
      >
        <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0">
          <FormDialogBody className={isPlatformAdmin ? "bg-muted/40" : undefined}>
            {isPlatformAdmin ? (
              <>
                <Tabs
                  value={platformLeadTab}
                  onValueChange={(value) =>
                    setPlatformLeadTab(value as PlatformLeadTab)
                  }
                >
                  <TabsList className="mb-1 flex h-auto w-full flex-wrap justify-start gap-1 rounded-full bg-muted p-1">
                    <TabsTrigger
                      value="empresa"
                      className="gap-1.5 rounded-full px-3"
                    >
                      <Building2 className="h-3.5 w-3.5" />
                      Empresa
                    </TabsTrigger>
                    <TabsTrigger
                      value="localizacao"
                      className="gap-1.5 rounded-full px-3"
                    >
                      <MapPin className="h-3.5 w-3.5" />
                      Local
                    </TabsTrigger>
                    <TabsTrigger
                      value="digital"
                      className="gap-1.5 rounded-full px-3"
                    >
                      <Globe className="h-3.5 w-3.5" />
                      Digital
                    </TabsTrigger>
                    <TabsTrigger
                      value="operacao"
                      className="gap-1.5 rounded-full px-3"
                    >
                      <Link2 className="h-3.5 w-3.5" />
                      Operação
                    </TabsTrigger>
                    <TabsTrigger
                      value="fit"
                      className="gap-1.5 rounded-full px-3"
                    >
                      <Target className="h-3.5 w-3.5" />
                      Fit
                    </TabsTrigger>
                    <TabsTrigger
                      value="funil"
                      className="gap-1.5 rounded-full px-3"
                    >
                      <Wallet className="h-3.5 w-3.5" />
                      Funil
                    </TabsTrigger>
                  </TabsList>
                  <TabsContent value="empresa" className="mt-4">
                <FormSection
                  icon={<Building2 className="w-3.5 h-3.5 text-primary" />}
                  title="Empresa"
                  description="Identificação e contato de quem decide."
                >
                  <div className="space-y-1.5">
                    <Label
                      htmlFor="lead-nome"
                      className="text-xs text-muted-foreground"
                    >
                      Empresa{" "}
                      <span className="text-destructive" aria-hidden="true">
                        *
                      </span>
                    </Label>
                    <Input
                      id="lead-nome"
                      value={form.nome}
                      onChange={(e) => setField("nome", e.target.value)}
                      placeholder="Ex.: Âncora Imobiliária"
                      className="h-10 bg-background"
                      autoFocus
                      required
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label
                        htmlFor="lead-telefone"
                        className="text-xs text-muted-foreground"
                      >
                        Telefone / WhatsApp{" "}
                        <span className="text-destructive" aria-hidden="true">
                          *
                        </span>
                      </Label>
                      <Input
                        id="lead-telefone"
                        type="tel"
                        inputMode="numeric"
                        autoComplete="tel"
                        value={form.telefone}
                        onChange={(e) =>
                          setField("telefone", formatLeadPhone(e.target.value))
                        }
                        placeholder={PHONE_PLACEHOLDER}
                        className="h-10 bg-background"
                        maxLength={15}
                        required
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label
                        htmlFor="lead-email"
                        className="text-xs text-muted-foreground"
                      >
                        E-mail{" "}
                        <span className="font-normal">(opcional)</span>
                      </Label>
                      <Input
                        id="lead-email"
                        type="email"
                        value={form.email}
                        onChange={(e) => setField("email", e.target.value)}
                        placeholder="email@exemplo.com"
                        className="h-10 bg-background"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs text-muted-foreground">
                        Quem abordar
                      </Label>
                      <Input
                        value={form.prospeccao.quemAbordar}
                        onChange={(e) =>
                          setProspeccao("quemAbordar", e.target.value)
                        }
                        placeholder="Dono, gestor comercial, diretor…"
                        className="h-10 bg-background"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs text-muted-foreground">
                        Responsável interno
                      </Label>
                      <div className="h-10 px-3 rounded-md border bg-muted/40 text-sm flex items-center text-muted-foreground">
                        {user?.name ?? "—"}
                      </div>
                    </div>
                  </div>
                </FormSection>
                  </TabsContent>

                  <TabsContent value="localizacao" className="mt-4">
                <FormSection
                  icon={<MapPin className="w-3.5 h-3.5 text-primary" />}
                  title="Localização"
                  description="Onde a operação está."
                >
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label
                        htmlFor="lead-cidade"
                        className="text-xs text-muted-foreground"
                      >
                        Município
                      </Label>
                      <Input
                        id="lead-cidade"
                        value={form.cidade}
                        onChange={(e) => setField("cidade", e.target.value)}
                        placeholder="Ex.: Recife"
                        className="h-10 bg-background"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label
                        htmlFor="lead-bairro"
                        className="text-xs text-muted-foreground"
                      >
                        Bairro / Região
                      </Label>
                      <Input
                        id="lead-bairro"
                        value={form.bairro}
                        onChange={(e) => setField("bairro", e.target.value)}
                        placeholder="Ex.: Boa Viagem"
                        className="h-10 bg-background"
                      />
                    </div>
                  </div>
                  <CampoCep
                    id="lead-prospeccao-cep"
                    onEncontrado={(endereco) => {
                      setProspeccao(
                        "endereco",
                        endereco.endereco || form.prospeccao.endereco,
                      );
                      if (endereco.bairro) setField("bairro", endereco.bairro);
                      if (endereco.cidade) setField("cidade", endereco.cidade);
                    }}
                  />
                  <div className="space-y-1.5">
                    <Label
                      htmlFor="lead-endereco"
                      className="text-xs text-muted-foreground"
                    >
                      Endereço
                    </Label>
                    <div className="flex gap-2">
                      <Input
                        id="lead-endereco"
                        value={form.prospeccao.endereco}
                        onChange={(e) =>
                          setProspeccao("endereco", e.target.value)
                        }
                        placeholder="Rua, número, sala"
                        className="h-10 bg-background"
                      />
                      <Button
                        type="button"
                        variant="outline"
                        className="h-10 shrink-0"
                        disabled={
                          !googleMapsSearchUrl(
                            form.prospeccao.endereco,
                            form.bairro,
                            form.cidade,
                          )
                        }
                        title="Abrir no Google Maps"
                        onClick={() => {
                          const url = googleMapsSearchUrl(
                            form.prospeccao.endereco,
                            form.bairro,
                            form.cidade,
                          );
                          if (url) {
                            window.open(url, "_blank", "noopener,noreferrer");
                          }
                        }}
                      >
                        <ExternalLink className="w-4 h-4 mr-1.5" />
                        Maps
                      </Button>
                    </div>
                  </div>
                </FormSection>
                  </TabsContent>

                  <TabsContent value="digital" className="mt-4">
                <FormSection
                  icon={<Globe className="w-3.5 h-3.5 text-primary" />}
                  title="Presença digital"
                  description="Canais públicos para abordagem."
                >
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1.5 sm:col-span-2">
                      <Label className="text-xs text-muted-foreground">
                        Site
                      </Label>
                      <Input
                        value={form.prospeccao.site}
                        onChange={(e) => setProspeccao("site", e.target.value)}
                        placeholder="https://"
                        className="h-10 bg-background"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs text-muted-foreground">
                        Instagram
                      </Label>
                      <Input
                        value={form.prospeccao.instagram}
                        onChange={(e) =>
                          setProspeccao("instagram", e.target.value)
                        }
                        placeholder="https://instagram.com/..."
                        className="h-10 bg-background"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs text-muted-foreground">
                        LinkedIn
                      </Label>
                      <Input
                        value={form.prospeccao.linkedin}
                        onChange={(e) =>
                          setProspeccao("linkedin", e.target.value)
                        }
                        placeholder="https://linkedin.com/company/..."
                        className="h-10 bg-background"
                      />
                    </div>
                  </div>
                </FormSection>
                  </TabsContent>

                  <TabsContent value="operacao" className="mt-4">
                <FormSection
                  icon={<Link2 className="w-3.5 h-3.5 text-primary" />}
                  title="Operação"
                  description="O que a empresa vende e qual stack usa hoje."
                >
                  <div className="space-y-1.5">
                    <Label className="text-xs text-muted-foreground">
                      Atuação / Serviços
                    </Label>
                    <Input
                      value={form.prospeccao.atuacao}
                      onChange={(e) =>
                        setProspeccao("atuacao", e.target.value)
                      }
                      placeholder="Venda, locação, lançamentos…"
                      className="h-10 bg-background"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    {(
                      [
                        ["lancamentos", "Lançamentos"],
                        ["usados", "Usados"],
                        ["locacao", "Locação"],
                        ["administracao", "Administração"],
                      ] as const
                    ).map(([key, label]) => (
                      <div key={key} className="space-y-1.5">
                        <Label className="text-xs text-muted-foreground">
                          {label}
                        </Label>
                        <Select
                          value={form.prospeccao[key] || "__none__"}
                          onValueChange={(v) =>
                            setProspeccao(key, v === "__none__" ? "" : v)
                          }
                        >
                          <SelectTrigger className="h-10 bg-background">
                            <SelectValue placeholder="Selecione" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="__none__">—</SelectItem>
                            {PROSPECCAO_SIM_NAO.map((opt) => (
                              <SelectItem key={opt} value={opt}>
                                {opt}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    ))}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label className="text-xs text-muted-foreground">
                        CRM identificado
                      </Label>
                      <Input
                        value={form.prospeccao.crmIdentificado}
                        onChange={(e) =>
                          setProspeccao("crmIdentificado", e.target.value)
                        }
                        placeholder="Kenlo, Vista, nenhum…"
                        className="h-10 bg-background"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs text-muted-foreground">
                        Tecnologia identificada
                      </Label>
                      <Input
                        value={form.prospeccao.tecnologia}
                        onChange={(e) =>
                          setProspeccao("tecnologia", e.target.value)
                        }
                        className="h-10 bg-background"
                      />
                    </div>
                  </div>
                </FormSection>
                  </TabsContent>

                  <TabsContent value="fit" className="mt-4">
                <FormSection
                  icon={<Target className="w-3.5 h-3.5 text-primary" />}
                  title="Fit comercial"
                  description="Produto Zone e o quanto a conta vale a abordagem."
                >
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label className="text-xs text-muted-foreground">
                        Produto indicado
                      </Label>
                      <Input
                        value={form.prospeccao.produtoIndicado}
                        onChange={(e) =>
                          setProspeccao("produtoIndicado", e.target.value)
                        }
                        placeholder="CRM + IA SDR + Landing"
                        className="h-10 bg-background"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs text-muted-foreground">
                        Fit (0–10)
                      </Label>
                      <Input
                        inputMode="decimal"
                        value={form.prospeccao.fit}
                        onChange={(e) => setProspeccao("fit", e.target.value)}
                        placeholder="8.5"
                        className="h-10 bg-background"
                      />
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs text-muted-foreground">
                      Sinais para prospecção
                    </Label>
                    <Textarea
                      value={form.prospeccao.sinais}
                      onChange={(e) =>
                        setProspeccao("sinais", e.target.value)
                      }
                      placeholder="Volume de leads, equipe, presença digital…"
                      className="min-h-20 bg-background"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs text-muted-foreground">
                      Motivo do fit
                    </Label>
                    <Textarea
                      value={form.prospeccao.motivoFit}
                      onChange={(e) =>
                        setProspeccao("motivoFit", e.target.value)
                      }
                      placeholder="Por que esta conta entra agora."
                      className="min-h-20 bg-background"
                    />
                  </div>
                </FormSection>
                  </TabsContent>

                  <TabsContent value="funil" className="mt-4">
                <FormSection
                  icon={<Wallet className="w-3.5 h-3.5 text-primary" />}
                  title="Qualificação no funil"
                  description="Prioridade da abordagem e origem da pesquisa."
                >
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label className="text-xs text-muted-foreground">
                        Origem / fonte
                      </Label>
                      <Select
                        value={form.origem || "__none__"}
                        onValueChange={(v) =>
                          setField("origem", v === "__none__" ? "" : v)
                        }
                      >
                        <SelectTrigger className="h-10 bg-background">
                          <SelectValue placeholder="Selecione a origem" />
                        </SelectTrigger>
                        <SelectContent className="z-80 max-h-72">
                          <SelectItem value="__none__">Sem origem</SelectItem>
                          {origemOptions.map((o) => (
                            <SelectItem key={o} value={o}>
                              {o}
                            </SelectItem>
                          ))}
                          {formMode === "edit" &&
                            form.origem &&
                            !origemOptions.includes(form.origem) && (
                              <SelectItem value={form.origem}>
                                {form.origem}
                              </SelectItem>
                            )}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs text-muted-foreground">
                        Data de cadastro
                      </Label>
                      <Input
                        type="date"
                        value={form.createdAt}
                        onChange={(e) => setField("createdAt", e.target.value)}
                        className="h-10 bg-background"
                      />
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs text-muted-foreground">
                      Prioridade
                    </Label>
                    <div className="grid grid-cols-3 gap-2">
                      {[
                        {
                          value: "Alta" as const,
                          active:
                            "border-red-300 bg-red-100 text-red-800 shadow-sm ring-1 ring-red-200/80",
                          idle: "hover:border-red-200 hover:bg-red-50 hover:text-red-700",
                        },
                        {
                          value: "Média" as const,
                          active:
                            "border-amber-300 bg-amber-100 text-amber-900 shadow-sm ring-1 ring-amber-200/80",
                          idle: "hover:border-amber-200 hover:bg-amber-50 hover:text-amber-800",
                        },
                        {
                          value: "Baixa" as const,
                          active:
                            "border-sky-300 bg-sky-100 text-sky-800 shadow-sm ring-1 ring-sky-200/80",
                          idle: "hover:border-sky-200 hover:bg-sky-50 hover:text-sky-700",
                        },
                      ].map((opt) => (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => setField("prioridade", opt.value)}
                          className={cn(
                            "h-10 rounded-lg border text-sm font-medium transition-colors",
                            form.prioridade === opt.value
                              ? opt.active
                              : cn(
                                  "bg-background text-muted-foreground",
                                  opt.idle,
                                ),
                          )}
                        >
                          {opt.value}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs text-muted-foreground">
                      Temperatura
                    </Label>
                    <div className="grid grid-cols-3 gap-2">
                      {[
                        {
                          value: "Quente" as const,
                          active:
                            "border-orange-300 bg-orange-100 text-orange-900 shadow-sm ring-1 ring-orange-200/80",
                          idle: "hover:border-orange-200 hover:bg-orange-50 hover:text-orange-800",
                        },
                        {
                          value: "Morno" as const,
                          active:
                            "border-yellow-300 bg-yellow-100 text-yellow-900 shadow-sm ring-1 ring-yellow-200/80",
                          idle: "hover:border-yellow-200 hover:bg-yellow-50 hover:text-yellow-800",
                        },
                        {
                          value: "Frio" as const,
                          active:
                            "border-cyan-300 bg-cyan-100 text-cyan-900 shadow-sm ring-1 ring-cyan-200/80",
                          idle: "hover:border-cyan-200 hover:bg-cyan-50 hover:text-cyan-800",
                        },
                      ].map((opt) => (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => setField("temperatura", opt.value)}
                          className={cn(
                            "h-10 rounded-lg border text-sm font-medium transition-colors",
                            form.temperatura === opt.value
                              ? opt.active
                              : cn(
                                  "bg-background text-muted-foreground",
                                  opt.idle,
                                ),
                          )}
                        >
                          {opt.value}
                        </button>
                      ))}
                    </div>
                  </div>
                </FormSection>
                  </TabsContent>
                </Tabs>
              </>
            ) : (
              <>
            <LeadFormProgress form={form} />
            <FormSectionNav
              items={TENANT_LEAD_SECTIONS}
              value={tenantLeadSection}
              onChange={setTenantLeadSection}
              showProgress={false}
            />
            {tenantLeadSection === "contato" ? (
            <FormSection
              icon={<UserPlus className="w-3.5 h-3.5 text-primary" />}
              title="Dados de contato"
              description="Informe os dados principais do lead."
            >
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <LeadInput
                  id="lead-nome"
                  label="Nome completo"
                  required
                  filled={form.nome.trim().length > 2}
                  icon={<UserPlus className="h-4 w-4" />}
                >
                  <Input
                    id="lead-nome"
                    value={form.nome}
                    onChange={(e) => setField("nome", e.target.value)}
                    placeholder="Ex: João Pereira"
                    className="h-11 rounded-xl bg-background pl-10 pr-10"
                    autoFocus
                    required
                  />
                </LeadInput>
                <LeadInput
                  id="lead-telefone"
                  label="Telefone"
                  required
                  filled={form.telefone.replace(/\D/g, "").length >= 10}
                  icon={<Phone className="h-4 w-4" />}
                >
                  <Input
                    id="lead-telefone"
                    type="tel"
                    inputMode="numeric"
                    autoComplete="tel"
                    value={form.telefone}
                    onChange={(e) =>
                      setField("telefone", formatLeadPhone(e.target.value))
                    }
                    placeholder={PHONE_PLACEHOLDER}
                    className="h-11 rounded-xl bg-background pl-10 pr-10"
                    maxLength={15}
                    required
                  />
                </LeadInput>
                <LeadInput
                  id="lead-email"
                  label="E-mail"
                  optional
                  filled={form.email.includes("@")}
                  icon={<Mail className="h-4 w-4" />}
                >
                  <Input
                    id="lead-email"
                    type="email"
                    value={form.email}
                    onChange={(e) => setField("email", e.target.value)}
                    placeholder="email@exemplo.com"
                    className="h-11 rounded-xl bg-background pl-10 pr-10"
                  />
                </LeadInput>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label className="text-xs text-muted-foreground">
                    Origem <span className="font-normal">(opcional)</span>
                  </Label>
                  <Select
                    value={form.origem || "__none__"}
                    onValueChange={(v) =>
                      setField("origem", v === "__none__" ? "" : v)
                    }
                  >
                    <SelectTrigger className="h-10 bg-background">
                      <SelectValue placeholder="Selecione a origem" />
                    </SelectTrigger>
                    <SelectContent className="z-80 max-h-72">
                      <SelectItem value="__none__">Sem origem</SelectItem>
                      {origemOptions.map((o) => (
                        <SelectItem key={o} value={o}>
                          {o}
                        </SelectItem>
                      ))}
                      {formMode === "edit" &&
                        form.origem &&
                        !origemOptions.includes(form.origem) && (
                          <SelectItem value={form.origem}>
                            {form.origem}
                          </SelectItem>
                        )}
                    </SelectContent>
                  </Select>
                </div>
                {(isAdmin || isGerente) && (
                  <div className="space-y-1.5">
                    <Label className="text-xs text-muted-foreground">
                      Equipe / gerente{" "}
                      <span className="font-normal">(opcional)</span>
                    </Label>
                    <Select
                      value={form.equipeId || "__none__"}
                      onValueChange={(v) => {
                        const equipeId = v === "__none__" ? "" : v;
                        setForm((prev) => ({
                          ...prev,
                          equipeId,
                          corretorId: "",
                        }));
                      }}
                    >
                      <SelectTrigger className="h-10 bg-background">
                        <SelectValue placeholder="Sem equipe (pool admin)" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="__none__">
                          Sem equipe (pool admin)
                        </SelectItem>
                        {equipesAtivas.map((eq) => (
                          <SelectItem key={eq.id} value={eq.id}>
                            {eq.gerente.name}
                            {eq.name ? ` · ${eq.name}` : ""}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}
                {!isCorretor ? (
                  <div className="space-y-1.5">
                    <Label className="text-xs text-muted-foreground">
                      Corretor <span className="font-normal">(opcional)</span>
                    </Label>
                    <Select
                      value={form.corretorId || "__none__"}
                      onValueChange={(v) =>
                        setField("corretorId", v === "__none__" ? "" : v)
                      }
                    >
                      <SelectTrigger className="h-10 bg-background">
                        <SelectValue placeholder="Sem corretor" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="__none__">Sem corretor</SelectItem>
                        {form.equipeId && (
                          <SelectItem value="__pool__">
                            Pool da equipe (sem corretor)
                          </SelectItem>
                        )}
                        {formCorretorOptions.map((c) => (
                          <SelectItem key={c.id} value={c.id}>
                            {c.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                ) : (
                  <div className="space-y-1.5">
                    <Label className="text-xs text-muted-foreground">
                      Responsável
                    </Label>
                    <div className="h-10 px-3 rounded-md border bg-muted/40 text-sm flex items-center text-muted-foreground">
                      {user?.name ?? "—"}
                    </div>
                  </div>
                )}
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-medium">
                  Data de cadastro
                </Label>
                <Input
                  type="date"
                  value={form.createdAt}
                  onChange={(e) => setField("createdAt", e.target.value)}
                  className="h-11 rounded-xl bg-background"
                />
              </div>
              <div className="flex items-start gap-2 rounded-xl border border-sky-100 bg-linear-to-r from-sky-50 to-primary/5 px-3 py-2.5 text-sm text-sky-950 dark:border-[#2E90FA]/30 dark:from-[#13283a] dark:to-[#141a22] dark:text-[#BAE6FD]">
                <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-sky-600" />
                <p>
                  Dica: você pode pular esta etapa e continuar depois. Mas quanto mais completo, melhor o atendimento!
                </p>
              </div>
            </FormSection>
            ) : null}

            {tenantLeadSection === "documentos" ? (
            <FormSection
              icon={<FileText className="w-3.5 h-3.5 text-primary" />}
              title="Documentos para contratos"
              description="Opcional. Se preencher, o contrato já sai com CPF, RG e endereço."
            >
              <ContatoContratoFields
                idPrefix="lead"
                values={{
                  cpf: form.cpf,
                  rg: form.rg,
                  endereco: form.endereco,
                  cep: form.cep,
                }}
                onChange={(patch) =>
                  setForm((prev) => ({ ...prev, ...patch }))
                }
              />
              {formMode === "edit" && editingId ? (
                <DocumentosPanel
                  entityType="lead"
                  entityId={editingId}
                  categoria="outro"
                  title="Arquivos"
                  allowUpload
                />
              ) : (
                <p className="text-xs text-muted-foreground">
                  Salve o lead para enviar arquivos.
                </p>
              )}
            </FormSection>
            ) : null}

            {tenantLeadSection === "qualificacao" ? (
            <FormSection
              icon={<Wallet className="w-3.5 h-3.5 text-primary" />}
              title="Interesse"
              description="Renda, localização e o que o lead busca no imóvel."
            >
              {isPlatformAdmin ? null : (
              <>
              <div className="space-y-1.5">
                <Label
                  htmlFor="lead-renda"
                  className="text-xs text-muted-foreground"
                >
                  Renda mensal <span className="font-normal">(opcional)</span>
                </Label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground font-medium">
                    R$
                  </span>
                  <Input
                    id="lead-renda"
                    inputMode="numeric"
                    value={form.renda}
                    onChange={(e) =>
                      setField("renda", maskMoneyInput(e.target.value))
                    }
                    placeholder="0,00"
                    className="h-10 bg-background pl-9"
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label
                  htmlFor="lead-tipo-renda"
                  className="text-xs text-muted-foreground"
                >
                  Tipo de renda <span className="font-normal">(opcional)</span>
                </Label>
                <Select
                  value={form.tipoRenda || "__none__"}
                  onValueChange={(v) =>
                    setField("tipoRenda", v === "__none__" ? "" : v)
                  }
                >
                  <SelectTrigger id="lead-tipo-renda" className="h-10">
                    <SelectValue placeholder="Selecione" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__none__">—</SelectItem>
                    {TIPO_RENDA_OPTIONS.map((opt) => (
                      <SelectItem key={opt} value={opt}>
                        {opt}
                      </SelectItem>
                    ))}
                    {form.tipoRenda &&
                    !TIPO_RENDA_OPTIONS.includes(
                      form.tipoRenda as (typeof TIPO_RENDA_OPTIONS)[number],
                    ) ? (
                      <SelectItem value={form.tipoRenda}>{form.tipoRenda}</SelectItem>
                    ) : null}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label
                  htmlFor="lead-estado-civil"
                  className="text-xs text-muted-foreground"
                >
                  Estado civil <span className="font-normal">(opcional)</span>
                </Label>
                <Select
                  value={form.estadoCivil || "__none__"}
                  onValueChange={(v) =>
                    setField("estadoCivil", v === "__none__" ? "" : v)
                  }
                >
                  <SelectTrigger id="lead-estado-civil" className="h-10">
                    <SelectValue placeholder="Selecione" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__none__">—</SelectItem>
                    <SelectItem value="Solteiro">Solteiro</SelectItem>
                    <SelectItem value="Casado">Casado</SelectItem>
                    <SelectItem value="Divorciado">Divorciado</SelectItem>
                    <SelectItem value="Viúvo">Viúvo</SelectItem>
                    <SelectItem value="União estável">União estável</SelectItem>
                    {form.estadoCivil &&
                    ![
                      "Solteiro",
                      "Casado",
                      "Divorciado",
                      "Viúvo",
                      "União estável",
                    ].includes(form.estadoCivil) ? (
                      <SelectItem value={form.estadoCivil}>
                        {form.estadoCivil}
                      </SelectItem>
                    ) : null}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label
                  htmlFor="lead-orcamento"
                  className="text-xs text-muted-foreground"
                >
                  Orçamento máx. <span className="font-normal">(opcional)</span>
                </Label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground font-medium">
                    R$
                  </span>
                  <Input
                    id="lead-orcamento"
                    inputMode="numeric"
                    value={form.orcamentoMax}
                    onChange={(e) =>
                      setField("orcamentoMax", maskMoneyInput(e.target.value))
                    }
                    placeholder="0,00"
                    className="h-10 bg-background pl-9"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label
                    htmlFor="lead-quartos-min"
                    className="text-xs text-muted-foreground"
                  >
                    Quartos mín.
                  </Label>
                  <Input
                    id="lead-quartos-min"
                    inputMode="numeric"
                    value={form.quartosMin}
                    onChange={(e) =>
                      setField("quartosMin", e.target.value.replace(/\D/g, ""))
                    }
                    placeholder="Ex.: 3"
                    className="h-10 bg-background"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label
                    htmlFor="lead-vagas-min"
                    className="text-xs text-muted-foreground"
                  >
                    Vagas mín.
                  </Label>
                  <Input
                    id="lead-vagas-min"
                    inputMode="numeric"
                    value={form.vagasMin}
                    onChange={(e) =>
                      setField("vagasMin", e.target.value.replace(/\D/g, ""))
                    }
                    placeholder="Ex.: 2"
                    className="h-10 bg-background"
                  />
                </div>
              </div>
              </>
              )}
              <div className="space-y-1.5">
                <Label className="text-xs text-muted-foreground">
                  Prioridade
                </Label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    {
                      value: "Alta" as const,
                      active:
                        "border-red-300 bg-red-100 text-red-800 shadow-sm ring-1 ring-red-200/80",
                      idle: "hover:border-red-200 hover:bg-red-50 hover:text-red-700",
                    },
                    {
                      value: "Média" as const,
                      active:
                        "border-amber-300 bg-amber-100 text-amber-900 shadow-sm ring-1 ring-amber-200/80",
                      idle: "hover:border-amber-200 hover:bg-amber-50 hover:text-amber-800",
                    },
                    {
                      value: "Baixa" as const,
                      active:
                        "border-sky-300 bg-sky-100 text-sky-800 shadow-sm ring-1 ring-sky-200/80",
                      idle: "hover:border-sky-200 hover:bg-sky-50 hover:text-sky-700",
                    },
                  ].map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setField("prioridade", opt.value)}
                      className={cn(
                        "h-10 rounded-lg border text-sm font-medium transition-colors",
                        form.prioridade === opt.value
                          ? opt.active
                          : cn("bg-background text-muted-foreground", opt.idle),
                      )}
                    >
                      {opt.value}
                    </button>
                  ))}
                </div>
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs text-muted-foreground">
                  Temperatura
                </Label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    {
                      value: "Quente" as const,
                      active:
                        "border-orange-300 bg-orange-100 text-orange-900 shadow-sm ring-1 ring-orange-200/80",
                      idle: "hover:border-orange-200 hover:bg-orange-50 hover:text-orange-800",
                    },
                    {
                      value: "Morno" as const,
                      active:
                        "border-yellow-300 bg-yellow-100 text-yellow-900 shadow-sm ring-1 ring-yellow-200/80",
                      idle: "hover:border-yellow-200 hover:bg-yellow-50 hover:text-yellow-800",
                    },
                    {
                      value: "Frio" as const,
                      active:
                        "border-cyan-300 bg-cyan-100 text-cyan-900 shadow-sm ring-1 ring-cyan-200/80",
                      idle: "hover:border-cyan-200 hover:bg-cyan-50 hover:text-cyan-800",
                    },
                  ].map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setField("temperatura", opt.value)}
                      className={cn(
                        "h-10 rounded-lg border text-sm font-medium transition-colors",
                        form.temperatura === opt.value
                          ? opt.active
                          : cn("bg-background text-muted-foreground", opt.idle),
                      )}
                    >
                      {opt.value}
                    </button>
                  ))}
                </div>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="lead-cidade" className="text-xs text-muted-foreground">
                    Cidade
                  </Label>
                  <Input
                    id="lead-cidade"
                    value={form.cidade}
                    onChange={(e) => setField("cidade", e.target.value)}
                    placeholder="Ex.: Recife"
                    className="h-10 bg-background"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="lead-bairro" className="text-xs text-muted-foreground">
                    Bairro
                  </Label>
                  <Input
                    id="lead-bairro"
                    value={form.bairro}
                    onChange={(e) => setField("bairro", e.target.value)}
                    placeholder="Ex.: Boa Viagem"
                    className="h-10 bg-background"
                  />
                </div>
              </div>
            </FormSection>
            ) : null}
            <EmpreendimentosInteressePanel
              leadId={formMode === "edit" ? editingId : null}
              interesses={
                formMode === "edit" && editingId
                  ? leads.find((l) => l.id === editingId)?.interesses
                  : undefined
              }
              pendingIds={form.pendingEmpreendimentoIds}
              onPendingChange={(ids) =>
                setField("pendingEmpreendimentoIds", ids)
              }
              onLeadChange={applyLead}
            />
              </>
            )}
          </FormDialogBody>

          <FormDialogActions>
            {isPlatformAdmin ? (
              <>
                <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                  Cancelar
                </Button>
                <Button type="submit">
                  {formMode === "edit" ? "Salvar alterações" : "Salvar empresa"}
                </Button>
              </>
            ) : (
              <>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    const index = TENANT_LEAD_SECTIONS.findIndex((item) => item.id === tenantLeadSection);
                    if (index <= 0) setOpen(false);
                    else setTenantLeadSection(TENANT_LEAD_SECTIONS[index - 1].id);
                  }}
                >
                  <ChevronLeft className="h-4 w-4" />
                  Voltar
                </Button>
                {tenantLeadSection !== "qualificacao" ? (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      const index = TENANT_LEAD_SECTIONS.findIndex((item) => item.id === tenantLeadSection);
                      setTenantLeadSection(TENANT_LEAD_SECTIONS[index + 1].id);
                    }}
                  >
                    Próximo
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                ) : null}
                <Button type="submit">
                  {formMode === "edit" ? "Salvar" : "Salvar lead"}
                </Button>
              </>
            )}
          </FormDialogActions>
        </form>
      </FormDialogShell>

      <TornarClienteDialog
        lead={tornarClienteLead}
        onClose={() => setTornarClienteLead(null)}
        onConverted={(next) => {
          applyLead(next);
          setTornarClienteLead(null);
        }}
      />

      <LeadDetalheDialog
        lead={detailLead}
        open={!!detailLead}
        onOpenChange={(o) => !o && setDetailLead(null)}
        onUpdated={(next) => {
          applyLead(next);
          setDetailLead(next);
        }}
        showCorretor={showTeamColumns}
        equipe={detailLead && showTeamColumns ? equipeLabel(detailLead) : null}
        showMeuLeadBadge={Boolean(
          isGerente &&
          detailLead &&
          isLeadCarteiraPropria(detailLead, user?.id),
        )}
        onAddAtividade={
          canWriteTriagem && canAgenda && detailLead
            ? () => openAtividade(detailLead)
            : undefined
        }
        moreActions={
          detailLead
            ? [
                {
                  label: "Ver triagem",
                  icon: ClipboardList,
                  onClick: () => {
                    const id = detailLead.id;
                    setDetailLead(null);
                    void navigate({ to: "/triagem", search: { leadId: id } });
                  },
                },
                ...(canReassign && leadPodeRedistribuir(detailLead)
                  ? [
                      {
                        label: "Reatribuir",
                        icon: UserRoundCog,
                        onClick: () => {
                          const lead = detailLead;
                          setDetailLead(null);
                          setReassignLead(lead);
                        },
                      },
                    ]
                  : []),
                ...(canWriteTriagem &&
                canAgenda &&
                detailLead.monitoramento?.visual !== "vermelho"
                  ? [
                      {
                        label: "Adicionar atividade",
                        icon: CalendarClock,
                        onClick: () => openAtividade(detailLead),
                      },
                    ]
                  : []),
                {
                  label: "Editar",
                  icon: Pencil,
                  onClick: () => {
                    const lead = detailLead;
                    setDetailLead(null);
                    openEdit(lead);
                  },
                },
                {
                  label: "Dar perda",
                  icon: Trash2,
                  destructive: true,
                  onClick: () => {
                    const lead = detailLead;
                    setDetailLead(null);
                    setDeleteLead(lead);
                  },
                },
              ]
            : undefined
        }
        footer={
          canDeleteLeads && detailLead ? (
            <Button
              type="button"
              variant="destructive"
              className="w-full"
              onClick={() => {
                const lead = detailLead;
                setDetailLead(null);
                setPurgeLead(lead);
              }}
            >
              <Trash2 className="mr-1.5 h-4 w-4" />
              Excluir permanentemente
            </Button>
          ) : undefined
        }
      />

      <ArquivosDialog
        open={Boolean(arquivosLead)}
        onOpenChange={(open) => {
          if (!open) setArquivosLead(null);
        }}
        entityType="lead"
        entityId={arquivosLead?.id ?? null}
        nome={arquivosLead?.nome}
      />

      <LeadAtividadeDialog
        prompt={atividadePrompt}
        onClose={() => setAtividadePrompt(null)}
        onCreated={(leadId) => afterAtividadeCreated(leadId)}
      />

      <Dialog
        open={Boolean(contratoLead)}
        onOpenChange={(open) => {
          if (!open) setContratoLead(null);
        }}
      >
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Contrato</DialogTitle>
            <DialogDescription>
              {contratoLead
                ? `Escolha o modelo. Os dados de ${contratoLead.nome} entram no formulário.`
                : "Escolha o modelo de contrato."}
            </DialogDescription>
          </DialogHeader>
          <div className="grid max-h-[60vh] gap-2 overflow-y-auto pr-1">
            {contratoModelos.map((template) => (
              <button
                key={template.id}
                type="button"
                className="rounded-xl border px-3 py-2.5 text-left hover:border-primary/40 hover:bg-primary/5"
                onClick={() => {
                  if (!contratoLead) return;
                  const leadId = contratoLead.id;
                  setContratoLead(null);
                  void navigate({
                    to: "/contratos",
                    search: { lead: leadId, modelo: template.id },
                  });
                }}
              >
                <div className="text-sm font-semibold">{template.titulo}</div>
                <div className="mt-0.5 text-xs text-muted-foreground">
                  {template.descricao}
                </div>
              </button>
            ))}
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setContratoLead(null)}
            >
              Cancelar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={Boolean(frioConferencia)}
        onOpenChange={(open) => {
          if (!open && !enviandoFrios) setFrioConferencia(null);
        }}
      >
        <DialogContent className="flex max-h-[85vh] max-w-3xl flex-col">
          <DialogHeader>
            <DialogTitle>Confirmar envio para o bolsão</DialogTitle>
            <DialogDescription>
              {frioConferencia
                ? `${frioConferencia.prontos.length} entram na base fria. ${frioConferencia.jaNoBolsao.length} já estão no bolsão e não serão copiados.`
                : ""}
            </DialogDescription>
          </DialogHeader>
          <div className="min-h-0 flex-1 overflow-auto rounded-md border">
            <table className="w-full text-sm">
              <thead className="sticky top-0 bg-[var(--logo-wash)] backdrop-blur">
                <tr className="border-b text-left text-muted-foreground">
                  <th className="p-2 font-medium">Nome</th>
                  <th className="p-2 font-medium">Telefone</th>
                  <th className="p-2 font-medium">Cidade</th>
                  <th className="p-2 font-medium">Status</th>
                </tr>
              </thead>
              <tbody>
                {frioConferencia?.prontos.map((lead) => (
                  <tr key={lead.id} className="border-b last:border-0">
                    <td className="p-2">{lead.nome}</td>
                    <td className="p-2 tabular-nums">{lead.telefone}</td>
                    <td className="p-2">{lead.cidade || "—"}</td>
                    <td className="p-2 text-[#05749E]">Entra no bolsão</td>
                  </tr>
                ))}
                {frioConferencia?.jaNoBolsao.map((lead) => (
                  <tr key={lead.id} className="border-b bg-amber-50/80 last:border-0">
                    <td className="p-2">{lead.nome}</td>
                    <td className="p-2 tabular-nums">{lead.telefone}</td>
                    <td className="p-2">{lead.cidade || "—"}</td>
                    <td className="p-2 text-amber-800">
                      Já está no bolsão{lead.existente ? ` (${lead.existente})` : ""}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setFrioConferencia(null)}
              disabled={enviandoFrios}
            >
              Cancelar
            </Button>
            <Button
              type="button"
              disabled={enviandoFrios || (frioConferencia?.prontos.length ?? 0) === 0}
              onClick={() => void confirmarEnvioFrios()}
            >
              {enviandoFrios ? <Loader2 className="mr-1 size-4 animate-spin" /> : null}
              Enviar {frioConferencia?.prontos.length ?? 0}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={selectScopeOpen} onOpenChange={setSelectScopeOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>O que deseja selecionar?</AlertDialogTitle>
            <AlertDialogDescription>
              Esta página tem {allVisibleIds.length} leads. O filtro atual tem{" "}
              {filteredLeads.length.toLocaleString("pt-BR")}.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <Button type="button" variant="outline" onClick={selectOnlyPage}>
              Só esta página
            </Button>
            <AlertDialogAction type="button" onClick={selectEveryFiltered}>
              Todos os {filteredLeads.length.toLocaleString("pt-BR")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog
        open={!!deleteLead}
        onOpenChange={(o) => {
          if (!o) {
            setDeleteLead(null);
            setDeleteMotivo("");
            setDeleteMotivoOutro("");
          }
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Por que está registrando a perda deste lead?
            </AlertDialogTitle>
            <AlertDialogDescription>
              {deleteLead
                ? `${deleteLead.nome} sairá da sua lista e do funil, e irá para Leads Perdidos (visível só para o administrador).`
                : null}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="py-1">
            <LostMotivoFields
              value={deleteMotivo}
              outroValue={deleteMotivoOutro}
              onChange={setDeleteMotivo}
              onOutroChange={setDeleteMotivoOutro}
              selectId="leads-lost-motivo"
              outroId="motivo-outro"
            />
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault();
                void confirmDelete();
              }}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Confirmar perda
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog
        open={bulkDeleteOpen}
        onOpenChange={(open) => {
          if (!open) {
            setBulkDeleteOpen(false);
            setBulkMotivo("");
            setBulkMotivoOutro("");
          }
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Registrar perda de {selectedCount} lead(s) selecionado(s)?
            </AlertDialogTitle>
            <AlertDialogDescription>
              Os leads sairão da lista e do funil, e irão para Leads Perdidos
              (visível só para o administrador). Informe o motivo da perda.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="py-1">
            <LostMotivoFields
              value={bulkMotivo}
              outroValue={bulkMotivoOutro}
              onChange={setBulkMotivo}
              onOutroChange={setBulkMotivoOutro}
              selectId="leads-bulk-lost-motivo"
              outroId="leads-bulk-motivo-outro"
            />
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={(e) => {
                e.preventDefault();
                void confirmBulkDelete();
              }}
            >
              Registrar perda
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog
        open={!!purgeLead}
        onOpenChange={(open) => {
          if (!open) setPurgeLead(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir permanentemente?</AlertDialogTitle>
            <AlertDialogDescription>
              {purgeLead
                ? `${purgeLead.nome} será apagado do funil para sempre. A ficha em Documentações permanece. Esta ação não pode ser desfeita e o lead não vai para Leads Perdidos.`
                : null}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={(e) => {
                e.preventDefault();
                void confirmPurge();
              }}
            >
              Excluir permanentemente
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog
        open={desvincularOpen}
        onOpenChange={(open) => {
          if (!open && !desvinculando) setDesvincularOpen(false);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Desvincular {selectedCount} lead(s) do corretor?
            </AlertDialogTitle>
            <AlertDialogDescription>
              O corretor sai da ficha. O lead volta para o pool e pode ser
              distribuído de novo. A equipe, quando houver, permanece. Leads em
              etapa de venda não são alterados.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={desvinculando}>
              Cancelar
            </AlertDialogCancel>
            <AlertDialogAction
              disabled={desvinculando}
              onClick={(e) => {
                e.preventDefault();
                void confirmDesvincular();
              }}
            >
              {desvinculando ? "Desvinculando…" : "Desvincular"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog
        open={bulkPurgeOpen}
        onOpenChange={(open) => {
          if (!open && !bulkPurging) setBulkPurgeOpen(false);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Excluir {selectedCount} lead(s) permanentemente?
            </AlertDialogTitle>
            <AlertDialogDescription>
              Os leads selecionados serão apagados do funil para sempre. As
              fichas em Documentações permanecem. Esta ação não pode ser
              desfeita e eles não vão para Leads Perdidos.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={bulkPurging}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              disabled={bulkPurging}
              onClick={(e) => {
                e.preventDefault();
                void confirmBulkPurge();
              }}
            >
              {bulkPurging ? (
                <>
                  <Loader2 className="mr-1 h-4 w-4 animate-spin" />
                  Excluindo…
                </>
              ) : (
                "Excluir permanentemente"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {showTeamColumns && periodoRecebimento ? (
        <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <LeadKpi
            label="Leads recebidos"
            value={indicadores.recebidos}
            icon={Inbox}
            tone="teal"
            onClick={() => {}}
          />
          <LeadKpi
            label="Leads distribuídos"
            value={indicadores.distribuidos}
            icon={UserCheck}
            tone="emerald"
            onClick={() => {}}
          />
          <LeadKpi
            label="Leads em perda"
            value={indicadores.perdas}
            icon={UserX}
            tone="rose"
            onClick={() => {}}
          />
        </div>
      ) : null}

      <div
        className={cn(
          "mb-4 grid grid-cols-2 gap-3",
          corretorEspecifico
            ? "sm:grid-cols-2 lg:grid-cols-4"
            : isPlatformAdmin
              ? "lg:grid-cols-2"
              : "sm:grid-cols-4",
        )}
      >
        {corretorEspecifico ? (
          <>
            <LeadKpi
              label="Total de leads"
              value={kpiCounts.total}
              icon={Users}
              tone="blue"
              active
              onClick={() => {
                setDistribuicaoFilter("all");
                setPrioridadeFilter("all");
                setStageFilter("all");
                setParadosFilter(false);
                setAtrasadosFilter(false);
              }}
            />
            <LeadKpi
              label="Leads em perda"
              value={kpiCounts.perdas}
              icon={UserX}
              tone="rose"
              onClick={() => {}}
            />
            <LeadKpi
              label="Reatribuídos"
              value={kpiCounts.reatribuidos}
              icon={UserRoundCog}
              tone="blue-4"
              active={distribuicaoFilter === "reatribuidos"}
              onClick={() => {
                setDistribuicaoFilter(
                  distribuicaoFilter === "reatribuidos" ? "all" : "reatribuidos",
                );
                setPrioridadeFilter("all");
                setStageFilter("all");
                setParadosFilter(false);
                setAtrasadosFilter(false);
              }}
            />
            <LeadKpi
              label="Atrasados"
              value={kpiCounts.atrasados}
              icon={TriangleAlert}
              tone="orange"
              active={atrasadosFilter}
              onClick={() => {
                const next = !atrasadosFilter;
                setAtrasadosFilter(next);
                setParadosFilter(false);
                void navigate({
                  to: "/leads",
                  search: next ? { atrasados: true } : {},
                  replace: true,
                });
              }}
            />
            <LeadKpi
              label="Aprovados no funil"
              value={kpiCounts.aprovados}
              icon={BadgeCheck}
              tone="emerald"
              active={
                funnelStages.find((s) => s.id === stageFilter)?.papel === "aprovado"
              }
              onClick={() => {
                const aprovado =
                  funnelStages.find((s) => s.papel === "aprovado")?.id ?? null;
                setDistribuicaoFilter("all");
                setPrioridadeFilter("all");
                setParadosFilter(false);
                setAtrasadosFilter(false);
                setStageFilter(
                  aprovado && stageFilter === aprovado ? "all" : (aprovado ?? "all"),
                );
              }}
            />
          </>
        ) : (
        <>
        <LeadKpi
          label="Total de leads"
          value={kpiCounts.total}
          icon={Users}
          tone="blue"
          active={
            distribuicaoFilter === "all" &&
            prioridadeFilter === "all" &&
            stageFilter === "all" &&
            !paradosFilter &&
            !atrasadosFilter
          }
          onClick={() => {
            setDistribuicaoFilter("all");
            setPrioridadeFilter("all");
            setStageFilter("all");
            setParadosFilter(false);
            setAtrasadosFilter(false);
            void navigate({ to: "/leads", search: {}, replace: true });
          }}
        />
        {showTeamColumns || isCorretor ? (
          <>
            <LeadKpi
              label="Chegaram"
              value={kpiCounts.chegaram}
              icon={Inbox}
              tone="teal"
              guia="leads-chegaram"
              active={distribuicaoFilter === "chegaram"}
              onClick={() => {
                setDistribuicaoFilter("chegaram");
                setPrioridadeFilter("all");
                setParadosFilter(false);
                setAtrasadosFilter(false);
                void navigate({
                  to: "/leads",
                  search: { distribuicao: "chegaram" },
                  replace: true,
                });
              }}
            />
            {showTeamColumns ? (
            <>
            <LeadKpi
              label="Retrabalho"
              value={kpiCounts.retrabalho}
              icon={Repeat}
              tone="violet"
              active={distribuicaoFilter === "retrabalho"}
              onClick={() => {
                setDistribuicaoFilter("retrabalho");
                setPrioridadeFilter("all");
                setParadosFilter(false);
                setAtrasadosFilter(false);
                void navigate({
                  to: "/leads",
                  search: { distribuicao: "retrabalho" },
                  replace: true,
                });
              }}
            />
            <LeadKpi
              label="Distribuídos"
              value={kpiCounts.distribuidos}
              icon={UserCheck}
              tone="emerald"
              active={distribuicaoFilter === "distribuidos"}
              onClick={() => {
                setDistribuicaoFilter("distribuidos");
                setPrioridadeFilter("all");
                setParadosFilter(false);
                setAtrasadosFilter(false);
                void navigate({
                  to: "/leads",
                  search: { distribuicao: "distribuidos" },
                  replace: true,
                });
              }}
            />
            <LeadKpi
              label="Reatribuídos"
              value={kpiCounts.reatribuidos}
              icon={UserRoundCog}
              tone="blue-4"
              active={distribuicaoFilter === "reatribuidos"}
              onClick={() => {
                setDistribuicaoFilter("reatribuidos");
                setPrioridadeFilter("all");
                setParadosFilter(false);
                setAtrasadosFilter(false);
                void navigate({
                  to: "/leads",
                  search: { distribuicao: "reatribuidos" },
                  replace: true,
                });
              }}
            />
            {isGerente ? (
              <LeadKpi
                label="Meus leads"
                value={kpiCounts.meus}
                icon={Briefcase}
                tone="blue-4"
                active={distribuicaoFilter === "meus"}
                onClick={() => {
                  setDistribuicaoFilter("meus");
                  setCorretorFilter("all");
                  setPrioridadeFilter("all");
                  setParadosFilter(false);
                  setAtrasadosFilter(false);
                  void navigate({
                    to: "/leads",
                    search: { distribuicao: "meus" },
                    replace: true,
                  });
                }}
              />
            ) : null}
            </>
            ) : null}
          </>
        ) : (
          <LeadKpi
            label="Novos na etapa"
            value={kpiCounts.novos}
            icon={Inbox}
            tone="teal"
            active={
              stageFilter === "novo" ||
              funnelStages.find((s) => s.id === stageFilter)?.papel === "inicial"
            }
            onClick={() => {
              const novoStage =
                funnelStages.find((s) => s.papel === "inicial")?.id ?? "novo";
              setStageFilter(stageFilter === novoStage ? "all" : novoStage);
              setPrioridadeFilter("all");
            }}
          />
        )}
        {friosAtivos ? (
          <LeadKpi
            label="Base fria"
            value={kpiCounts.baseFria}
            icon={Snowflake}
            tone="blue"
            active={distribuicaoFilter === "baseFria"}
            onClick={() => {
              setDistribuicaoFilter("baseFria");
              setPrioridadeFilter("all");
              setStageFilter("all");
              setParadosFilter(false);
              setAtrasadosFilter(false);
              void navigate({
                to: "/leads",
                search: { distribuicao: "baseFria" },
                replace: true,
              });
            }}
          />
        ) : null}
        {!isPlatformAdmin ? (
          <LeadKpi
            label="Atrasados"
            value={kpiCounts.atrasados}
            icon={TriangleAlert}
            tone="orange"
            active={atrasadosFilter}
            onClick={() => {
              const next = !atrasadosFilter;
              setAtrasadosFilter(next);
              setParadosFilter(false);
              void navigate({
                to: "/leads",
                search: {
                  ...(distribuicaoFilter !== "all"
                    ? { distribuicao: distribuicaoFilter }
                    : {}),
                  ...(next ? { atrasados: true } : {}),
                },
                replace: true,
              });
            }}
          />
        ) : null}
        <LeadKpi
          label="Prioridade alta"
          value={kpiCounts.alta}
          icon={Flame}
          tone="rose"
          active={prioridadeFilter === "Alta"}
          onClick={() =>
            setPrioridadeFilter(prioridadeFilter === "Alta" ? "all" : "Alta")
          }
        />
        </>
        )}
      </div>

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="relative min-w-55 flex-1">
          <Search className={FILTER_SEARCH_ICON} />
          <Input
            placeholder="Buscar por nome, email, telefone..."
            className={cn("pl-9", FILTER_CONTROL)}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <TableSortSelect value={sort} onChange={setSort} className={FILTER_CONTROL} />
        <FiltrosPainel
          kicker="Leads"
          description="Escolha o recorte do funil."
          confirmLabel={`Ver ${filteredLeads.length} lead${filteredLeads.length === 1 ? "" : "s"}`}
          resultCount={filteredLeads.length}
          activeCount={
            [
              stageFilter !== "all",
              canFilterEquipe && equipeFilter !== "all",
              showTeamColumns && corretorFilter !== "all",
              prioridadeFilter !== "all",
              tipoRendaFilter !== "all",
              origemFilter !== "all",
              Boolean(periodoRecebimento),
            ].filter(Boolean).length
          }
          onClear={() => {
            setStageFilter("all");
            setCorretorFilter("all");
            setEquipeFilter("all");
            setPrioridadeFilter("all");
            setTipoRendaFilter("all");
            setOrigemFilter("all");
            setPeriodoModo("");
            setPeriodoDia("");
            setPeriodoMes("");
            setPeriodoInicio("");
            setPeriodoFim("");
          }}
        >
              <div className="space-y-1.5">
                <Label className="flex items-center gap-1.5 text-xs font-medium text-[#5C6B76]">
                  <Layers className="size-3.5 text-[#079ED4]" />
                  Etapa
                </Label>
                <Select value={stageFilter} onValueChange={setStageFilter}>
                  <SelectTrigger className={FILTRO_CAMPO}>
                    <SelectValue placeholder="Etapa" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todas as etapas</SelectItem>
                    {funnelStages.map((s) => (
                      <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              {canFilterEquipe ? (
                <div className="space-y-1.5">
                  <Label className="flex items-center gap-1.5 text-xs font-medium text-[#5C6B76]">
                    <Users className="size-3.5 text-[#079ED4]" />
                    Equipe
                  </Label>
                  <Select value={equipeFilter} onValueChange={setEquipeFilter}>
                    <SelectTrigger className={FILTRO_CAMPO}>
                      <SelectValue placeholder="Equipe" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Todas as equipes</SelectItem>
                      <SelectItem value="none">Sem equipe</SelectItem>
                      {equipes.map((eq) => (
                        <SelectItem key={eq.id} value={eq.id}>{eq.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              ) : null}
              {showTeamColumns ? (
                <div className="space-y-1.5">
                  <Label className="flex items-center gap-1.5 text-xs font-medium text-[#5C6B76]">
                    <UserRound className="size-3.5 text-[#079ED4]" />
                    Corretor
                  </Label>
                  <Select value={corretorFilter} onValueChange={setCorretorFilter}>
                    <SelectTrigger className={FILTRO_CAMPO}>
                      <SelectValue placeholder="Corretor" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Todos os corretores</SelectItem>
                      {leadsAtivosPorCorretor
                        .filter((r) => r.id === "__none__" || r.id === "__equipe_pool__")
                        .map((r) => (
                          <SelectItem key={r.id} value={r.id}>{r.name}</SelectItem>
                        ))}
                      {corretorFilterOptions.map((a) => (
                        <SelectItem key={a.id} value={a.id}>
                          {isGerente && a.id === user?.id ? `${a.name} (eu)` : a.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              ) : null}
              <div className="space-y-1.5">
                <Label className="flex items-center gap-1.5 text-xs font-medium text-[#5C6B76]">
                  <Flame className="size-3.5 text-[#079ED4]" />
                  Prioridade
                </Label>
                <Select value={prioridadeFilter} onValueChange={setPrioridadeFilter}>
                  <SelectTrigger className={FILTRO_CAMPO}>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todas as prioridades</SelectItem>
                    <SelectItem value="Alta">Alta</SelectItem>
                    <SelectItem value="Média">Média</SelectItem>
                    <SelectItem value="Baixa">Baixa</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label className="flex items-center gap-1.5 text-xs font-medium text-[#5C6B76]">
                  <Wallet className="size-3.5 text-[#079ED4]" />
                  Tipo de renda
                </Label>
                <Select value={tipoRendaFilter} onValueChange={setTipoRendaFilter}>
                  <SelectTrigger className={FILTRO_CAMPO}>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todos os tipos</SelectItem>
                    {TIPO_RENDA_OPTIONS.map((opt) => (
                      <SelectItem key={opt} value={opt}>{opt}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <Label className="flex items-center gap-1.5 text-xs font-medium text-[#5C6B76]">
                  <CalendarDays className="size-3.5 text-[#079ED4]" />
                  Recebidos no período
                </Label>
                <div className="flex flex-wrap gap-2">
                  {(
                    [
                      ["", "Qualquer data"],
                      ["hoje", "Hoje"],
                      ["dia", "Dia"],
                      ["semana", "Semana"],
                      ["mes", "Mês"],
                      ["personalizado", "Personalizado"],
                    ] as const
                  ).map(([id, label]) => (
                    <button
                      key={id || "all"}
                      type="button"
                      onClick={() => setPeriodoModo(id)}
                      className={cn(
                        "rounded-full border px-3 py-1 text-xs",
                        periodoModo === id
                          ? "border-[#079ED4] bg-[#079ED4]/10 text-[#0678A8]"
                          : "border-border text-muted-foreground",
                      )}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                {periodoModo === "dia" ? (
                  <Input
                    type="date"
                    className={FILTRO_CAMPO}
                    value={periodoDia}
                    onChange={(e) => setPeriodoDia(e.target.value)}
                  />
                ) : null}
                {periodoModo === "mes" ? (
                  <Input
                    type="month"
                    className={FILTRO_CAMPO}
                    value={periodoMes}
                    onChange={(e) => setPeriodoMes(e.target.value)}
                  />
                ) : null}
                {periodoModo === "personalizado" ? (
                  <div className="grid grid-cols-2 gap-2">
                    <Input
                      type="date"
                      className={FILTRO_CAMPO}
                      value={periodoInicio}
                      aria-label="Início do período"
                      onChange={(e) => setPeriodoInicio(e.target.value)}
                    />
                    <Input
                      type="date"
                      className={FILTRO_CAMPO}
                      value={periodoFim}
                      aria-label="Fim do período"
                      onChange={(e) => setPeriodoFim(e.target.value)}
                    />
                  </div>
                ) : null}
                <p className="text-[11px] leading-snug text-muted-foreground">
                  {periodoModo === "semana"
                    ? "A semana vai de segunda a domingo a partir do dia escolhido. Inclui ativos e perdas."
                    : "Leads que chegaram no período, inclusive os que já foram marcados como perda."}
                </p>
              </div>
              <div className="space-y-1.5">
                <Label className="flex items-center gap-1.5 text-xs font-medium text-[#5C6B76]">
                  <Globe className="size-3.5 text-[#079ED4]" />
                  Origem
                </Label>
                <Select value={origemFilter} onValueChange={setOrigemFilter}>
                  <SelectTrigger className={FILTRO_CAMPO}>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todas as origens</SelectItem>
                    {origensFiltro.map((o) => (
                      <SelectItem key={o} value={o}>{o}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
        </FiltrosPainel>
      </div>

      {!isCorretor ? (
        <div className="mb-4 flex flex-wrap items-center gap-2">
          <div className="inline-flex flex-wrap rounded-lg border border-border/60 bg-card p-1">
            {(
              [
                {
                  id: "all" as const,
                  label: "Todos",
                  count: distribuicaoCounts.todos,
                  icon: null,
                },
                {
                  id: "chegaram" as const,
                  label: "Chegaram",
                  count: distribuicaoCounts.chegaram,
                  icon: Inbox,
                },
                {
                  id: "retrabalho" as const,
                  label: "Retrabalho",
                  count: distribuicaoCounts.retrabalho,
                  icon: Repeat,
                },
                {
                  id: "distribuidos" as const,
                  label: "Distribuídos",
                  count: distribuicaoCounts.distribuidos,
                  icon: UserCheck,
                },
                {
                  id: "reatribuidos" as const,
                  label: "Reatribuídos",
                  count: distribuicaoCounts.reatribuidos,
                  icon: UserRoundCog,
                },
                ...(friosAtivos
                  ? [
                      {
                        id: "baseFria" as const,
                        label: "Base fria",
                        count: distribuicaoCounts.baseFria,
                        icon: Snowflake,
                      },
                    ]
                  : []),
                ...(isGerente
                  ? [
                      {
                        id: "meus" as const,
                        label: "Meus leads",
                        count: distribuicaoCounts.meus,
                        icon: Briefcase,
                      },
                    ]
                  : []),
              ] satisfies {
                id: DistribuicaoFilter;
                label: string;
                count: number;
                icon: LucideIcon | null;
              }[]
            ).map((opt) => {
              const Icon = opt.icon;
              const selected = distribuicaoFilter === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    setDistribuicaoFilter(opt.id);
                    setPrioridadeFilter("all");
                    setParadosFilter(false);
                    setAtrasadosFilter(false);
                    if (opt.id === "meus") setCorretorFilter("all");
                    void navigate({
                      to: "/leads",
                      search: opt.id === "all" ? {} : { distribuicao: opt.id },
                      replace: true,
                    });
                  }}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-colors cursor-pointer",
                    selected
                      ? "border-0 bg-transparent text-white shadow-sm"
                      : "text-muted-foreground hover:bg-muted/60 hover:text-foreground",
                  )}
                  style={selected ? BRAND_GRADIENT_STYLE : undefined}
                >
                  {Icon ? <Icon className="size-3.5 shrink-0" /> : null}
                  {opt.label}
                  <Badge
                    variant={selected ? "secondary" : "outline"}
                    className={cn(
                      "h-5 px-1.5 tabular-nums text-[11px]",
                      selected
                        ? "border-transparent bg-black/15 text-current"
                        : "border-transparent bg-primary/15 text-foreground",
                    )}
                  >
                    {opt.count}
                  </Badge>
                </button>
              );
            })}
          </div>
        </div>
      ) : null}

      <Card className={cn("min-w-0", TABLE_SHELL)}>
        <Table
          containerClassName="overflow-x-auto overflow-y-hidden overscroll-x-contain"
          className={cn("w-full min-w-208 table-fixed", TABLE_LUX)}
        >
          <TableHeader>
            <TableRow>
              <TableHead className="w-8 pr-0">
                <Checkbox
                  checked={
                    allSelected ? true : someSelected ? "indeterminate" : false
                  }
                  onCheckedChange={(v) => toggleSelectAll(v === true)}
                  aria-label="Selecionar todos os leads"
                  disabled={filteredLeads.length === 0 || bulkDeleting}
                />
              </TableHead>
              <TableHead className="w-[34%]">{isPlatformAdmin ? "Empresa" : "Lead"}</TableHead>
              {isPlatformAdmin ? (
                <TableHead className="w-22 pr-4 text-center!">Produto</TableHead>
              ) : null}
              <TableHead className="w-40">Etapa</TableHead>
              {showTeamColumns && (
                <TableHead className="w-[22%]">Corretor</TableHead>
              )}
              {isPlatformAdmin ? (
                <>
                  <TableHead className="w-[7%]">Fit</TableHead>
                  <TableHead className="w-[8%]">Município</TableHead>
                </>
              ) : null}
              <TableHead className="w-32">Origem</TableHead>
              <TableHead className="w-19">Prioridade</TableHead>
              <TableHead className="w-28">Atualizado</TableHead>
              <TableHead className="sticky right-0 z-20 w-16 text-right">
                Ações
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {showLeadSkeleton ? (
              <SkeletonTableRows rows={8} cols={leadTableColSpan} />
            ) : loading && filteredLeads.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={leadTableColSpan}
                  className="h-24 text-center text-sm text-muted-foreground"
                >
                  Carregando leads...
                </TableCell>
              </TableRow>
            ) : filteredLeads.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={leadTableColSpan}
                  className="h-24 text-center text-sm text-muted-foreground"
                >
                  Nenhum lead encontrado com esses filtros.
                </TableCell>
              </TableRow>
            ) : (
              leadsPager.pageItems.map((l) => {
                const stage = funnelStages.find((s) => s.id === l.stage) ?? {
                  id: l.stage,
                  name: l.stage,
                  color: DEFAULT_CATALOG_COLOR,
                  papel: null,
                };
                return (
                  <TableRow
                    key={l.id}
                    className={cn(
                      "group cursor-pointer hover:bg-muted/40",
                      temTagRetrabalho(l) &&
                        "bg-amber-50/90 hover:bg-amber-100/80 dark:bg-amber-950/25 dark:hover:bg-amber-950/40",
                    )}
                    onClick={() => setDetailLead(l)}
                    data-state={selectedIds.has(l.id) ? "selected" : undefined}
                  >
                    <TableCell
                      className="pr-0"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <Checkbox
                        checked={selectedIds.has(l.id)}
                        onCheckedChange={(v) =>
                          toggleSelectOne(l.id, v === true)
                        }
                        aria-label={`Selecionar ${l.nome}`}
                        disabled={bulkDeleting}
                      />
                    </TableCell>
                    <TableCell>
                      <div className="flex min-w-0 items-center gap-2">
                        <Avatar className="h-8 w-8">
                          <AvatarFallback
                            className={cn(
                              "text-[10px] text-white",
                              lostLeadAvatarClass(l.nome),
                            )}
                          >
                            {l.nome
                              .split(" ")
                              .map((n) => n[0])
                              .slice(0, 2)
                              .join("")}
                          </AvatarFallback>
                        </Avatar>
                        <div className="min-w-0">
                          <div className="flex min-w-0 items-center gap-1.5">
                            <div className="table-person-name truncate text-sm leading-snug">
                              {l.nome}
                            </div>
                            {isGerente &&
                              isLeadCarteiraPropria(l, user?.id) && (
                                <MeuLeadBadge />
                              )}
                            <LeadOrigemLiberacaoBadge lead={l} />
                            {l.origemBaseFria ? (
                              <Badge className="h-5 rounded-full bg-sky-100 px-1.5 text-[10px] text-sky-800 hover:bg-sky-100">
                                Base fria
                              </Badge>
                            ) : null}
                            {lostLeads.some((lost) => lost.id === l.id) ? (
                              <Badge className="h-5 rounded-full bg-rose-100 px-1.5 text-[10px] text-rose-700 hover:bg-rose-100">
                                Perdido
                              </Badge>
                            ) : null}
                            {l.roletaRedistribuido ? <LeadRoletaBadge /> : null}
                          </div>
                          <div className="mt-0.5 flex min-w-0 items-center gap-1.5">
                            <LeadCadastroOrigemBadge origem={l.cadastroOrigem} compact />
                          </div>
                          <div className="truncate text-[10px] text-muted-foreground">
                            {l.telefone}
                          </div>
                          {l.origemBaseFria && l.corretorId === user?.id ? (
                            <button
                              type="button"
                              className="mt-1 text-[10px] font-medium text-sky-700 hover:underline"
                              onClick={(event) => {
                                event.stopPropagation();
                                void devolverLeadFrio(l.id)
                                  .then(async () => {
                                    toast.success("Lead devolvido à base fria, com os dados atuais.");
                                    await refresh();
                                  })
                                  .catch((err: unknown) => {
                                    toast.error(
                                      err instanceof ApiError
                                        ? err.message
                                        : "Não foi possível devolver o lead.",
                                    );
                                  });
                              }}
                            >
                              Devolver à base fria
                            </button>
                          ) : null}
                        </div>
                      </div>
                    </TableCell>
                    {isPlatformAdmin ? (
                      <TableCell className="truncate pr-4 text-center!">
                        {l.prospeccao?.produtoIndicado || (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </TableCell>
                    ) : null}
                    <TableCell>
                      <Badge
                        className={cn(
                          funnelStageHeaderClass(stage.color),
                          "h-6! w-auto! max-w-36 justify-center rounded-full border-transparent px-2.5 text-white shadow-none hover:brightness-110",
                        )}
                        style={funnelStageHeaderStyle(stage.color)}
                        title={stage.name}
                      >
                        {stage.name}
                      </Badge>
                    </TableCell>
                    {showTeamColumns && (
                      <TableCell className="table-person-name truncate text-sm leading-snug">
                        {l.corretor || (
                          <span className="text-[11px] font-normal text-muted-foreground">
                            —
                          </span>
                        )}
                      </TableCell>
                    )}
                    {isPlatformAdmin ? (
                      <>
                        <TableCell className="truncate font-medium tabular-nums">
                          {l.prospeccao?.fit != null ? (
                            l.prospeccao.fit
                          ) : (
                            <span className="text-muted-foreground">—</span>
                          )}
                        </TableCell>
                        <TableCell className="truncate">
                          {l.cidade || (
                            <span className="text-muted-foreground">—</span>
                          )}
                        </TableCell>
                      </>
                    ) : null}
                    <TableCell className="truncate" title={l.origem || undefined}>
                      {l.origem ? (
                        <span
                          className={cn(
                            "inline-flex max-w-36 items-center rounded-full px-2.5 py-1 text-[11px] font-semibold",
                            origemChipClass(l.origem),
                          )}
                        >
                          <span className="truncate">{l.origem}</span>
                        </span>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </TableCell>
                    <TableCell className="truncate">
                      <Badge
                        className={cn(
                          prioridadeBadgeClass(l.prioridade),
                          "h-6! w-auto! max-w-36 justify-center rounded-full px-2.5",
                        )}
                      >
                        {l.prioridade}
                      </Badge>
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-muted-foreground">
                      {l.updatedAt}
                    </TableCell>
                    <TableCell
                      className={cn(
                        "sticky right-0 z-10 bg-card text-right group-hover:bg-muted/40 group-data-[state=selected]:bg-muted",
                        temTagRetrabalho(l) &&
                          "bg-amber-50/90 group-hover:bg-amber-100/80 dark:bg-amber-950/25 dark:group-hover:bg-amber-950/40",
                      )}
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="flex justify-end gap-0.5">
                        {canReassign && leadPodeRedistribuir(l) ? (
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="h-6 w-6"
                            title="Reatribuir"
                            onClick={() => setReassignLead(l)}
                          >
                            <UserRoundCog className="w-3.5 h-3.5" />
                          </Button>
                        ) : null}
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="h-6 w-6"
                          title="Copiar telefone"
                          disabled={!phoneDigits(l.telefone)}
                          onClick={() => void copyLeadPhone(l.telefone)}
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </Button>
                        {isPlatformAdmin ? (
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="h-6 w-6"
                            title="Abrir no Google Maps"
                            disabled={
                              !googleMapsSearchUrl(
                                l.prospeccao?.endereco,
                                l.bairro,
                                l.cidade,
                              )
                            }
                            onClick={() => openLeadMaps(l)}
                          >
                            <MapPin className="w-3.5 h-3.5" />
                          </Button>
                        ) : null}
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-6 w-6"
                              title="Mais opções"
                            >
                              <MoreHorizontal className="w-3.5 h-3.5" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-56">
                            <DropdownMenuItem onClick={() => setDetailLead(l)}>
                              <Eye className="w-4 h-4 mr-2" /> Ver detalhes
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => openEdit(l)}>
                              <Pencil className="w-4 h-4 mr-2" /> Editar
                            </DropdownMenuItem>
                            {l.tipo === "lead" && !isPlatformAdmin ? (
                              <DropdownMenuItem
                                onClick={() => setTornarClienteLead(l)}
                              >
                                <UserRoundPlus className="mr-2 h-4 w-4" />
                                Tornar cliente
                              </DropdownMenuItem>
                            ) : null}
                            {friosAtivos && l.tipo === "lead" && !isPlatformAdmin ? (
                              <DropdownMenuItem
                                disabled={enviandoFrios}
                                onClick={() => void abrirEnvioFrios([l.id])}
                              >
                                <Snowflake className="mr-2 h-4 w-4 text-[#079ED4]" />
                                Enviar para lead frio
                              </DropdownMenuItem>
                            ) : null}
                            <DropdownMenuItem
                              disabled={phoneDigits(l.telefone).length < 10}
                              onClick={() => openLeadWhatsApp(l.telefone)}
                            >
                              <MessageCircle className="w-4 h-4 mr-2 text-emerald-600" />{" "}
                              WhatsApp
                            </DropdownMenuItem>
                            {canContratos ? (
                              <DropdownMenuItem
                                onClick={() => setContratoLead(l)}
                              >
                                <FileText className="w-4 h-4 mr-2" /> Contrato
                              </DropdownMenuItem>
                            ) : null}
                            <DropdownMenuItem onClick={() => setArquivosLead(l)}>
                              <Upload className="w-4 h-4 mr-2" /> Arquivos
                            </DropdownMenuItem>
                            {isPlatformAdmin ? (
                              <DropdownMenuItem
                                disabled={
                                  !googleMapsSearchUrl(
                                    l.prospeccao?.endereco,
                                    l.bairro,
                                    l.cidade,
                                  )
                                }
                                onClick={() => openLeadMaps(l)}
                              >
                                <MapPin className="w-4 h-4 mr-2" /> Google Maps
                              </DropdownMenuItem>
                            ) : null}
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              className="text-destructive focus:text-destructive"
                              onClick={() => setDeleteLead(l)}
                            >
                              <Trash2 className="w-4 h-4 mr-2" /> Perda
                            </DropdownMenuItem>
                            {canDeleteLeads ? (
                              <DropdownMenuItem
                                className="text-destructive focus:text-destructive"
                                onClick={() => setPurgeLead(l)}
                              >
                                <Trash2 className="w-4 h-4 mr-2" /> Excluir
                                permanentemente
                              </DropdownMenuItem>
                            ) : null}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
        <TablePager
          page={leadsPager.page}
          totalPages={leadsPager.totalPages}
          total={leadsPager.total}
          onPageChange={leadsPager.setPage}
        />
      </Card>

      <Dialog open={importHelpOpen} onOpenChange={setImportHelpOpen}>
        <DialogContent className="flex max-h-[90vh] max-w-2xl flex-col gap-0 overflow-hidden p-0">
          <DialogHeader className="flex-row items-start gap-3 space-y-0 border-b px-6 py-5 text-left">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-[#079ed4] text-white">
              <Upload className="size-5" />
            </span>
            <div>
              <DialogTitle>Importar leads</DialogTitle>
              <DialogDescription className="mt-1">
                Use o padrão abaixo para o arquivo ser lido corretamente. Preferível Excel (.xlsx).
              </DialogDescription>
            </div>
          </DialogHeader>

          <div className="space-y-4 overflow-auto px-6 py-5 text-sm">
            {isPlatformAdmin ? (
              <div className="overflow-hidden rounded-2xl border">
                <div className="border-b px-4 py-3">
                  <p className="font-semibold">Planilha de prospecção</p>
                  <p className="text-xs text-muted-foreground">
                    Aba de leads da Zone Connection: empresa, município, telefone, produto, fit e fonte.
                  </p>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="bg-[#079ed4]/10 text-left text-[#075a82]">
                        <th className="px-3 py-2 font-medium">Empresa</th>
                        <th className="px-3 py-2 font-medium">Município</th>
                        <th className="px-3 py-2 font-medium">Telefone</th>
                        <th className="px-3 py-2 font-medium">Produto</th>
                        <th className="px-3 py-2 font-medium">Fit</th>
                        <th className="px-3 py-2 font-medium">Fonte</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr className="border-t">
                        <td className="px-3 py-2">Âncora Imobiliária</td>
                        <td className="px-3 py-2">Recife</td>
                        <td className="px-3 py-2 tabular-nums">(81) 2123-3333</td>
                        <td className="px-3 py-2">CRM + IA SDR</td>
                        <td className="px-3 py-2">9.5</td>
                        <td className="px-3 py-2">Google Maps</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            ) : (
              <div className="overflow-hidden rounded-2xl border">
                <div className="border-b px-4 py-3">
                  <p className="font-semibold">Colunas, nessa ordem</p>
                  <p className="text-xs text-muted-foreground">A primeira linha do modelo já traz esses títulos.</p>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="bg-[#079ed4]/10 text-left text-[#075a82]">
                        <th className="px-3 py-2 font-medium">Nome</th>
                        <th className="px-3 py-2 font-medium">Telefone</th>
                        <th className="px-3 py-2 font-medium">Email</th>
                        <th className="px-3 py-2 font-medium">Origem</th>
                        <th className="px-3 py-2 font-medium">Região</th>
                        <th className="px-3 py-2 font-medium">Regime de Trabalho</th>
                        <th className="px-3 py-2 font-medium">Estado Civil</th>
                        <th className="px-3 py-2 font-medium">Renda Bruta</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr className="border-t">
                        <td className="px-3 py-2.5">Maria Silva</td>
                        <td className="px-3 py-2.5 tabular-nums">(81) 98888-7777</td>
                        <td className="px-3 py-2.5">maria@email.com</td>
                        <td className="px-3 py-2.5">WhatsApp</td>
                        <td className="px-3 py-2.5">Recife</td>
                        <td className="px-3 py-2.5">CLT</td>
                        <td className="px-3 py-2.5">Casado</td>
                        <td className="px-3 py-2.5 tabular-nums">5000</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            <div className="rounded-2xl border">
              <div className="flex items-center gap-2 border-b px-4 py-3">
                <ClipboardList className="size-4 text-[#079ed4]" />
                <p className="font-semibold">Regras</p>
              </div>
              <ul className="space-y-3 px-4 py-3 text-muted-foreground">
                <li className="flex gap-2">
                  <Check className="mt-0.5 size-4 shrink-0 text-[#079ed4]" />
                  <span>
                    <span className="font-medium text-foreground">{isPlatformAdmin ? "Empresa" : "Nome"}</span> e{" "}
                    <span className="font-medium text-foreground">Telefone</span> são obrigatórios.
                  </span>
                </li>
                <li className="flex gap-2">
                  <Phone className="mt-0.5 size-4 shrink-0 text-[#079ed4]" />
                  <span>
                    Telefone já com DDD, ex.: (81) 98888-7777 ou 81 98888-7777. Se houver mais de um número na célula, usa o primeiro.
                  </span>
                </li>
                <li className="flex gap-2">
                  <Mail className="mt-0.5 size-4 shrink-0 text-[#079ed4]" />
                  <span>
                    {isPlatformAdmin
                      ? "Endereço, redes, fit, produto e fonte são opcionais e entram na ficha de prospecção."
                      : "Email, origem, região, regime de trabalho, estado civil e renda bruta são opcionais."}
                  </span>
                </li>
                <li className="flex gap-2">
                  <Users className="mt-0.5 size-4 shrink-0 text-[#079ed4]" />
                  <span>Uma linha = um lead.</span>
                </li>
              </ul>
            </div>

            {isPlatformAdmin ? null : (
              <div className="flex gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-amber-950 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-100">
                <Ban className="mt-0.5 size-4 shrink-0" />
                <div>
                  <p className="font-semibold">Não incluir</p>
                  <p className="mt-0.5 text-xs opacity-90">
                    Hora da captura, DDD em coluna separada, mensagem de captura, etapa, corretor ou prioridade.
                  </p>
                </div>
              </div>
            )}
            <UploadCard
              icon={<FileSpreadsheet className="size-4" />}
              title="Arquivo"
              description="Excel, CSV, PDF ou Word com os leads."
            >
              <UploadDropzone
                accept=".xlsx,.xls,.csv,.pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                busy={importParsing}
                title="Arraste o arquivo ou clique para enviar"
                hint="O arquivo é lido antes da confirmação"
                formats="XLSX, XLS, CSV, PDF ou DOCX"
                onFiles={(files) => {
                  const file = files[0];
                  if (!file) return;
                  setImportHelpOpen(false);
                  void handleImportFile(file);
                }}
              />
            </UploadCard>
          </div>

          <DialogFooter className="gap-2 border-t px-6 py-4 sm:gap-2">
            <Button
              type="button"
              variant="outline"
              className="rounded-full"
              onClick={() =>
                downloadImportTemplate(
                  isPlatformAdmin
                    ? "modelo-importacao-prospeccao.xlsx"
                    : undefined,
                  isPlatformAdmin ? { prospeccao: true } : undefined,
                )
              }
            >
              <FileSpreadsheet className="size-4" />
              Baixar modelo Excel
            </Button>
            <Button
              type="button"
              className="rounded-full bg-[#079ed4] hover:bg-[#075a82]"
              disabled={importParsing}
              onClick={() => importInputRef.current?.click()}
            >
              {importParsing ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <Upload className="size-4" />
              )}
              Escolher arquivo
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={importOpen}
        onOpenChange={(next) => {
          setImportOpen(next);
          if (!next) setImportEditingInvalids(false);
        }}
      >
        <DialogContent className="max-w-3xl max-h-[85vh] flex flex-col">
          <DialogHeader>
            <DialogTitle>Confirmar importação</DialogTitle>
            <DialogDescription>
              {importFileName ? `Arquivo: ${importFileName}. ` : ""}
              {isPlatformAdmin
                ? "Lê a aba de leads da planilha de prospecção (Empresa, telefone, município, produto, fit e demais campos)."
                : "Formato: Nome, Telefone, Email, Origem, Região, Regime de Trabalho, Estado Civil e Renda Bruta."}
            </DialogDescription>
          </DialogHeader>
          {(() => {
            const validCount = importRows.filter((r) => !r.error).length;
            const invalidRows = importRows
              .map((row, index) => ({ row, index }))
              .filter(({ row }) => Boolean(row.error));
            const shownRows = importEditingInvalids
              ? [
                  ...importRows
                    .map((row, index) => ({ row, index }))
                    .filter(({ row }) => Boolean(row.error)),
                  ...importRows
                    .map((row, index) => ({ row, index }))
                    .filter(({ row }) => !row.error),
                ]
              : importRows.map((row, index) => ({ row, index }));
            return (
              <>
                {invalidRows.length > 0 ? (
                  <div className="rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm">
                    <p className="font-medium text-destructive">
                      {invalidRows.length} lead
                      {invalidRows.length === 1 ? "" : "s"} inválido
                      {invalidRows.length === 1 ? "" : "s"} — não sobem até
                      serem corrigidos ou ignorados.
                    </p>
                    <ul className="mt-1.5 max-h-28 space-y-0.5 overflow-auto text-xs text-destructive/90">
                      {invalidRows.slice(0, 12).map(({ row, index }) => (
                        <li key={`inv-${index}`}>
                          Linha {index + 1}
                          {row.nome ? ` (${row.nome})` : ""}: {row.error}
                        </li>
                      ))}
                      {invalidRows.length > 12 ? (
                        <li>… e mais {invalidRows.length - 12}</li>
                      ) : null}
                    </ul>
                  </div>
                ) : (
                  <p className="text-xs text-muted-foreground">
                    {validCount} lead{validCount === 1 ? "" : "s"} pronto
                    {validCount === 1 ? "" : "s"} para importar.
                  </p>
                )}
                <div className="min-h-0 flex-1 overflow-auto rounded-md border">
                  <table className="w-full text-sm">
                    <thead className="sticky top-0 bg-[var(--logo-wash)] backdrop-blur">
                      <tr className="border-b text-left text-muted-foreground">
                        <th className="p-2 font-medium">#</th>
                        <th className="p-2 font-medium">
                          {isPlatformAdmin ? "Empresa" : "Nome"}
                        </th>
                        <th className="p-2 font-medium">Telefone</th>
                        {isPlatformAdmin ? null : (
                          <th className="p-2 font-medium">Email</th>
                        )}
                        <th className="p-2 font-medium">
                          {isPlatformAdmin ? "Município" : "Região"}
                        </th>
                        {isPlatformAdmin ? (
                          <>
                            <th className="p-2 font-medium">Produto</th>
                            <th className="p-2 font-medium">Fit</th>
                          </>
                        ) : (
                          <th className="p-2 font-medium">Origem</th>
                        )}
                        {isPlatformAdmin ? null : (
                          <>
                            <th className="p-2 font-medium">Regime</th>
                            <th className="p-2 font-medium">Estado civil</th>
                            <th className="p-2 font-medium">Renda bruta</th>
                          </>
                        )}
                        <th className="p-2 font-medium">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {shownRows.map(({ row, index }) => {
                        const editing = importEditingInvalids;
                        return (
                          <tr
                            key={`${row.telefone}-${index}`}
                            className={cn(
                              "border-b last:border-0",
                              row.error && "bg-destructive/5",
                            )}
                          >
                            <td className="p-2 tabular-nums text-muted-foreground">
                              {index + 1}
                            </td>
                            <td className="p-2">
                              {editing ? (
                                <Input
                                  className="h-8"
                                  value={row.nome}
                                  onChange={(e) =>
                                    patchImportRow(index, {
                                      nome: e.target.value,
                                    })
                                  }
                                />
                              ) : (
                                row.nome || "—"
                              )}
                            </td>
                            <td className="p-2 tabular-nums">
                              {editing ? (
                                <Input
                                  className="h-8"
                                  value={row.telefone}
                                  onChange={(e) =>
                                    patchImportRow(index, {
                                      telefone: e.target.value,
                                    })
                                  }
                                />
                              ) : (
                                row.telefone || "—"
                              )}
                            </td>
                            {isPlatformAdmin ? null : (
                              <td className="p-2">
                                {editing ? (
                                  <Input
                                    className="h-8"
                                    value={row.email}
                                    onChange={(e) =>
                                      patchImportRow(index, {
                                        email: e.target.value,
                                      })
                                    }
                                  />
                                ) : (
                                  row.email || "—"
                                )}
                              </td>
                            )}
                            <td className="p-2">
                              {editing ? (
                                <Input
                                  className="h-8"
                                  value={row.cidade}
                                  onChange={(e) =>
                                    patchImportRow(index, {
                                      cidade: e.target.value,
                                    })
                                  }
                                />
                              ) : isPlatformAdmin ? (
                                row.cidade || row.origem || "—"
                              ) : (
                                row.cidade || "—"
                              )}
                            </td>
                            {isPlatformAdmin ? (
                              <>
                                <td className="p-2">
                                  {row.prospeccao?.produtoIndicado || "—"}
                                </td>
                                <td className="p-2 tabular-nums">
                                  {row.prospeccao?.fit ?? "—"}
                                </td>
                              </>
                            ) : (
                              <td className="p-2">
                                {editing ? (
                                  <Input
                                    className="h-8"
                                    value={row.origem}
                                    onChange={(e) =>
                                      patchImportRow(index, {
                                        origem: e.target.value,
                                      })
                                    }
                                  />
                                ) : (
                                  row.origem || "—"
                                )}
                              </td>
                            )}
                            {isPlatformAdmin ? null : (
                              <>
                                <td className="p-2">{row.tipoRenda || "—"}</td>
                                <td className="p-2">{row.estadoCivil || "—"}</td>
                                <td className="p-2 tabular-nums">
                                  {row.renda != null ? row.renda : "—"}
                                </td>
                              </>
                            )}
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
                        );
                      })}
                    </tbody>
                  </table>
                </div>
                <p className="text-xs text-muted-foreground">
                  {validCount} válido{validCount === 1 ? "" : "s"} ·{" "}
                  {invalidRows.length} inválido
                  {invalidRows.length === 1 ? "" : "s"}
                  {invalidRows.length > 0 && !importEditingInvalids
                    ? " (não serão enviados se você ignorar)"
                    : ""}
                </p>
                <DialogFooter className="flex-col gap-2 sm:flex-row sm:justify-end">
                  <Button
                    type="button"
                    variant="outline"
                    disabled={importSaving}
                    onClick={() => setImportOpen(false)}
                  >
                    Cancelar
                  </Button>
                  {invalidRows.length > 0 && !importEditingInvalids ? (
                    <Button
                      type="button"
                      variant="outline"
                      disabled={importSaving}
                      onClick={() => setImportEditingInvalids(true)}
                    >
                      Editar inválidos
                    </Button>
                  ) : null}
                  <Button
                    type="button"
                    disabled={importSaving || validCount === 0}
                    onClick={() => void confirmImport()}
                  >
                    {importSaving && (
                      <Loader2 className="mr-1 h-4 w-4 animate-spin" />
                    )}
                    {importSaving && importProgresso
                      ? `Importando ${importProgresso.enviados} de ${importProgresso.total}`
                      : invalidRows.length > 0
                        ? `Ignorar inválidos e importar ${validCount}`
                        : `Importar ${validCount}`}
                  </Button>
                </DialogFooter>
              </>
            );
          })()}
        </DialogContent>
      </Dialog>

      {canDistribuir && (
        <LeadsDistribuirDialog
          open={distribuirOpen}
          onOpenChange={setDistribuirOpen}
          selectedLeadIds={[...selectedIds]}
          onDone={() => {
            setSelectedIds(new Set());
            void refresh();
          }}
        />
      )}
      <LeadReatribuirDialog
        lead={reassignLead}
        open={!!reassignLead}
        onOpenChange={(open) => {
          if (!open) setReassignLead(null);
        }}
        onReassigned={(next) => {
          applyLead(next);
          setDetailLead((cur) => (cur && cur.id === next.id ? next : cur));
        }}
      />
    </div>
  );
}
