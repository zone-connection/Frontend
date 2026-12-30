import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { PageHeader } from "@/components/app-shell";
import { ConverterLeadButton } from "@/components/converter-lead-button";
import {
  TornarClienteButton,
  TornarClienteDialog,
} from "@/components/tornar-cliente-button";
import { FiltrosPainel, FILTRO_CAMPO } from "@/components/filtros-painel";
import { FunilColumnShell } from "@/components/funil-column-shell";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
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
import { DocumentacoesLeadPanel } from "@/components/documentacoes-lead-panel";
import {
  brl,
  interessesAtivos,
  rendaExibicao,
  rendaParaTotal,
  vgvVendaExibicao,
  vgvVendaLead,
  isLeadCarteiraPropria,
  type AnaliseStatus,
  type Lead,
  type StageId,
} from "@/lib/crm-types";
import {
  FUNIL_PERIODO_OPTIONS,
  FUNIL_PERIODO_RECORTE_LABEL,
  currentYearMonth,
  isRecorteFunilPeriodo,
  leadNoPeriodoFunil,
  listRecorteFunilOptions,
  periodoFunilAtivo,
  periodoFunilVazio,
  resolveFunilPeriodo,
  snapYearMonth,
  type FunilPeriodo,
} from "@/lib/funil-periodo";
import { getSession } from "@/lib/auth";
import { getAdminVerClientesCorretor } from "@/lib/clientes-nav-prefs";
import {
  canAccessRoute,
  canReassignLead as roleCanReassignLead,
  canViewTeamData,
  canWriteTriagem as roleCanWriteTriagem,
  isCorretorLike,
  isLeadInAtrasoScope,
} from "@/lib/permissions";
import { contratoTemplatesForRole } from "@/lib/contratos-templates";
import { useLiveLeads } from "@/lib/leads-store";
import { EmpreendimentosInteresseChips } from "@/components/empreendimentos-interesse-panel";
import { useCatalog } from "@/lib/catalog-store";
import {
  LeadFunilAlerta,
  leadMonitoramentoCardClass,
} from "@/components/lead-funil-alerta";
import {
  MONITORAMENTO_FILTRO_OPTIONS,
  applyInatividadeThreshold,
  formatPrazoUnidade,
  isEtapaMonitoramentoTerminal,
  type MonitoramentoFiltro,
} from "@/lib/lead-monitoramento";
import {
  etapasDoFunilParaAtraso,
  isStatusAprovadoLead,
  leadSaiDoAtraso,
} from "@/lib/lead-atraso";
import { MeuLeadBadge } from "@/components/meu-lead-badge";
import { LeadDetalheDialog } from "@/components/lead-detalhe-dialog";
import { LeadOrigemLiberacaoBadge, LeadRoletaBadge } from "@/components/lead-origem-liberacao-badge";
import { LeadReatribuirDialog } from "@/components/lead-reatribuir-dialog";
import { LostMotivoFields } from "@/components/lost-motivo-fields";
import {
  ANALISE_STATUS_LABEL,
  analiseBadgeClass,
  shouldShowAnaliseStatus,
} from "@/lib/analise-status";
import { leadPodeRedistribuir } from "@/lib/documentacao-status";
import { DocStatusFunilTags } from "@/components/doc-status1-funil-tag";
import { ApiError } from "@/lib/api";
import {
  FormDialogActions,
  FormDialogBody,
  FormDialogShell,
  FormSection,
  DetailField,
} from "@/components/form-dialog";
import { fetchConstrutoras, type Construtora } from "@/lib/construtoras-api";
import { fetchCaptacaoImoveis, type Imovel } from "@/lib/captacao-api";
import {
  createEmpreendimento,
  fetchEmpreendimentos,
  type Empreendimento,
} from "@/lib/empreendimentos-api";
import { fetchEquipes, type Equipe } from "@/lib/equipes-api";
import { leadVisivelNoFunilEmUso } from "@/lib/funil-lead-visibilidade";
import { fetchFunilAtivo, recoverFunilEtapas, type Funil } from "@/lib/funis-api";
import { createTriagemEvent } from "@/lib/triagem-api";
import { TriagemFunilDialog } from "@/components/triagem-funil-dialog";
import { PropostaCadastroDialog } from "@/components/propostas-page";
import {
  CompromissoCampos,
  compromissoInicial,
  criarCompromisso,
  LeadAtividadeDialog,
  validarCompromisso,
  type CompromissoRascunho,
  type LeadAtividadePrompt,
} from "@/components/lead-atividade-dialog";
import { fetchLeadById, mapApiLead } from "@/lib/leads-api";
import {
  createProposta,
  fetchPropostas,
  updateProposta,
  type Proposta,
} from "@/lib/propostas-api";
import { useTenantTheme } from "@/lib/tenant-theme";
import {
  assumirAnalise,
  fetchAnalises,
  updateAnalise,
  type Analise,
} from "@/lib/analise-api";
import {
  abrirFichaGuiada,
  createDocumentacao,
  fetchDocumentacaoCorretores,
  fetchDocumentacoes,
  updateDocumentacao,
  type Documentacao,
  type DocumentacaoCorretor,
} from "@/lib/documentacao-api";
import {
  participantesParaApi,
  validarParticipantesForm,
  VendaParticipantesFields,
  type ParticipanteVendaForm,
} from "@/components/venda-participantes-fields";
import {
  nextCatalogColor,
} from "@/lib/catalog-colors";
import {
  formatMoneyInput,
  maskMoneyInput,
  parseOptionalMoneyInput,
} from "@/lib/money-input";
import {
  Clock,
  User,
  CircleUser,
  Banknote,
  Phone,
  ChevronLeft,
  ChevronRight,
  CalendarClock,
  CalendarDays,
  Bot,
  ClipboardList,
  UserRoundCog,
  UserRoundPlus,
  Loader2,
  Plus,
  Check,
  ChevronsUpDown,
  Briefcase,
  LifeBuoy,
  Users,
  Settings,
  Home,
  MoreHorizontal,
  ArrowRight,
  FileText,
  Trash2,
  Upload,
} from "lucide-react";
import { SkeletonKanban } from "@/components/skeletons";
import { useDeferredLoading } from "@/hooks/use-deferred-loading";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { toast } from "sonner";
import { FaWhatsapp } from "react-icons/fa";
import { cn } from "@/lib/utils";
import { getWhatsAppUrl } from "@/lib/env";
import { phoneDigits, whatsAppDigits } from "@/lib/phone";
import { celebrateAfterDocumentacao } from "@/lib/celebrations";
import {
  isStatusAprovadoDoc,
  isStatusVendido,
  pickCatalogLabel,
} from "@/lib/documentacao-status";
import { leadEntraNoFunil } from "@/lib/funil-tipo-filtro";
import { BRAND_GRADIENT_STYLE } from "@/lib/brand-gradient";

/** Slug legado (fallback se o funil não tiver papel configurado). */
const LOST_STAGE_SLUG_FALLBACK = "perdido";
/** Coluna virtual: leads cujo stage não existe no funil ativo. */
const FORA_DO_FUNIL_STAGE = "__fora_do_funil__";

function stageKey(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

function leadMatchesStage(
  leadStage: string,
  columnId: string,
  exactIds: Set<string>,
) {
  if (leadStage === columnId) return true;
  if (exactIds.has(leadStage)) return false;
  return stageKey(leadStage) === stageKey(columnId);
}
const MAX_HISTORICO_TEXTO = 400;

const HISTORICO_TIPOS = [
  {
    id: "visita",
    label: "Visita",
    hint: "Imóvel ou plantão",
    placeholder: "O que o cliente viu, o que gostou e o próximo passo…",
    icon: Home,
  },
  {
    id: "ligacao",
    label: "Ligação",
    hint: "Contato por telefone",
    placeholder: "O que foi falado na ligação e o que ficou combinado…",
    icon: Phone,
  },
  {
    id: "reuniao",
    label: "Reunião",
    hint: "Encontro com o cliente",
    placeholder: "Pauta da reunião, decisões e o que falta resolver…",
    icon: Users,
  },
  {
    id: "outro",
    label: "Outro",
    hint: "WhatsApp, e-mail ou nota",
    placeholder: "Descreva o contato ou a observação deste atendimento…",
    icon: MoreHorizontal,
  },
] as const;

type HistoricoTipoId = (typeof HISTORICO_TIPOS)[number]["id"];

function HistoricoRegistroForm({
  value,
  onChange,
  texto,
  onTextoChange,
  textoId,
  disabled,
  leadNome,
  deEtapa,
  paraEtapa,
  permitirCompromisso,
  marcarCompromisso,
  onMarcarCompromisso,
  compromisso,
  onCompromisso,
  compromissoId,
}: {
  value: HistoricoTipoId | null;
  onChange: (value: HistoricoTipoId) => void;
  texto: string;
  onTextoChange: (value: string) => void;
  textoId: string;
  disabled?: boolean;
  leadNome?: string;
  deEtapa?: string;
  paraEtapa?: string;
  permitirCompromisso?: boolean;
  marcarCompromisso: boolean;
  onMarcarCompromisso: (ativo: boolean) => void;
  compromisso: CompromissoRascunho | null;
  onCompromisso: (next: CompromissoRascunho) => void;
  compromissoId: string;
}) {
  const selecionado = HISTORICO_TIPOS.find((tipo) => tipo.id === value);
  return (
    <div className="space-y-4">
      {deEtapa && paraEtapa ? (
        <div className="rounded-2xl border border-border/80 bg-muted/40 px-3 py-2.5">
          <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
            Mudança de etapa
          </p>
          <div className="mt-1 flex flex-wrap items-center gap-2 text-sm">
            <span className="font-medium text-foreground">{leadNome}</span>
            <span className="rounded-full bg-background px-2 py-0.5 text-xs text-muted-foreground ring-1 ring-border">
              {deEtapa}
            </span>
            <ArrowRight className="h-3.5 w-3.5 text-muted-foreground" />
            <span className="rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">
              {paraEtapa}
            </span>
          </div>
        </div>
      ) : leadNome ? (
        <div className="rounded-2xl border border-border/80 bg-muted/40 px-3 py-2.5">
          <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
            Cliente
          </p>
          <p className="mt-0.5 text-sm font-medium text-foreground">{leadNome}</p>
          <p className="text-xs text-muted-foreground">
            A etapa do funil permanece a mesma.
          </p>
        </div>
      ) : null}

      <div className="space-y-2">
        <Label>Como foi o contato</Label>
        <div className="grid grid-cols-2 gap-2">
          {HISTORICO_TIPOS.map((tipo) => {
            const selected = value === tipo.id;
            const Icon = tipo.icon;
            return (
              <button
                key={tipo.id}
                type="button"
                disabled={disabled}
                onClick={() => {
                  onChange(tipo.id);
                  if (marcarCompromisso && compromisso && leadNome) {
                    const padroes = HISTORICO_TIPOS.map((item) =>
                      item.id === "visita"
                        ? `Visita ${leadNome}`
                        : item.id === "ligacao"
                          ? `Ligação ${leadNome}`
                          : item.id === "reuniao"
                            ? `Reunião ${leadNome}`
                            : `Atividade ${leadNome}`,
                    );
                    if (
                      !compromisso.titulo.trim() ||
                      padroes.includes(compromisso.titulo)
                    ) {
                      onCompromisso({
                        ...compromisso,
                        titulo:
                          tipo.id === "visita"
                            ? `Visita ${leadNome}`
                            : tipo.id === "ligacao"
                              ? `Ligação ${leadNome}`
                              : tipo.id === "reuniao"
                                ? `Reunião ${leadNome}`
                                : `Atividade ${leadNome}`,
                      });
                    }
                  }
                }}
                className={cn(
                  "flex items-start gap-3 rounded-2xl border px-3 py-3 text-left transition-colors",
                  selected
                    ? "border-primary bg-primary/10 shadow-sm"
                    : "border-border bg-background hover:border-primary/30 hover:bg-muted/40",
                )}
              >
                <span
                  className={cn(
                    "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl",
                    selected
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted text-muted-foreground",
                  )}
                >
                  <Icon className="h-4 w-4" />
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-medium text-foreground">
                    {tipo.label}
                  </span>
                  <span className="block text-xs text-muted-foreground">
                    {tipo.hint}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <Label htmlFor={textoId}>Relato</Label>
          <span className="text-xs text-muted-foreground">
            {texto.length}/{MAX_HISTORICO_TEXTO}
          </span>
        </div>
        <Textarea
          id={textoId}
          value={texto}
          onChange={(e) => onTextoChange(e.target.value)}
          placeholder={
            selecionado?.placeholder ??
            "Escolha o tipo e descreva o que aconteceu…"
          }
          maxLength={MAX_HISTORICO_TEXTO}
          rows={5}
          disabled={disabled}
          className="min-h-28 resize-none rounded-2xl"
        />
      </div>

      {permitirCompromisso ? (
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-3 rounded-2xl border border-border/80 px-3 py-3">
            <div className="min-w-0">
              <Label htmlFor={`${compromissoId}-switch`} className="text-sm">
                Marcar compromisso
              </Label>
              <p className="text-xs text-muted-foreground">
                Agenda este contato na mesma hora, com o tipo escolhido acima.
              </p>
            </div>
            <Switch
              id={`${compromissoId}-switch`}
              checked={marcarCompromisso}
              disabled={disabled || !value}
              onCheckedChange={(ativo) => {
                onMarcarCompromisso(ativo);
                if (ativo && value && leadNome && !compromisso) {
                  onCompromisso(compromissoInicial(value, leadNome));
                }
              }}
            />
          </div>
          {marcarCompromisso && compromisso && value ? (
            <CompromissoCampos
              tipo={value}
              value={compromisso}
              onChange={onCompromisso}
              disabled={disabled}
              idPrefix={compromissoId}
            />
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

/** Largura da coluna (w-72) + gap (gap-3) — um passo de scroll. */
const COLUMN_STEP_PX = 288 + 12;
/** Cards visíveis por coluna; cada clique em “Carregar mais” acrescenta este lote. */
const FUNIL_CARDS_PER_COLUMN = 100;

const FUNIL_GRADIENT_BTN =
  "border-0 bg-transparent text-white shadow-sm hover:bg-transparent hover:brightness-110";
const FUNIL_GRADIENT_STYLE = BRAND_GRADIENT_STYLE;
const FUNIL_FILTER =
  "h-9 w-auto min-w-0 max-w-64 gap-2 rounded-full border-border/80 bg-card px-3 text-sm font-medium text-foreground shadow-sm hover:border-primary/40 hover:bg-card [&>span]:line-clamp-none [&>span]:flex [&>span]:min-w-0 [&>span]:items-center";
const FUNIL_FILTER_ON = "border-primary/50 bg-primary/10 text-primary";

function rotuloProposta(item: Proposta) {
  const cliente = item.lead?.nome?.trim() || item.clienteNome?.trim() || "Sem cliente";
  const empreendimento = item.empreendimento?.nome?.trim() || "Sem empreendimento";
  const construtora = item.construtora?.nome?.trim() || "Sem construtora";
  return `${cliente} · ${empreendimento} · ${construtora}`;
}

export const Route = createFileRoute("/_app/funil")({
  validateSearch: (search: Record<string, unknown>) => ({
    lead: typeof search.lead === "string" ? search.lead : undefined,
  }),
  head: () => ({ meta: [{ title: "Funil de Vendas — Zone Connection" }] }),
  component: Funil,
});

function Funil() {
  const { lead } = Route.useSearch();
  return <ComercialFunilBoard tipoFiltro="lead" openLeadId={lead} />;
}

export type ComercialFunilTipoFiltro = "lead" | "cliente";

export function ComercialFunilBoard({
  tipoFiltro = "lead",
  openLeadId,
}: {
  tipoFiltro?: ComercialFunilTipoFiltro;
  openLeadId?: string;
}) {
  const isClientesFunil = tipoFiltro === "cliente";
  const navigate = useNavigate();
  const user = getSession();
  const isSolo = user?.tenant?.plano === "solo";
  const canSeeTeam = user ? canViewTeamData(user.role) : false;
  const isCorretor = !canSeeTeam;
  const canWriteTriagem = roleCanWriteTriagem(user?.role);
  const { isModuleEnabled } = useTenantTheme();
  const canAgenda = isModuleEnabled("agenda");
  const isAdmin = user?.role === "admin" || user?.role === "super_admin";
  const canReassign = roleCanReassignLead(user?.role) && !isSolo;
  const isPlatformAdmin = user?.role === "super_admin";
  const isGerente = user?.role === "gerente";
  const divideFunilCarteira =
    !isSolo && (isGerente || user?.role === "admin");
  const isManager = canSeeTeam;
  const adminVeClientesCorretor = getAdminVerClientesCorretor();
  /** Solo e Super Admin não usam filtros de equipe/corretor. */
  const showTeamFilters =
    !isSolo &&
    !isPlatformAdmin &&
    (!isClientesFunil || adminVeClientesCorretor);
  const {
    leads: allLeads,
    assignees,
    updateLeadStage,
    markLeadLost,
    applyLead,
    loading,
    refresh: refreshLeads,
  } = useLiveLeads();
  const {
    funnelStages,
    loading: catalogLoading,
    colorByLabel,
    stageByPapel,
    applyFunnelEtapas,
    documentacaoStatus1,
    documentacaoStatus2,
    documentacaoFontes,
  } = useCatalog();
  const lostStageSlug = stageByPapel("perdido") ?? LOST_STAGE_SLUG_FALLBACK;

  function isLostStage(stage: StageId): boolean {
    const found = funnelStages.find((s) => s.id === stage);
    if (found?.papel === "perdido") return true;
    return stage === lostStageSlug || stage === LOST_STAGE_SLUG_FALLBACK;
  }

  const [equipes, setEquipes] = useState<Equipe[]>([]);
  const [funilAtivo, setFunilAtivo] = useState<Funil | null>(null);
  const [filterEquipeId, setFilterEquipeId] = useState("__all__");
  const [filterCorretorId, setFilterCorretorId] = useState("__all__");
  const [filterMeusLeads, setFilterMeusLeads] = useState(false);
  const [filterMonitoramento, setFilterMonitoramento] =
    useState<MonitoramentoFiltro>("todos");
  const [filterPeriodo, setFilterPeriodo] = useState(periodoFunilVazio);
  const [corretorFilterOpen, setCorretorFilterOpen] = useState(false);
  const [recoveringStages, setRecoveringStages] = useState(false);
  const fichaGuiada =
    getSession()?.tenant?.modules?.fichaAnaliseGuiada === true;
  const vendaDireta =
    getSession()?.tenant?.modules?.vendaDiretaFunil === true;
  const [propostasDiretas, setPropostasDiretas] = useState<Proposta[]>([]);
  const [propostaAlvo, setPropostaAlvo] = useState<{
    lead: Lead;
    stage: StageId;
  } | null>(null);
  const [negociacaoAlvo, setNegociacaoAlvo] = useState<{
    lead: Lead;
    stage: StageId;
  } | null>(null);
  const [negociacaoCriarProposta, setNegociacaoCriarProposta] = useState<
    boolean | null
  >(null);
  const [propostaDoFunil, setPropostaDoFunil] = useState<Lead | null>(null);
  const [negociacaoSaving, setNegociacaoSaving] = useState(false);
  const [propostaId, setPropostaId] = useState("");
  const [propostaPickerOpen, setPropostaPickerOpen] = useState(false);
  const [criarProposta, setCriarProposta] = useState(false);
  const [propostaValor, setPropostaValor] = useState("");
  const [vendaDiretaAlvo, setVendaDiretaAlvo] = useState<{
    lead: Lead;
    stage: StageId;
  } | null>(null);
  const [vendaDiretaEmpId, setVendaDiretaEmpId] = useState("");
  const [vendaDiretaData, setVendaDiretaData] = useState("");
  const [vendaSemProposta, setVendaSemProposta] = useState(false);
  const [fichaEntrada, setFichaEntrada] = useState<{
    lead: Lead;
    stage: StageId;
    comStatus?: boolean;
    perguntarProposta?: boolean;
  } | null>(null);
  const [fichaConstrutoraId, setFichaConstrutoraId] = useState("");
  const [fichaEmpreendimentoId, setFichaEmpreendimentoId] = useState("");
  const [fichaFonte, setFichaFonte] = useState("");
  const [fichaUsado, setFichaUsado] = useState(false);
  const [fichaSaving, setFichaSaving] = useState(false);
  const [construtoras, setConstrutoras] = useState<Construtora[]>([]);
  const [empreendimentos, setEmpreendimentos] = useState<Empreendimento[]>([]);
  const [imoveisCatalogo, setImoveisCatalogo] = useState<Imovel[]>([]);
  const [catalogoFichaPronto, setCatalogoFichaPronto] = useState(false);
  const [vendaConferencia, setVendaConferencia] = useState<{
    lead: Lead;
    stage: StageId;
    doc: Documentacao;
  } | null>(null);
  const [vendaVgv, setVendaVgv] = useState("");
  const [outraParteAtiva, setOutraParteAtiva] = useState(false);
  const [participantesVenda, setParticipantesVenda] = useState<
    ParticipanteVendaForm[]
  >([]);
  const [docCorretoresFunil, setDocCorretoresFunil] = useState<
    DocumentacaoCorretor[]
  >([]);
  const [vendaObs, setVendaObs] = useState("");
  const [vendaStatus1, setVendaStatus1] = useState("");
  const [vendaStatus2, setVendaStatus2] = useState("Vendido");
  const [vendaPropostas, setVendaPropostas] = useState<Proposta[]>([]);
  const [vendaPropostaId, setVendaPropostaId] = useState("");
  const [vendaExigirProposta, setVendaExigirProposta] = useState(false);
  const [criarPropostaVenda, setCriarPropostaVenda] = useState(false);
  const [escolhaVenda, setEscolhaVenda] = useState<{
    lead: Lead;
    stage: StageId;
    propostas: Proposta[];
  } | null>(null);
  const [statusEtapa, setStatusEtapa] = useState<{
    lead: Lead;
    stage: StageId;
    doc: Documentacao;
    perguntarProposta?: boolean;
  } | null>(null);
  const [statusEtapa1, setStatusEtapa1] = useState("");
  const [statusEtapa2, setStatusEtapa2] = useState("");
  const [visibleByStage, setVisibleByStage] = useState<Record<string, number>>(
    {},
  );

  function decorateLeadMonitoramento(lead: Lead): Lead {
    if (!funilAtivo || !lead.monitoramento) return lead;
    const papel = funnelStages.find((s) => s.id === lead.stage)?.papel;
    const foraDoAtraso = leadSaiDoAtraso({
      stage: lead.stage,
      etapas: etapasDoFunilParaAtraso(funilAtivo.etapas ?? []),
      aprovado: isStatusAprovadoLead(
        lead.documentacaoStatus1,
        lead.analise?.status,
      ),
      temAgendamento: (lead.agendamentos?.length ?? 0) > 0,
    });
    return {
      ...lead,
      monitoramento: applyInatividadeThreshold(
        lead.monitoramento,
        funilAtivo.inatividadeValor,
        funilAtivo.inatividadeUnidade,
        {
          terminal:
            funilAtivo.notificarAtraso === false ||
            foraDoAtraso ||
            isEtapaMonitoramentoTerminal(papel),
        },
      ),
    };
  }

  useEffect(() => {
    let cancelled = false;
    void refreshLeads({ silent: true });
    void fetchFunilAtivo("comercial")
      .then((funil) => {
        if (cancelled) return;
        setFunilAtivo(funil);
        applyFunnelEtapas(funil.etapas);
      })
      .catch(() => {
        if (!cancelled) setFunilAtivo(null);
      });
    return () => {
      cancelled = true;
    };
  }, [applyFunnelEtapas, refreshLeads]);

  useEffect(() => {
    void fetchDocumentacaoCorretores()
      .then(setDocCorretoresFunil)
      .catch(() => setDocCorretoresFunil([]));
  }, []);

  useEffect(() => {
    if (isSolo || isPlatformAdmin || (user?.role !== "admin" && !isGerente))
      return;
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
  }, [isAdmin, isGerente, isSolo, isPlatformAdmin, user?.role]);

  const corretorOptions = useMemo(() => {
    let list = assignees.filter((a) => !a.role || isCorretorLike(a.role));
    if (
      isAdmin &&
      filterEquipeId !== "__all__" &&
      filterEquipeId !== "__none__"
    ) {
      const eq = equipes.find((e) => e.id === filterEquipeId);
      if (eq) {
        const memberIds = new Set(eq.membros.map((m) => m.id));
        list = list.filter((a) => memberIds.has(a.id));
      }
    }
    return [...list].sort((a, b) =>
      a.name.localeCompare(b.name, "pt-BR"),
    );
  }, [assignees, equipes, filterEquipeId, isAdmin]);

  const selectedCorretorLabel =
    filterCorretorId === "__all__"
      ? "Todos os corretores"
      : filterCorretorId === "__none__"
        ? "Sem corretor"
        : (corretorOptions.find((c) => c.id === filterCorretorId)?.name ??
          "Corretor");

  const recortePeriodoOptions = useMemo(
    () =>
      isRecorteFunilPeriodo(filterPeriodo.periodo)
        ? listRecorteFunilOptions(
            filterPeriodo.periodo,
            allLeads.map((lead) => lead.createdAt ?? lead.updatedAtIso),
          )
        : [],
    [allLeads, filterPeriodo.periodo],
  );

  const intervaloPeriodo = useMemo(
    () => resolveFunilPeriodo(filterPeriodo),
    [filterPeriodo],
  );

  const teamScope = useMemo(() => {
    const memberIds = new Set<string>();
    const equipeIds = new Set<string>();
    if (user) memberIds.add(user.id);
    if (isGerente && user) {
      for (const eq of equipes) {
        if (eq.gerenteId !== user.id) continue;
        equipeIds.add(eq.id);
        for (const m of eq.membros) memberIds.add(m.id);
      }
      // Enquanto as equipes não carregam, usa o escopo já filtrado dos assignees.
      if (equipeIds.size === 0) {
        for (const a of assignees) memberIds.add(a.id);
      }
    } else {
      for (const a of assignees) memberIds.add(a.id);
    }
    return { memberIds, equipeIds };
  }, [assignees, equipes, isGerente, user]);

  const leads = useMemo(() => {
    const etapaInicialId =
      funnelStages.find((stage) => stage.papel === "inicial")?.id ?? null;
    let list = allLeads.filter((l) => {
      if (l.baseFria) return false;
      if (
        l.stage === lostStageSlug ||
        l.stage === LOST_STAGE_SLUG_FALLBACK ||
        funnelStages.find((s) => s.id === l.stage)?.papel === "perdido"
      ) {
        return false;
      }
      const aprovadoNaEntrada =
        etapaInicialId != null &&
        l.stage === etapaInicialId &&
        (l.analise?.status === "aprovado" ||
          isStatusAprovadoDoc(l.documentacaoStatus1));
      return leadEntraNoFunil({
        tipo: l.tipo,
        tipoFiltro,
        isClientesFunil,
        adminVeClientesCorretor,
        aprovadoNaEntrada,
      });
    });

    // Clientes = carteira pessoal, salvo admin com opção de ver corretores.
    if (isClientesFunil && user && !adminVeClientesCorretor) {
      list = list.filter(
        (l) => l.corretorId === user.id || l.corretor === user.name,
      );
    } else if (!isClientesFunil && user) {
      list = list.filter((l) => isLeadInAtrasoScope(user, l, teamScope));
    }

    if (funilAtivo) {
      list = list.filter((l) =>
        leadVisivelNoFunilEmUso(l.funilId, funilAtivo.id),
      );
      list = list.map((l) => decorateLeadMonitoramento(l));
    }

    if ((!isClientesFunil || adminVeClientesCorretor) && isAdmin && filterEquipeId !== "__all__") {
      if (filterEquipeId === "__none__") {
        list = list.filter((l) => !l.equipeId);
      } else {
        list = list.filter((l) => l.equipeId === filterEquipeId);
      }
    }

    if ((!isClientesFunil || adminVeClientesCorretor) && isManager && filterCorretorId !== "__all__") {
      if (filterCorretorId === "__none__") {
        list = list.filter((l) => !l.corretorId);
      } else {
        list = list.filter((l) => l.corretorId === filterCorretorId);
      }
    }

    if (!isClientesFunil && divideFunilCarteira && filterMeusLeads && user) {
      list = list.filter((l) => isLeadCarteiraPropria(l, user.id));
    }

    if (intervaloPeriodo) {
      list = list.filter((l) =>
        leadNoPeriodoFunil(l.createdAt, l.updatedAtIso, intervaloPeriodo),
      );
    }

    if (filterMonitoramento !== "todos") {
      list = list.filter((l) => {
        const mon = l.monitoramento;
        if (!mon) return false;
        if (filterMonitoramento === "sem_movimentacao") {
          return mon.problemas.some((p) => p.tipo === "sem_movimentacao");
        }
        if (filterMonitoramento === "em_atraso") {
          return mon.problemas.some(
            (p) =>
              p.tipo === "prazo_ultrapassado" || p.tipo === "tarefa_atrasada",
          );
        }
        if (filterMonitoramento === "proximo_vencimento") {
          return mon.problemas.some((p) => p.tipo === "prazo_proximo");
        }
        return (
          Boolean(mon.prazoDueAt) &&
          mon.visual === "none" &&
          !mon.problemas.some((p) => p.tipo === "prazo_ultrapassado")
        );
      });
    }

    return list;
  }, [
    allLeads,
    funnelStages,
    lostStageSlug,
    filterCorretorId,
    filterEquipeId,
    filterMeusLeads,
    filterMonitoramento,
    intervaloPeriodo,
    funilAtivo,
    isAdmin,
    isClientesFunil,
    adminVeClientesCorretor,
    divideFunilCarteira,
    isGerente,
    isManager,
    teamScope,
    tipoFiltro,
    user,
  ]);

  const showKanbanSkeleton = useDeferredLoading(
    catalogLoading || (loading && leads.length === 0),
  );

  const funnelStageIds = useMemo(
    () => new Set(funnelStages.map((s) => s.id)),
    [funnelStages],
  );
  const orphanLeads = useMemo(
    () =>
      leads.filter(
        (l) =>
          !funnelStages.some((s) =>
            leadMatchesStage(l.stage, s.id, funnelStageIds),
          ),
      ),
    [leads, funnelStages, funnelStageIds],
  );
  const boardStages = useMemo(() => {
    if (orphanLeads.length === 0) return funnelStages;
    return [
      {
        id: FORA_DO_FUNIL_STAGE,
        name: "Funil anterior",
        color: "bg-amber-100 text-amber-800",
        papel: null,
      },
      ...funnelStages,
    ];
  }, [funnelStages, orphanLeads.length]);

  const [detailLead, setDetailLead] = useState<Lead | null>(null);
  const [reassignLead, setReassignLead] = useState<Lead | null>(null);
  const didDrag = useRef(false);
  const dismissedOpenLeadId = useRef<string | null>(null);

  useEffect(() => {
    if (!openLeadId) return;
    if (dismissedOpenLeadId.current === openLeadId) return;
    let cancelled = false;

    async function openFromSearch(id: string) {
      const cached = allLeads.find((l) => l.id === id);
      if (cached) {
        if (cancelled) return;
        dismissedOpenLeadId.current = null;
        setDetailLead(decorateLeadMonitoramento(cached));
        return;
      }
      try {
        const found = mapApiLead(await fetchLeadById(id));
        if (cancelled) return;
        applyLead(found);
        dismissedOpenLeadId.current = null;
        setDetailLead(decorateLeadMonitoramento(found));
      } catch {
        /* o quadro continua carregando mesmo se a ficha falhar */
      }
    }

    void openFromSearch(openLeadId);
    return () => {
      cancelled = true;
    };
  }, [openLeadId, applyLead]);

  useEffect(() => {
    if (!detailLead?.monitoramento || !funilAtivo) return;
    setDetailLead((cur) => (cur ? decorateLeadMonitoramento(cur) : cur));
  }, [funilAtivo]);
  const boardRef = useRef<HTMLDivElement>(null);
  const [boardEl, setBoardEl] = useState<HTMLDivElement | null>(null);
  const bindBoardRef = useCallback((node: HTMLDivElement | null) => {
    boardRef.current = node;
    setBoardEl(node);
  }, []);
  const dragOverlayRef = useRef<HTMLDivElement>(null);
  const dragSession = useRef<{
    leadId: string;
    pointerId: number;
    startX: number;
    startY: number;
    lastX: number;
    lastY: number;
    offsetX: number;
    offsetY: number;
    width: number;
    activated: boolean;
    sourceEl: HTMLElement | null;
    longPressTimer: ReturnType<typeof setTimeout> | null;
    onMove: ((e: PointerEvent) => void) | null;
    onUp: ((e: PointerEvent) => void) | null;
  } | null>(null);
  const columnRectsRef = useRef<
    Array<{ id: StageId; left: number; right: number; top: number; bottom: number }>
  >([]);
  const boardRectRef = useRef<{ left: number; right: number } | null>(null);
  const activeDropStageRef = useRef<StageId | null>(null);
  const dragMoveRafRef = useRef<number | null>(null);
  const panSession = useRef<{
    pointerId: number;
    startX: number;
    startScroll: number;
    moved: boolean;
    onMove: ((e: PointerEvent) => void) | null;
    onUp: ((e: PointerEvent) => void) | null;
  } | null>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  // Fluxo de perda ao soltar o card na coluna "Perdido".
  const [lostTarget, setLostTarget] = useState<Lead | null>(null);
  const [arquivosLead, setArquivosLead] = useState<Lead | null>(null);
  const [contratoLead, setContratoLead] = useState<Lead | null>(null);
  const [clienteLead, setClienteLead] = useState<Lead | null>(null);
  const clienteNoMenu = user?.role === "admin";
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
  const [lostMotivo, setLostMotivo] = useState("");
  const [lostMotivoOutro, setLostMotivoOutro] = useState("");

  /** Após mudar etapa (só corretor): formulário para registrar histórico. */
  const [triagemPrompt, setTriagemPrompt] = useState<{
    leadId: string;
    leadNome: string;
    stage: StageId;
    stageName: string;
    fromStage: StageId;
    fromStageName: string;
  } | null>(null);
  const [triagemTexto, setTriagemTexto] = useState("");
  const [triagemTipo, setTriagemTipo] = useState<
    "visita" | "ligacao" | "reuniao" | "outro" | null
  >(null);
  const [manualTriagemTipo, setManualTriagemTipo] = useState<
    "visita" | "ligacao" | "reuniao" | "outro" | null
  >(null);
  const [triagemSaving, setTriagemSaving] = useState(false);
  const [triagemCompromissoOn, setTriagemCompromissoOn] = useState(false);
  const [triagemCompromisso, setTriagemCompromisso] =
    useState<CompromissoRascunho | null>(null);
  const [manualCompromissoOn, setManualCompromissoOn] = useState(false);
  const [manualCompromisso, setManualCompromisso] =
    useState<CompromissoRascunho | null>(null);
  const triagemFinalizedRef = useRef(false);
  const [atividadePrompt, setAtividadePrompt] =
    useState<LeadAtividadePrompt | null>(null);

  /** Consulta a triagem sem sair do quadro. */
  const [triagemLead, setTriagemLead] = useState<Lead | null>(null);

  /** Relato sem mudar etapa (só corretor), a partir dos detalhes do card. */
  const [manualTriagem, setManualTriagem] = useState<{
    leadId: string;
    leadNome: string;
    stage: StageId;
    stageName: string;
  } | null>(null);
  const [manualTriagemTexto, setManualTriagemTexto] = useState("");
  const [manualTriagemSaving, setManualTriagemSaving] = useState(false);

  function afterStageAdvanced(lead: Lead, stage: StageId) {
    if (canWriteTriagem) offerTriagemHistory(lead, stage);
  }

  function cancelStageFollowUps() {
    closeTriagemPrompt();
  }

  function offerTriagemHistory(lead: Lead, stage: StageId) {
    if (!canWriteTriagem) return;
    const stageName = funnelStages.find((s) => s.id === stage)?.name ?? stage;
    const fromStageName =
      funnelStages.find((s) => s.id === lead.stage)?.name ?? lead.stage;
    triagemFinalizedRef.current = false;
    setTriagemTexto("");
    setTriagemTipo(null);
    setTriagemCompromissoOn(false);
    setTriagemCompromisso(null);
    setTriagemPrompt({
      leadId: lead.id,
      leadNome: lead.nome,
      stage,
      stageName,
      fromStage: lead.stage,
      fromStageName,
    });
  }

  function closeTriagemPrompt() {
    setTriagemPrompt(null);
    setTriagemTexto("");
    setTriagemTipo(null);
    setTriagemCompromissoOn(false);
    setTriagemCompromisso(null);
    setTriagemSaving(false);
  }

  async function registerFunilTriagem(texto: string, automatico = false) {
    if (!triagemPrompt || triagemFinalizedRef.current) return;
    triagemFinalizedRef.current = true;
    setTriagemSaving(true);
    try {
      await createTriagemEvent({
        leadId: triagemPrompt.leadId,
        texto,
        origem: "funil",
        tipo: automatico ? undefined : triagemTipo ?? undefined,
        stage: triagemPrompt.stage,
        stageAnterior: triagemPrompt.fromStage,
        automatico,
      });
      let compromissoFalhou = false;
      if (
        !automatico &&
        triagemCompromissoOn &&
        triagemCompromisso &&
        triagemTipo
      ) {
        try {
          await criarCompromisso({
            leadId: triagemPrompt.leadId,
            leadNome: triagemPrompt.leadNome,
            tipo: triagemTipo,
            stage: triagemPrompt.stage,
            stageName: triagemPrompt.stageName,
            observacoes: texto,
            rascunho: triagemCompromisso,
          });
        } catch (err) {
          compromissoFalhou = true;
          toast.error(
            err instanceof ApiError
              ? err.message
              : "O histórico foi salvo, mas o compromisso não.",
          );
        }
      }
      if (!compromissoFalhou) {
        toast.success(
          !automatico && triagemCompromissoOn
            ? "Histórico e compromisso registrados."
            : "Histórico registrado na Triagem.",
        );
      }
      closeTriagemPrompt();
      void refreshLeads({ silent: true });
    } catch (err) {
      triagemFinalizedRef.current = false;
      toast.error(
        err instanceof ApiError
          ? err.message
          : "Não foi possível salvar o histórico.",
      );
    } finally {
      setTriagemSaving(false);
    }
  }

  async function skipTriagemHistory() {
    if (!triagemPrompt || triagemSaving || triagemFinalizedRef.current) return;
    const texto = `Etapa avançada de "${triagemPrompt.fromStageName}" para "${triagemPrompt.stageName}".`;
    await registerFunilTriagem(texto, true);
  }

  function openManualTriagem(lead: Lead) {
    if (!canWriteTriagem) return;
    setManualTriagemTexto("");
    setManualTriagemTipo(null);
    setManualCompromissoOn(false);
    setManualCompromisso(null);
    setManualTriagem({
      leadId: lead.id,
      leadNome: lead.nome,
      stage: lead.stage,
      stageName:
        funnelStages.find((s) => s.id === lead.stage)?.name ?? lead.stage,
    });
  }

  function closeManualTriagem() {
    setManualTriagem(null);
    setManualTriagemTexto("");
    setManualTriagemTipo(null);
    setManualCompromissoOn(false);
    setManualCompromisso(null);
    setManualTriagemSaving(false);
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
      const mapped = mapApiLead(await fetchLeadById(leadId));
      const next = decorateLeadMonitoramento(mapped);
      applyLead(next);
      setDetailLead((cur) => (cur?.id === leadId ? next : cur));
    } catch {
      void refreshLeads({ silent: true });
    }
  }

  async function saveManualTriagem() {
    if (!manualTriagem) return;
    const texto = manualTriagemTexto.trim();
    if (!manualTriagemTipo) {
      toast.error("Escolha se foi visita, ligação, reunião ou outro.");
      return;
    }
    if (!texto) {
      toast.error("Escreva o relato do histórico.");
      return;
    }
    if (texto.length > MAX_HISTORICO_TEXTO) {
      toast.error(
        `O relato deve ter no máximo ${MAX_HISTORICO_TEXTO} caracteres.`,
      );
      return;
    }
    if (manualCompromissoOn) {
      const erro = manualCompromisso
        ? validarCompromisso(manualTriagemTipo, manualCompromisso)
        : "Informe o compromisso.";
      if (erro) {
        toast.error(erro);
        return;
      }
    }
    setManualTriagemSaving(true);
    try {
      await createTriagemEvent({
        leadId: manualTriagem.leadId,
        texto,
        origem: "manual",
        tipo: manualTriagemTipo,
      });
      if (manualCompromissoOn && manualCompromisso) {
        await criarCompromisso({
          leadId: manualTriagem.leadId,
          leadNome: manualTriagem.leadNome,
          tipo: manualTriagemTipo,
          stage: manualTriagem.stage,
          stageName: manualTriagem.stageName,
          observacoes: texto,
          rascunho: manualCompromisso,
        });
        toast.success("Histórico e compromisso registrados.");
      } else {
        toast.success("Histórico registrado (etapa mantida).");
      }
      closeManualTriagem();
      void refreshLeads({ silent: true });
    } catch (err) {
      toast.error(
        err instanceof ApiError
          ? err.message
          : "Não foi possível salvar o histórico.",
      );
    } finally {
      setManualTriagemSaving(false);
    }
  }

  async function saveTriagemHistory() {
    if (!triagemPrompt) return;
    const texto = triagemTexto.trim();
    if (!triagemTipo) {
      toast.error("Escolha se foi visita, ligação, reunião ou outro.");
      return;
    }
    if (!texto) {
      toast.error("Escreva o relato do histórico ou pule esta etapa.");
      return;
    }
    if (texto.length > MAX_HISTORICO_TEXTO) {
      toast.error(
        `O relato deve ter no máximo ${MAX_HISTORICO_TEXTO} caracteres.`,
      );
      return;
    }
    if (triagemCompromissoOn) {
      const erro = triagemCompromisso
        ? validarCompromisso(triagemTipo, triagemCompromisso)
        : "Informe o compromisso.";
      if (erro) {
        toast.error(erro);
        return;
      }
    }
    await registerFunilTriagem(texto);
  }

  const updateScrollButtons = useCallback(() => {
    const el = boardRef.current;
    if (!el) {
      setCanScrollLeft(false);
      setCanScrollRight(false);
      return;
    }
    const max = el.scrollWidth - el.clientWidth;
    setCanScrollLeft(el.scrollLeft > 2);
    setCanScrollRight(el.scrollLeft < max - 2);
  }, []);

  useEffect(() => {
    const el = boardEl;
    if (!el) {
      setCanScrollLeft(false);
      setCanScrollRight(false);
      return;
    }
    updateScrollButtons();
    el.addEventListener("scroll", updateScrollButtons, { passive: true });
    const ro = new ResizeObserver(updateScrollButtons);
    ro.observe(el);
    return () => {
      el.removeEventListener("scroll", updateScrollButtons);
      ro.disconnect();
    };
  }, [
    boardEl,
    updateScrollButtons,
    boardStages.length,
    loading,
    catalogLoading,
  ]);

  useEffect(() => {
    const el = boardEl;
    if (!el) return;

    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    const findScroller = () => {
      let parent: HTMLElement | null = el.parentElement;
      while (parent) {
        const overflowY = window.getComputedStyle(parent).overflowY;
        if (
          (overflowY === "auto" || overflowY === "scroll") &&
          parent.scrollHeight > parent.clientHeight + 1
        ) {
          return parent;
        }
        parent = parent.parentElement;
      }
      return null;
    };

    let scroller = findScroller();
    let target = scroller ? scroller.scrollTop : window.scrollY;
    let pending = 0;
    let frame = 0;
    let smoothing = false;

    const readScroll = () => (scroller ? scroller.scrollTop : window.scrollY);
    const writeScroll = (value: number) => {
      if (scroller) scroller.scrollTop = value;
      else window.scrollTo(0, value);
    };
    const maxScroll = () =>
      scroller
        ? Math.max(0, scroller.scrollHeight - scroller.clientHeight)
        : Math.max(
            0,
            document.documentElement.scrollHeight - window.innerHeight,
          );
    const clampScroll = (value: number) =>
      Math.min(maxScroll(), Math.max(0, value));

    const tick = () => {
      if (smoothing) {
        const current = readScroll();
        const diff = target - current;
        if (Math.abs(diff) < 0.6) {
          writeScroll(target);
          frame = 0;
          smoothing = false;
          return;
        }
        writeScroll(current + diff * 0.38);
        frame = requestAnimationFrame(tick);
        return;
      }

      const delta = pending;
      pending = 0;
      frame = 0;
      if (delta !== 0) writeScroll(clampScroll(readScroll() + delta));
    };

    const onWheel = (event: WheelEvent) => {
      if (dragSession.current?.activated || panSession.current?.moved) return;
      if (event.shiftKey) return;

      const absX = Math.abs(event.deltaX);
      const absY = Math.abs(event.deltaY);
      // Touchpad lateral continua rolando o funil na horizontal.
      if (absX > absY) return;
      if (event.deltaY === 0) return;

      // A roda vertical sobe e desce os leads. Sem isso, o overflow-x
      // do quadro transforma a rolagem do mouse em movimento lateral.
      const delta =
        event.deltaMode === WheelEvent.DOM_DELTA_LINE
          ? event.deltaY * 16
          : event.deltaMode === WheelEvent.DOM_DELTA_PAGE
            ? event.deltaY * window.innerHeight
            : event.deltaY;

      event.preventDefault();
      if (!frame) scroller = findScroller();

      // O touchpad já manda deltas pequenos e contínuos. A roda do mouse
      // chega em saltos; aí a animação evita o tranco.
      const mouseNotch =
        event.deltaMode !== WheelEvent.DOM_DELTA_PIXEL || Math.abs(delta) >= 48;

      if (reduceMotion || !mouseNotch) {
        smoothing = false;
        pending += delta;
        if (!frame) frame = requestAnimationFrame(tick);
        return;
      }

      if (!smoothing) {
        target = readScroll() + pending;
        pending = 0;
        smoothing = true;
      }
      target = clampScroll(target + delta);
      if (!frame) frame = requestAnimationFrame(tick);
    };

    el.addEventListener("wheel", onWheel, { passive: false });
    return () => {
      el.removeEventListener("wheel", onWheel);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [boardEl]);

  function scrollBoard(direction: -1 | 1) {
    const el = boardRef.current;
    if (!el) return;
    const max = Math.max(0, el.scrollWidth - el.clientWidth);
    const next = Math.min(
      max,
      Math.max(0, el.scrollLeft + direction * COLUMN_STEP_PX),
    );
    el.scrollTo({ left: next, behavior: "smooth" });
    window.setTimeout(updateScrollButtons, 280);
  }

  useEffect(() => {
    return () => {
      const s = dragSession.current;
      if (s?.longPressTimer != null) clearTimeout(s.longPressTimer);
      if (s?.onMove) window.removeEventListener("pointermove", s.onMove);
      if (s?.onUp) {
        window.removeEventListener("pointerup", s.onUp);
        window.removeEventListener("pointercancel", s.onUp);
      }
      if (dragMoveRafRef.current != null) {
        cancelAnimationFrame(dragMoveRafRef.current);
        dragMoveRafRef.current = null;
      }
      document.body.classList.remove("funil-card-dragging");
      dragSession.current = null;
      const pan = panSession.current;
      if (pan?.onMove) window.removeEventListener("pointermove", pan.onMove);
      if (pan?.onUp) {
        window.removeEventListener("pointerup", pan.onUp);
        window.removeEventListener("pointercancel", pan.onUp);
      }
      document.body.classList.remove("funil-board-panning");
      panSession.current = null;
    };
  }, []);

  function stopBoardPan(pointerId: number) {
    const pan = panSession.current;
    if (!pan || pan.pointerId !== pointerId) return;
    if (pan.onMove) window.removeEventListener("pointermove", pan.onMove);
    if (pan.onUp) {
      window.removeEventListener("pointerup", pan.onUp);
      window.removeEventListener("pointercancel", pan.onUp);
    }
    panSession.current = null;
    document.body.classList.remove("funil-board-panning");
    boardRef.current?.classList.add("scroll-smooth");
    updateScrollButtons();
  }

  function onBoardPointerDown(e: React.PointerEvent<HTMLDivElement>) {
    if (e.pointerType !== "mouse" || e.button !== 0) return;
    if (dragSession.current || panSession.current) return;
    const board = e.currentTarget;
    if (board.scrollWidth <= board.clientWidth + 1) return;
    const rect = board.getBoundingClientRect();
    if (e.clientY > rect.top + board.clientHeight) return;
    const target = e.target as HTMLElement | null;
    if (
      target?.closest(
        "button, a, input, textarea, select, [data-lead-card], [role='button']",
      )
    ) {
      return;
    }

    const pointerId = e.pointerId;
    let panFrame = 0;
    let pendingX = e.clientX;
    const applyPan = () => {
      panFrame = 0;
      const pan = panSession.current;
      if (!pan || pan.pointerId !== pointerId) return;
      const dx = pendingX - pan.startX;
      if (!pan.moved) {
        if (Math.abs(dx) < 4) return;
        pan.moved = true;
        board.classList.remove("scroll-smooth");
        document.body.classList.add("funil-board-panning");
      }
      const max = Math.max(0, board.scrollWidth - board.clientWidth);
      board.scrollLeft = Math.min(max, Math.max(0, pan.startScroll - dx));
    };
    const onMove = (ev: PointerEvent) => {
      const pan = panSession.current;
      if (!pan || pan.pointerId !== ev.pointerId) return;
      pendingX = ev.clientX;
      if (!panFrame) panFrame = requestAnimationFrame(applyPan);
    };
    const onUp = (ev: PointerEvent) => {
      pendingX = ev.clientX;
      if (panFrame) {
        cancelAnimationFrame(panFrame);
        panFrame = 0;
      }
      applyPan();
      stopBoardPan(ev.pointerId);
    };

    panSession.current = {
      pointerId,
      startX: e.clientX,
      startScroll: board.scrollLeft,
      moved: false,
      onMove,
      onUp,
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
  }

  function cacheColumnRects() {
    const board = boardRef.current;
    if (!board) {
      columnRectsRef.current = [];
      return;
    }
    columnRectsRef.current = Array.from(
      board.querySelectorAll("[data-funnel-stage]"),
    ).flatMap((el) => {
      const id = el.getAttribute("data-funnel-stage");
      if (!id) return [];
      const rect = el.getBoundingClientRect();
      return [{
        id: id as StageId,
        left: rect.left,
        right: rect.right,
        top: rect.top,
        bottom: rect.bottom,
      }];
    });
  }

  function stageFromPoint(x: number, y: number): StageId | null {
    const cols = columnRectsRef.current;
    for (const col of cols) {
      if (x >= col.left && x <= col.right && y >= col.top && y <= col.bottom) {
        return col.id;
      }
    }
    return null;
  }

  function columnEl(stage: StageId | null) {
    if (!stage || !boardRef.current) return null;
    return boardRef.current.querySelector<HTMLElement>(
      `[data-funnel-stage="${CSS.escape(stage)}"]`,
    );
  }

  function setDropStageIfChanged(stage: StageId | null) {
    if (activeDropStageRef.current === stage) return;
    columnEl(activeDropStageRef.current)?.removeAttribute("data-drop-active");
    activeDropStageRef.current = stage;
    columnEl(stage)?.setAttribute("data-drop-active", "");
  }

  function clearDragTimers() {
    const s = dragSession.current;
    if (s?.longPressTimer != null) {
      clearTimeout(s.longPressTimer);
      s.longPressTimer = null;
    }
  }

  function positionDragOverlay(clientX: number, clientY: number) {
    const s = dragSession.current;
    const el = dragOverlayRef.current;
    if (!s?.activated || !el) return;
    const x = clientX - s.offsetX;
    const y = clientY - s.offsetY;
    el.style.transform = `translate3d(${x}px, ${y}px, 0)`;
  }

  function tickCardDrag() {
    const s = dragSession.current;
    if (!s?.activated) {
      dragMoveRafRef.current = null;
      return;
    }
    dragMoveRafRef.current = requestAnimationFrame(tickCardDrag);
    const board = boardRef.current;
    if (!board) return;
    const rect = boardRectRef.current;
    if (!rect) return;
    const edge = 80;
    let speed = 0;
    if (s.lastX < rect.left + edge) {
      const depth = Math.min(1, (rect.left + edge - s.lastX) / edge);
      speed = -Math.max(2, Math.round(depth * 22));
    } else if (s.lastX > rect.right - edge) {
      const depth = Math.min(1, (s.lastX - (rect.right - edge)) / edge);
      speed = Math.max(2, Math.round(depth * 22));
    }
    if (speed !== 0) {
      const before = board.scrollLeft;
      board.scrollLeft += speed;
      const delta = board.scrollLeft - before;
      if (delta !== 0) {
        for (const col of columnRectsRef.current) {
          col.left -= delta;
          col.right -= delta;
        }
      }
    }
    setDropStageIfChanged(stageFromPoint(s.lastX, s.lastY));
  }

  function hideDragOverlay() {
    const el = dragOverlayRef.current;
    if (!el) return;
    el.classList.add("hidden");
    el.replaceChildren();
  }

  function detachDragWindowListeners() {
    const s = dragSession.current;
    if (!s) return;
    if (s.onMove) window.removeEventListener("pointermove", s.onMove);
    if (s.onUp) {
      window.removeEventListener("pointerup", s.onUp);
      window.removeEventListener("pointercancel", s.onUp);
    }
    s.onMove = null;
    s.onUp = null;
  }

  function activateCardDrag(leadId: string, target: HTMLElement) {
    const s = dragSession.current;
    if (!s || s.leadId !== leadId || s.activated) return;
    s.activated = true;
    s.sourceEl = target;
    didDrag.current = true;
    const rect = target.getBoundingClientRect();
    s.offsetX = Math.min(Math.max(s.startX - rect.left, 16), rect.width - 16);
    s.offsetY = Math.min(Math.max(s.startY - rect.top, 16), rect.height - 16);
    s.width = rect.width;
    cacheColumnRects();
    const board = boardRef.current;
    if (board) {
      const rect = board.getBoundingClientRect();
      boardRectRef.current = { left: rect.left, right: rect.right };
    }
    document.body.classList.add("funil-card-dragging");
    boardRef.current?.classList.remove("scroll-smooth");
    target.style.opacity = "0.35";

    const overlay = dragOverlayRef.current;
    if (overlay) {
      const clone = target.cloneNode(true) as HTMLElement;
      clone.style.opacity = "1";
      clone.style.transform = "none";
      clone.style.transition = "none";
      clone.style.pointerEvents = "none";
      clone.classList.add("shadow-xl", "ring-2", "ring-primary/30");
      overlay.style.width = `${rect.width}px`;
      overlay.replaceChildren(clone);
      overlay.classList.remove("hidden");
    }
    positionDragOverlay(s.lastX, s.lastY);
    setDropStageIfChanged(stageFromPoint(s.lastX, s.lastY));
    if (dragMoveRafRef.current == null) {
      dragMoveRafRef.current = requestAnimationFrame(tickCardDrag);
    }
  }

  function finishCardDrag(clientX: number, clientY: number, drop: boolean, pointerId: number) {
    const s = dragSession.current;
    if (!s || s.pointerId !== pointerId) return;

    const { leadId, activated, sourceEl } = s;
    clearDragTimers();
    detachDragWindowListeners();
    if (dragMoveRafRef.current != null) {
      cancelAnimationFrame(dragMoveRafRef.current);
      dragMoveRafRef.current = null;
    }
    if (sourceEl) sourceEl.style.opacity = "";
    hideDragOverlay();
    columnEl(activeDropStageRef.current)?.removeAttribute("data-drop-active");
    document.body.classList.remove("funil-card-dragging");
    boardRef.current?.classList.add("scroll-smooth");
    boardRectRef.current = null;
    dragSession.current = null;
    activeDropStageRef.current = null;

    if (drop && activated) {
      const stage = stageFromPoint(clientX, clientY);
      if (stage) void dropLeadOnStage(leadId, stage);
      window.setTimeout(() => {
        didDrag.current = false;
      }, 0);
    }
  }

  function onCardPointerDown(e: React.PointerEvent<HTMLDivElement>, leadId: string) {
    if (e.button !== 0) return;
    if (dragSession.current) return;
    didDrag.current = false;
    const target = e.currentTarget;
    const pointerId = e.pointerId;

    const onMove = (ev: PointerEvent) => {
      const s = dragSession.current;
      if (!s || s.pointerId !== ev.pointerId) return;
      const dx = ev.clientX - s.startX;
      const dy = ev.clientY - s.startY;

      s.lastX = ev.clientX;
      s.lastY = ev.clientY;

      if (!s.activated) {
        if (Math.hypot(dx, dy) < 6) return;
        clearDragTimers();
        activateCardDrag(s.leadId, target);
      }

      if (!dragSession.current?.activated) return;
      positionDragOverlay(ev.clientX, ev.clientY);
    };

    const onUp = (ev: PointerEvent) => {
      const drop = ev.type === "pointerup";
      finishCardDrag(ev.clientX, ev.clientY, drop, ev.pointerId);
    };

    dragSession.current = {
      leadId,
      pointerId,
      startX: e.clientX,
      startY: e.clientY,
      lastX: e.clientX,
      lastY: e.clientY,
      offsetX: 0,
      offsetY: 0,
      width: 0,
      activated: false,
      sourceEl: target,
      longPressTimer: null,
      onMove,
      onUp,
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    target.setPointerCapture?.(pointerId);
  }

  async function loadCatalogoFicha() {
    if (catalogoFichaPronto) return;
    try {
      const [c, e, imoveis] = await Promise.all([
        fetchConstrutoras(),
        fetchEmpreendimentos(),
        fetchCaptacaoImoveis().catch(() => [] as Imovel[]),
      ]);
      setConstrutoras(c);
      setEmpreendimentos(e);
      setImoveisCatalogo(imoveis);
      setCatalogoFichaPronto(true);
    } catch (err) {
      toast.error(
        err instanceof ApiError
          ? err.message
          : "Não foi possível carregar o catálogo de imóveis.",
      );
    }
  }

  const catalogoFicha = useMemo(() => {
    const idsEspelho = new Set(
      empreendimentos
        .map((item) => item.imovelId)
        .filter((id): id is string => Boolean(id)),
    );
    const idsEmpreendimento = new Set(empreendimentos.map((item) => item.id));
    const itens = [
      ...empreendimentos.map((item) => ({
        value: item.id,
        nome: item.nome,
        usado: Boolean(item.imovelId),
        empreendimentoId: item.id,
        imovelId: item.imovelId ?? null,
        construtoraId: item.construtoraId,
      })),
      ...imoveisCatalogo
        .filter(
          (item) =>
            !idsEspelho.has(item.id) &&
            !(item.empreendimentoId && idsEmpreendimento.has(item.empreendimentoId)),
        )
        .map((item) => ({
          value: `imovel:${item.id}`,
          nome: item.titulo || "Imóvel usado",
          usado: true,
          empreendimentoId: item.empreendimentoId ?? null,
          imovelId: item.id,
          construtoraId: null as string | null,
        })),
    ];
    itens.sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
    return itens;
  }, [empreendimentos, imoveisCatalogo]);

  const catalogoFichaDaConstrutora = useMemo(() => {
    if (!fichaConstrutoraId) return catalogoFicha;
    return catalogoFicha.filter(
      (item) => item.construtoraId === fichaConstrutoraId,
    );
  }, [catalogoFicha, fichaConstrutoraId]);

  function itemCatalogoFicha(value: string) {
    return catalogoFicha.find((item) => item.value === value) ?? null;
  }

  async function carregarPropostasDoLead(leadId: string) {
    try {
      const lista = await fetchPropostas();
      setPropostasDiretas(lista);
    } catch {
      setPropostasDiretas([]);
    }
  }

  function resetFichaEntradaCampos() {
    setFichaConstrutoraId("");
    setFichaEmpreendimentoId("");
    setFichaFonte("");
    setFichaUsado(false);
    setStatusEtapa1("");
    setStatusEtapa2("");
    setNegociacaoCriarProposta(null);
  }

  function abrirAnaliseDireta(lead: Lead, stage: StageId) {
    setFichaConstrutoraId(lead.construtoraId ?? "");
    setFichaEmpreendimentoId(lead.empreendimentoId ?? "");
    setFichaUsado(false);
    setFichaEntrada({ lead, stage });
    void loadCatalogoFicha();
  }

  function abrirPropostaDireta(lead: Lead, stage: StageId) {
    setPropostaId("");
    setPropostaValor("");
    setPropostaAlvo({ lead, stage });
    void carregarPropostasDoLead(lead.id);
  }

  function perguntarPropostaNaNegociacao(lead: Lead, stage: StageId) {
    setNegociacaoCriarProposta(null);
    setNegociacaoAlvo({ lead, stage });
  }

  function statusPedeProposta(status1: string) {
    return !/reprov/i.test(status1);
  }

  async function marcarPropostasEmNegociacao(leadId: string) {
    const doLead = (await fetchPropostas()).filter(
      (item) => item.leadId === leadId,
    );
    await Promise.all(
      doLead
        .filter(
          (item) => item.status === "rascunho" || item.status === "enviada",
        )
        .map((item) => updateProposta(item.id, { status: "negociacao" })),
    );
  }

  async function abrirNegociacaoComStatus(lead: Lead, stage: StageId) {
    if (!fichaGuiada) {
      perguntarPropostaNaNegociacao(lead, stage);
      return;
    }
    try {
      const docs = await fetchDocumentacoes();
      const doc = docs.find((item) => item.leadId === lead.id);
      setNegociacaoCriarProposta(null);
      if (!doc || antesDaAnalise(lead.stage)) {
        resetFichaEntradaCampos();
        setFichaEntrada({
          lead,
          stage,
          comStatus: true,
          perguntarProposta: true,
        });
        void loadCatalogoFicha();
        return;
      }
      if (doc.autor.id !== getSession()?.id) {
        toast.error("Só quem abriu a ficha pode atualizar os status.");
        return;
      }
      setStatusEtapa1(doc.status1 || "");
      setStatusEtapa2(doc.status2 || "");
      setStatusEtapa({ lead, stage, doc, perguntarProposta: true });
    } catch (err) {
      toast.error(
        err instanceof ApiError
          ? err.message
          : "Não foi possível abrir a ficha.",
      );
    }
  }

  async function confirmarNegociacao(criarPropostaAgora: boolean) {
    if (!negociacaoAlvo) return;
    const { lead, stage } = negociacaoAlvo;
    const stageName = funnelStages.find((s) => s.id === stage)?.name ?? stage;
    setNegociacaoSaving(true);
    try {
      await updateLeadStage(
        lead.id,
        stage,
        isCorretor ? { omitTriagem: true } : undefined,
      );
      const doLead = (await fetchPropostas()).filter((item) => item.leadId === lead.id);
      await Promise.all(
        doLead
          .filter((item) => item.status === "rascunho" || item.status === "enviada")
          .map((item) => updateProposta(item.id, { status: "negociacao" })),
      );
      setNegociacaoAlvo(null);
      toast.success(`${lead.nome} movido para ${stageName}`);
      if (criarPropostaAgora) {
        setPropostaDoFunil(lead);
        return;
      }
      afterStageAdvanced(lead, stage);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Não foi possível mover o lead.",
      );
    } finally {
      setNegociacaoSaving(false);
    }
  }

  function abrirVendaDireta(lead: Lead, stage: StageId) {
    setVendaDiretaEmpId(lead.empreendimentoId ?? "");
    setVendaDiretaData(new Date().toISOString().slice(0, 10));
    setVendaVgv("");
    setVendaSemProposta(false);
    setPropostaId("");
    setPropostaValor("");
    setCriarProposta(false);
    setVendaDiretaAlvo({ lead, stage });
    setOutraParteAtiva(false);
    setParticipantesVenda([]);
    void loadCatalogoFicha();
    void carregarPropostasDoLead(lead.id);
    void fetchDocumentacaoCorretores()
      .then(setDocCorretoresFunil)
      .catch(() => setDocCorretoresFunil([]));
  }

  const gerenteIdOfCorretorFunil = (corretorId: string) => {
    if (!corretorId) return "";
    const corretor = docCorretoresFunil.find((item) => item.id === corretorId);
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

  function participantesDaParteAtual(
    corretorId: string | null | undefined,
    gerenteId: string | null | undefined,
  ): ParticipanteVendaForm[] {
    const atuais: ParticipanteVendaForm[] = [];
    if (corretorId) {
      atuais.push({
        userId: corretorId,
        papel: "corretor",
        percentualVgv: "100",
      });
    }
    if (gerenteId) {
      atuais.push({
        userId: gerenteId,
        papel: "gerente",
        percentualVgv: "100",
      });
    }
    return atuais;
  }

  function construtoraDoEmpreendimento(empreendimentoId: string) {
    const emp = empreendimentos.find((item) => item.id === empreendimentoId);
    return emp?.construtoraId ?? "";
  }

  async function confirmarAnaliseDireta() {
    if (!fichaEntrada) return;
    const construtoraId = construtoraDoEmpreendimento(fichaEmpreendimentoId);
    if (!fichaEmpreendimentoId || !construtoraId) {
      toast.error("Selecione o empreendimento.");
      return;
    }
    setFichaSaving(true);
    try {
      await updateLeadStage(fichaEntrada.lead.id, fichaEntrada.stage, {
        construtoraId,
        empreendimentoId: fichaEmpreendimentoId,
        ...(isCorretor ? { omitTriagem: true } : {}),
      });
      toast.success(`${fichaEntrada.lead.nome} entrou em análise.`);
      setFichaEntrada(null);
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : "Não foi possível mover o lead.",
      );
    } finally {
      setFichaSaving(false);
    }
  }

  async function garantirProposta(lead: Lead, empreendimentoId?: string) {
    if (propostaId) return propostaId;
    const valor = parseOptionalMoneyInput(propostaValor);
    if (valor == null) return null;
    const construtoraId = empreendimentoId
      ? construtoraDoEmpreendimento(empreendimentoId)
      : lead.construtoraId ?? undefined;
    const criada = await createProposta({
      leadId: lead.id,
      clienteNome: lead.nome,
      clienteTelefone: lead.telefone,
      construtoraId: construtoraId || null,
      empreendimentoId: empreendimentoId || lead.empreendimentoId || null,
      valor,
      status: "rascunho",
    });
    return criada.id;
  }

  async function confirmarPropostaDireta(pular: boolean) {
    if (!propostaAlvo) return;
    setFichaSaving(true);
    try {
      if (!pular) {
        const id = await garantirProposta(propostaAlvo.lead);
        if (!id) {
          toast.error("Escolha uma proposta ou informe o valor para criar uma.");
          return;
        }
      }
      await updateLeadStage(propostaAlvo.lead.id, propostaAlvo.stage, {
        ...(isCorretor ? { omitTriagem: true } : {}),
      });
      toast.success(
        pular
          ? `${propostaAlvo.lead.nome} seguiu sem proposta. A pergunta volta na venda.`
          : `${propostaAlvo.lead.nome} foi para a etapa de proposta.`,
      );
      setPropostaAlvo(null);
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : "Não foi possível registrar a proposta.",
      );
    } finally {
      setFichaSaving(false);
    }
  }

  async function confirmarVendaDireta() {
    if (!vendaDiretaAlvo) return;
    const vgv = parseOptionalMoneyInput(vendaVgv);
    const construtoraId = construtoraDoEmpreendimento(vendaDiretaEmpId);
    if (!vendaDiretaEmpId || !construtoraId) {
      toast.error("Selecione o empreendimento.");
      return;
    }
    if (vgv == null) {
      toast.error("Informe o VGV.");
      return;
    }
    if (!vendaDiretaData) {
      toast.error("Informe a data da venda.");
      return;
    }
    if (outraParteAtiva) {
      const erroParticipantes = validarParticipantesForm(participantesVenda);
      if (erroParticipantes) {
        toast.error(erroParticipantes);
        return;
      }
    }
    setFichaSaving(true);
    try {
      if (!vendaSemProposta) {
        const id = await garantirProposta(vendaDiretaAlvo.lead, vendaDiretaEmpId);
        if (!id) {
          toast.error(
            "Escolha uma proposta ativa ou ligue a venda sem proposta.",
          );
          return;
        }
      }
      const { lead, stage } = vendaDiretaAlvo;
      const docs = await fetchDocumentacoes();
      const existente = docs.find((item) => item.leadId === lead.id);
      const fonte = documentacaoFontes[0] || "Funil";
      if (existente) {
        await updateDocumentacao(existente.id, {
          construtoraId,
          empreendimentoId: vendaDiretaEmpId,
          status1: "Aprovado",
          status2: "Vendido",
          vgv,
          dataVenda: vendaDiretaData,
          vendaSemProposta,
          ...(outraParteAtiva
            ? { participantes: participantesParaApi(participantesVenda) }
            : {}),
        });
      } else {
        await createDocumentacao({
          leadId: lead.id,
          nome: lead.nome,
          construtoraId,
          empreendimentoId: vendaDiretaEmpId,
          fonte,
          status1: "Aprovado",
          status2: "Vendido",
          vgv,
          dataVenda: vendaDiretaData,
          corretorId: lead.corretorId,
          vendaSemProposta,
          ...(outraParteAtiva
            ? { participantes: participantesParaApi(participantesVenda) }
            : {}),
        });
      }
      await updateLeadStage(lead.id, stage, {
        construtoraId,
        empreendimentoId: vendaDiretaEmpId,
        ...(isCorretor ? { omitTriagem: true } : {}),
      });
      toast.success(`${lead.nome} foi vendido e a venda entrou no módulo de Vendas.`);
      setVendaDiretaAlvo(null);
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : "Não foi possível registrar a venda.",
      );
    } finally {
      setFichaSaving(false);
    }
  }

  function indiceEtapa(stage: StageId) {
    return funnelStages.findIndex((item) => item.id === stage);
  }

  function etapaPorPapel(papel: string) {
    return funnelStages.find((item) => item.papel === papel) ?? null;
  }

  function depoisDaAnalise(stage: StageId) {
    const analise = etapaPorPapel("analise");
    if (!analise) return false;
    const papel = funnelStages.find((item) => item.id === stage)?.papel;
    if (
      papel === "analise" ||
      papel === "proposta" ||
      papel === "venda" ||
      papel === "perdido"
    ) {
      return false;
    }
    return indiceEtapa(stage) > indiceEtapa(analise.id);
  }

  function antesDaAnalise(stage: StageId) {
    const analise = etapaPorPapel("analise");
    if (!analise) return false;
    const indice = indiceEtapa(stage);
    return indice >= 0 && indice < indiceEtapa(analise.id);
  }

  function saiuDaAnaliseParaPosterior(lead: Lead, stage: StageId) {
    const papelAtual = funnelStages.find((item) => item.id === lead.stage)?.papel;
    if (papelAtual !== "analise") return false;
    const analise = etapaPorPapel("analise");
    if (!analise) return false;
    const destino = indiceEtapa(stage);
    return destino > indiceEtapa(analise.id);
  }

  function etapaDoStatus(status1: string, escolhida: StageId) {
    if (/reprov/i.test(status1)) {
      return etapaPorPapel("reprovado")?.id ?? escolhida;
    }
    return escolhida;
  }

  async function confirmarEntradaAnalise() {
    if (!fichaEntrada) return;
    const itemCatalogo = itemCatalogoFicha(fichaEmpreendimentoId);
    const usado = fichaUsado || Boolean(itemCatalogo?.usado);
    if (
      !fichaFonte ||
      (!usado && (!fichaConstrutoraId || !itemCatalogo?.empreendimentoId))
    ) {
      toast.error(
        usado
          ? "Informe a fonte."
          : "Informe a construtora, o empreendimento e a fonte.",
      );
      return;
    }
    if (fichaEntrada.comStatus && (!statusEtapa1 || !statusEtapa2)) {
      toast.error("Informe o status da análise e o status do andamento.");
      return;
    }
    if (
      fichaEntrada.perguntarProposta &&
      statusPedeProposta(statusEtapa1) &&
      negociacaoCriarProposta == null
    ) {
      toast.error("Diga se quer criar a proposta agora.");
      return;
    }
    setFichaSaving(true);
    try {
      const doc = await abrirFichaGuiada({
        leadId: fichaEntrada.lead.id,
        nome: fichaEntrada.lead.nome,
        construtoraId: usado
          ? itemCatalogo?.construtoraId || fichaConstrutoraId || null
          : fichaConstrutoraId,
        empreendimentoId: usado
          ? itemCatalogo?.empreendimentoId || null
          : itemCatalogo?.empreendimentoId || fichaEmpreendimentoId,
        imovelId: itemCatalogo?.imovelId || null,
        fonte: fichaFonte,
        origem: usado ? "usado" : "lancamento",
      });
      const destino = fichaEntrada.comStatus
        ? etapaDoStatus(statusEtapa1, fichaEntrada.stage)
        : fichaEntrada.stage;
      if (fichaEntrada.comStatus) {
        await updateDocumentacao(doc.id, {
          status1: statusEtapa1,
          status2: statusEtapa2,
        });
      }
      await updateLeadStage(fichaEntrada.lead.id, destino);
      const papelDestino = funnelStages.find((item) => item.id === destino)?.papel;
      const criarPropostaAgora =
        Boolean(fichaEntrada.perguntarProposta) &&
        papelDestino === "proposta" &&
        negociacaoCriarProposta === true;
      if (papelDestino === "proposta") {
        await marcarPropostasEmNegociacao(fichaEntrada.lead.id);
      }
      const stageName =
        funnelStages.find((item) => item.id === destino)?.name ?? destino;
      toast.success(
        fichaEntrada.comStatus
          ? `${fichaEntrada.lead.nome} foi para ${stageName}.`
          : `${fichaEntrada.lead.nome} entrou em análise e a ficha foi aberta.`,
      );
      const leadMovido = fichaEntrada.lead;
      setFichaEntrada(null);
      if (criarPropostaAgora) {
        setPropostaDoFunil(leadMovido);
      } else if (papelDestino === "proposta") {
        afterStageAdvanced(leadMovido, destino);
      }
    } catch (err) {
      toast.error(
        err instanceof ApiError
          ? err.message
          : "Não foi possível abrir a ficha.",
      );
    } finally {
      setFichaSaving(false);
    }
  }

  async function propostasDoLead(leadId: string) {
    const lista = await fetchPropostas();
    return lista.filter((item) => item.leadId === leadId);
  }

  async function prepararVenda(lead: Lead, stage: StageId) {
    try {
      if (fichaGuiada) {
        await seguirParaVenda(lead, stage);
        return;
      }
      const propostas = await propostasDoLead(lead.id);
      if (propostas.length !== 1) {
        setEscolhaVenda({ lead, stage, propostas });
        return;
      }
      await definirPropostaDaVenda(propostas[0].id, propostas);
      await seguirParaVenda(lead, stage);
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : "Não foi possível abrir as propostas.",
      );
    }
  }

  async function definirPropostaDaVenda(escolhidaId: string, propostas: Proposta[]) {
    await Promise.all(
      propostas.map((item) =>
        updateProposta(item.id, {
          status: item.id === escolhidaId ? "aceita" : "recusada",
        }),
      ),
    );
  }

  async function seguirParaVenda(lead: Lead, stage: StageId) {
    if (fichaGuiada) {
      await abrirConferenciaVenda(lead, stage);
      return;
    }
    await updateLeadStage(
      lead.id,
      stage,
      isCorretor ? { omitTriagem: true } : undefined,
    );
    toast.success(`${lead.nome} foi para venda.`);
  }

  async function abrirConferenciaVenda(lead: Lead, stage: StageId) {
    try {
      const docs = await fetchDocumentacoes();
      const doc = docs.find((item) => item.leadId === lead.id);
      if (!doc) {
        toast.error("Este lead ainda não tem ficha de documentação.");
        return;
      }
      if (doc.autor.id !== getSession()?.id) {
        toast.error("Só quem abriu a ficha pode registrar a venda.");
        return;
      }
      const propostas = await propostasDoLead(lead.id);
      setVendaVgv(doc.vgv != null ? formatMoneyInput(doc.vgv) : "");
      setVendaObs(doc.obs ?? "");
      setVendaStatus1(doc.status1);
      setVendaStatus2("Vendido");
      setVendaPropostas(propostas);
      setVendaPropostaId(
        doc.propostaId && propostas.some((item) => item.id === doc.propostaId)
          ? doc.propostaId
          : propostas.length === 1
            ? propostas[0].id
            : "",
      );
      setVendaExigirProposta(false);
      setCriarPropostaVenda(false);
      setOutraParteAtiva(false);
      setParticipantesVenda([]);
      void fetchDocumentacaoCorretores()
        .then(setDocCorretoresFunil)
        .catch(() => setDocCorretoresFunil([]));
      setVendaConferencia({ lead, stage, doc });
    } catch (err) {
      toast.error(
        err instanceof ApiError
          ? err.message
          : "Não foi possível abrir a ficha.",
      );
    }
  }

  async function confirmarVenda() {
    if (!vendaConferencia) return;
    const vgv = parseOptionalMoneyInput(vendaVgv);
    if (vgv == null) {
      toast.error("Informe o valor da venda.");
      return;
    }
    if (vendaExigirProposta && !vendaPropostaId) {
      toast.error("Selecione ou crie a proposta desta venda.");
      return;
    }
    if (outraParteAtiva) {
      const erroParticipantes = validarParticipantesForm(participantesVenda);
      if (erroParticipantes) {
        toast.error(erroParticipantes);
        return;
      }
    }
    setFichaSaving(true);
    try {
      if (vendaPropostaId) {
        await definirPropostaDaVenda(vendaPropostaId, vendaPropostas);
      }
      await updateDocumentacao(vendaConferencia.doc.id, {
        status1: vendaStatus1 || vendaConferencia.doc.status1,
        status2: vendaStatus2 || "Vendido",
        vgv,
        obs: vendaObs.trim() || null,
        dataVenda: new Date().toISOString().slice(0, 10),
        propostaId: vendaPropostaId || null,
        vendaSemProposta: !vendaPropostaId,
        ...(outraParteAtiva
          ? { participantes: participantesParaApi(participantesVenda) }
          : {}),
      });
      await updateLeadStage(vendaConferencia.lead.id, vendaConferencia.stage);
      toast.success(`${vendaConferencia.lead.nome} foi para venda.`);
      setVendaConferencia(null);
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : "Não foi possível registrar a venda.",
      );
    } finally {
      setFichaSaving(false);
    }
  }

  async function abrirStatusEtapa(lead: Lead, stage: StageId) {
    try {
      const docs = await fetchDocumentacoes();
      const doc = docs.find((item) => item.leadId === lead.id);
      if (!doc || antesDaAnalise(lead.stage)) {
        resetFichaEntradaCampos();
        setFichaEntrada({ lead, stage, comStatus: true });
        void loadCatalogoFicha();
        return;
      }
      if (doc.autor.id !== getSession()?.id) {
        toast.error("Só quem abriu a ficha pode atualizar os status.");
        return;
      }
      setStatusEtapa1(doc.status1 || "");
      setStatusEtapa2(doc.status2 || "");
      setStatusEtapa({ lead, stage, doc });
    } catch (err) {
      toast.error(
        err instanceof ApiError
          ? err.message
          : "Não foi possível abrir a ficha.",
      );
    }
  }

  async function confirmarStatusEtapa() {
    if (!statusEtapa) return;
    if (!statusEtapa1 || !statusEtapa2) {
      toast.error("Informe o status da análise e o status do andamento.");
      return;
    }
    if (
      statusEtapa.perguntarProposta &&
      statusPedeProposta(statusEtapa1) &&
      negociacaoCriarProposta == null
    ) {
      toast.error("Diga se quer criar a proposta agora.");
      return;
    }
    setFichaSaving(true);
    try {
      await updateDocumentacao(statusEtapa.doc.id, {
        status1: statusEtapa1,
        status2: statusEtapa2,
      });
      const destino = etapaDoStatus(statusEtapa1, statusEtapa.stage);
      const papelDestino = funnelStages.find((s) => s.id === destino)?.papel;
      await updateLeadStage(
        statusEtapa.lead.id,
        destino,
        isCorretor ? { omitTriagem: true } : undefined,
      );
      const criarPropostaAgora =
        Boolean(statusEtapa.perguntarProposta) &&
        papelDestino === "proposta" &&
        negociacaoCriarProposta === true;
      if (papelDestino === "proposta") {
        await marcarPropostasEmNegociacao(statusEtapa.lead.id);
      }
      const stageName =
        funnelStages.find((s) => s.id === destino)?.name ?? destino;
      toast.success(`${statusEtapa.lead.nome} foi para ${stageName}.`);
      const leadMovido = statusEtapa.lead;
      setStatusEtapa(null);
      if (criarPropostaAgora) {
        setPropostaDoFunil(leadMovido);
      } else if (papelDestino === "proposta") {
        afterStageAdvanced(leadMovido, destino);
      }
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : "Não foi possível atualizar a ficha.",
      );
    } finally {
      setFichaSaving(false);
    }
  }

  async function dropLeadOnStage(leadId: string, stage: StageId) {
    const lead = allLeads.find((l) => l.id === leadId);
    if (!lead || lead.stage === stage) return;
    if (stage === FORA_DO_FUNIL_STAGE) return;

    // Perdido não é uma etapa comum: pede o motivo e faz soft-delete.
    if (isLostStage(stage)) {
      setLostMotivo("");
      setLostMotivoOutro("");
      setLostTarget(lead);
      return;
    }

    const papel = funnelStages.find((s) => s.id === stage)?.papel;
    if (vendaDireta && papel === "venda") {
      abrirVendaDireta(lead, stage);
      return;
    }
    if (fichaGuiada && papel === "analise") {
      resetFichaEntradaCampos();
      setFichaEntrada({ lead, stage });
      void loadCatalogoFicha();
      return;
    }
    if (papel === "proposta") {
      void abrirNegociacaoComStatus(lead, stage);
      return;
    }
    if (papel === "venda") {
      void prepararVenda(lead, stage);
      return;
    }
    if (
      fichaGuiada &&
      (depoisDaAnalise(stage) || saiuDaAnaliseParaPosterior(lead, stage))
    ) {
      void abrirStatusEtapa(lead, stage);
      return;
    }

    const stageName = funnelStages.find((s) => s.id === stage)?.name ?? stage;
    toast.success(`${lead.nome} movido para ${stageName}`);
    const move = updateLeadStage(
      leadId,
      stage,
      isCorretor ? { omitTriagem: true } : undefined,
    );
    requestAnimationFrame(() => {
      afterStageAdvanced(lead, stage);
    });
    try {
      await move;
    } catch (err) {
      cancelStageFollowUps();
      toast.error(
        err instanceof Error ? err.message : "Não foi possível mover o lead.",
      );
    }
  }

  async function recoverOrphanStages() {
    if (!funilAtivo) return;
    setRecoveringStages(true);
    try {
      const updated = await recoverFunilEtapas(funilAtivo.id);
      setFunilAtivo(updated);
      applyFunnelEtapas(updated.etapas);
      await refreshLeads({ silent: true });
      toast.success(
        "Etapas do funil anterior foram restauradas. Os leads voltam a aparecer nas colunas.",
      );
    } catch (err) {
      toast.error(
        err instanceof ApiError
          ? err.message
          : "Não foi possível recuperar as etapas.",
      );
    } finally {
      setRecoveringStages(false);
    }
  }

  async function confirmLost() {
    if (!lostTarget) return;
    const motivo =
      lostMotivo === "__outro__" ? lostMotivoOutro.trim() : lostMotivo.trim();
    if (!motivo) {
      toast.error("Selecione ou informe o motivo da perda.");
      return;
    }

    const { id, nome, tipo } = lostTarget;
    setLostTarget(null);
    setLostMotivo("");
    setLostMotivoOutro("");
    toast.success(
      tipo === "cliente"
        ? `${nome} movido para Perda de cliente.`
        : `${nome} movido para Leads Perdidos.`,
    );
    try {
      await markLeadLost(id, motivo);
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : "Não foi possível marcar como perdido.",
      );
    }
  }

  function openDetail(lead: Lead) {
    if (didDrag.current) return;
    setDetailLead(lead);
  }

  function openTriagemFromCard(lead: Lead) {
    if (didDrag.current) return;
    setTriagemLead(lead);
  }

  function openLeadWhatsApp(telefone: string) {
    const e164 = whatsAppDigits(telefone);
    if (!e164) {
      toast.error("Este lead não tem telefone.");
      return;
    }
    window.open(getWhatsAppUrl(undefined, e164), "_blank", "noopener,noreferrer");
  }

  function openDetailFromTriagem() {
    if (!triagemLead) return;
    const lead = triagemLead;
    setTriagemLead(null);
    setDetailLead(lead);
  }

  async function moveDetailToStage(stage: StageId) {
    if (!detailLead || stage === detailLead.stage) return;

    // Perdido: fecha o detalhe e abre o modal de motivo (soft-delete).
    if (isLostStage(stage)) {
      const target = detailLead;
      setDetailLead(null);
      setLostMotivo("");
      setLostMotivoOutro("");
      setLostTarget(target);
      return;
    }

    const papelDetalhe = funnelStages.find((s) => s.id === stage)?.papel;
    if (vendaDireta && papelDetalhe === "venda") {
      const target = detailLead;
      setDetailLead(null);
      abrirVendaDireta(target, stage);
      return;
    }
    if (fichaGuiada && papelDetalhe === "analise") {
      const target = detailLead;
      setDetailLead(null);
      resetFichaEntradaCampos();
      setFichaEntrada({ lead: target, stage });
      void loadCatalogoFicha();
      return;
    }
    if (papelDetalhe === "proposta") {
      const target = detailLead;
      setDetailLead(null);
      void abrirNegociacaoComStatus(target, stage);
      return;
    }
    if (papelDetalhe === "venda") {
      const target = detailLead;
      setDetailLead(null);
      void prepararVenda(target, stage);
      return;
    }
    if (
      fichaGuiada &&
      (depoisDaAnalise(stage) || saiuDaAnaliseParaPosterior(detailLead, stage))
    ) {
      const target = detailLead;
      setDetailLead(null);
      void abrirStatusEtapa(target, stage);
      return;
    }

    const stageName = funnelStages.find((s) => s.id === stage)?.name ?? stage;
    const previousStage = detailLead.stage;
    // Atualização otimista no próprio modal + feedback imediato.
    setDetailLead({ ...detailLead, stage });
    toast.success(`${detailLead.nome} movido para ${stageName}`);
    afterStageAdvanced(detailLead, stage);
    try {
      await updateLeadStage(
        detailLead.id,
        stage,
        isCorretor ? { omitTriagem: true } : undefined,
      );
    } catch (err) {
      cancelStageFollowUps();
      setDetailLead((cur) =>
        cur && cur.id === detailLead.id
          ? { ...cur, stage: previousStage }
          : cur,
      );
      toast.error(
        err instanceof Error ? err.message : "Não foi possível mover o lead.",
      );
    }
  }

  function openLostFromDetail() {
    if (!detailLead) return;
    const target = detailLead;
    setDetailLead(null);
    setLostMotivo("");
    setLostMotivoOutro("");
    setLostTarget(target);
  }

  return (
    <div>
      <PageHeader
        title={isClientesFunil ? "Funil de Clientes" : "Funil de Vendas"}
        description={
          loading || catalogLoading
            ? "Carregando funil..."
            : isClientesFunil
              ? adminVeClientesCorretor
                ? "Sua carteira e a dos corretores no funil — arraste os cards para mover entre etapas."
                : "Sua carteira de clientes no funil — arraste os cards para mover entre etapas."
              : isSolo || isCorretor
                ? "Seus leads no funil — inclusive os em atraso. Arraste os cards para mover entre etapas."
                : divideFunilCarteira
                  ? filterMeusLeads
                    ? "Só os leads da sua carteira — os que estão com você, inclusive os em atraso."
                    : isGerente
                      ? "Funil da equipe — leads dos corretores e os que estão com você."
                      : "Funil da equipe — todos os leads de captação, inclusive os em atraso."
                  : isPlatformAdmin
                    ? "Funil da plataforma — arraste os cards para mover entre etapas."
                    : adminVeClientesCorretor
                      ? "Funil da imobiliária — leads de captação e clientes dos corretores."
                      : "Funil da imobiliária — todos os leads de captação, inclusive os em atraso."
        }
        actionsClassName="lg:max-w-none"
        actions={
          <div className="flex flex-wrap items-center justify-end gap-2">
              {!isClientesFunil && divideFunilCarteira && (
                <div
                  className="inline-flex rounded-full border bg-muted/40 p-0.5"
                  role="group"
                  aria-label="Escopo do funil"
                >
                  <button
                    type="button"
                    className={cn(
                      "rounded-full px-3 py-1.5 text-xs font-medium transition-colors",
                      !filterMeusLeads
                        ? "bg-[#079ED4] text-white"
                        : "text-muted-foreground hover:text-foreground",
                    )}
                    onClick={() => {
                      setFilterMeusLeads(false);
                      setFilterCorretorId("__all__");
                    }}
                  >
                    Funil da equipe
                  </button>
                  <button
                    type="button"
                    className={cn(
                      "rounded-full px-3 py-1.5 text-xs font-medium transition-colors",
                      filterMeusLeads
                        ? "bg-[#079ED4] text-white"
                        : "text-muted-foreground hover:text-foreground",
                    )}
                    onClick={() => {
                      setFilterMeusLeads(true);
                      setFilterCorretorId("__all__");
                    }}
                  >
                    Meus leads
                  </button>
                </div>
              )}
              <FiltrosPainel
                kicker={isClientesFunil ? "Clientes" : "Funil"}
                description="Escolha equipe, corretor, prazo e período."
                confirmLabel="Ver funil"
                resultCount={leads.length}
                activeCount={
                  [
                    showTeamFilters && isAdmin && filterEquipeId !== "__all__",
                    showTeamFilters && isManager && filterCorretorId !== "__all__",
                    !isClientesFunil && divideFunilCarteira && filterMeusLeads,
                    filterMonitoramento !== "todos",
                    periodoFunilAtivo(filterPeriodo),
                  ].filter(Boolean).length
                }
                onClear={() => {
                  setFilterEquipeId("__all__");
                  setFilterCorretorId("__all__");
                  setFilterMeusLeads(false);
                  setFilterMonitoramento("todos");
                  setFilterPeriodo(periodoFunilVazio());
                }}
              >
              {showTeamFilters && isAdmin && (
                <div className="space-y-1.5">
                <Label className="flex items-center gap-1.5">
                  <Users className="size-3.5 text-[#079ED4]" />
                  Equipe
                </Label>
                <Select
                  value={filterEquipeId}
                  onValueChange={(v) => {
                    setFilterEquipeId(v);
                    setFilterCorretorId("__all__");
                  }}
                >
                  <SelectTrigger className={FILTRO_CAMPO}>
                    <SelectValue placeholder="Equipe" />
                  </SelectTrigger>
                  <SelectContent className="max-h-72">
                    <SelectItem value="__all__">Todas as equipes</SelectItem>
                    <SelectItem value="__none__">Sem equipe</SelectItem>
                    {equipes.map((eq) => (
                      <SelectItem key={eq.id} value={eq.id}>
                        {eq.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                </div>
              )}
              {showTeamFilters && isManager && (
                <div className="space-y-1.5">
                <Label className="flex items-center gap-1.5">
                  <CircleUser className="size-3.5 text-[#079ED4]" />
                  Corretor
                </Label>
                <Popover
                  open={corretorFilterOpen}
                  onOpenChange={setCorretorFilterOpen}
                >
                  <PopoverTrigger asChild>
                    <Button
                      type="button"
                      variant="outline"
                      role="combobox"
                      aria-expanded={corretorFilterOpen}
                      className={cn(FILTRO_CAMPO, "justify-between font-normal")}
                    >
                      <span className="truncate">{selectedCorretorLabel}</span>
                      <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent
                    className="w-[var(--radix-popover-trigger-width)] p-0"
                    align="start"
                    onWheel={(event) => event.stopPropagation()}
                  >
                    <Command>
                      <CommandInput placeholder="Pesquisar corretor…" />
                      <CommandList className="max-h-72">
                        <CommandEmpty>Nenhum corretor encontrado.</CommandEmpty>
                        <CommandGroup>
                          <CommandItem
                            value="todos os corretores"
                            onSelect={() => {
                              setFilterCorretorId("__all__");
                              setFilterMeusLeads(false);
                              setCorretorFilterOpen(false);
                            }}
                          >
                            <Check
                              className={cn(
                                "mr-2 h-4 w-4",
                                filterCorretorId === "__all__"
                                  ? "opacity-100"
                                  : "opacity-0",
                              )}
                            />
                            Todos os corretores
                          </CommandItem>
                          <CommandItem
                            value="sem corretor"
                            onSelect={() => {
                              setFilterCorretorId("__none__");
                              setFilterMeusLeads(false);
                              setCorretorFilterOpen(false);
                            }}
                          >
                            <Check
                              className={cn(
                                "mr-2 h-4 w-4",
                                filterCorretorId === "__none__"
                                  ? "opacity-100"
                                  : "opacity-0",
                              )}
                            />
                            Sem corretor
                          </CommandItem>
                          {corretorOptions.map((c) => (
                            <CommandItem
                              key={c.id}
                              value={`${c.name} ${c.id}`}
                              onSelect={() => {
                                setFilterCorretorId(c.id);
                                setFilterMeusLeads(false);
                                setCorretorFilterOpen(false);
                              }}
                            >
                              <Check
                                className={cn(
                                  "mr-2 h-4 w-4",
                                  filterCorretorId === c.id
                                    ? "opacity-100"
                                    : "opacity-0",
                                )}
                              />
                              <span className="truncate">{c.name}</span>
                            </CommandItem>
                          ))}
                        </CommandGroup>
                      </CommandList>
                    </Command>
                  </PopoverContent>
                </Popover>
                </div>
              )}
              {!isClientesFunil && divideFunilCarteira && (
                <Button
                  type="button"
                  variant="outline"
                  className={cn(
                    FILTRO_CAMPO,
                    "justify-start",
                    filterMeusLeads && "border-[#079ED4] bg-[#E7F4FA] text-[#0B3148]",
                  )}
                  onClick={() => {
                    setFilterMeusLeads((v) => !v);
                    setFilterCorretorId("__all__");
                  }}
                >
                  <Briefcase className="size-3.5 shrink-0 text-[#079ED4]" />
                  Meus leads
                </Button>
              )}
              <div className="space-y-1.5">
              <Label className="flex items-center gap-1.5">
                <Clock className="size-3.5 text-[#079ED4]" />
                Prazos
              </Label>
              <Select
                value={filterMonitoramento}
                onValueChange={(v) =>
                  setFilterMonitoramento(v as MonitoramentoFiltro)
                }
              >
                <SelectTrigger className={FILTRO_CAMPO}>
                  <SelectValue placeholder="Prazos" />
                </SelectTrigger>
                <SelectContent>
                  {MONITORAMENTO_FILTRO_OPTIONS.map((opt) => (
                    <SelectItem key={opt.value} value={opt.value}>
                      {opt.value === "todos" ? "Todos os prazos" : opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              </div>
              <div className="space-y-1.5 sm:col-span-2">
              <Label className="flex items-center gap-1.5">
                <CalendarDays className="size-3.5 text-[#079ED4]" />
                Período
              </Label>
              <Select
                value={filterPeriodo.periodo}
                onValueChange={(value) => {
                  const periodo = value as FunilPeriodo;
                  setFilterPeriodo((atual) => ({
                    periodo,
                    recorte: isRecorteFunilPeriodo(periodo)
                      ? snapYearMonth(
                          atual.recorte || currentYearMonth(),
                          periodo,
                        )
                      : atual.recorte,
                    data: periodo === "data" ? atual.data : "",
                    de: periodo === "personalizado" ? atual.de : "",
                    ate: periodo === "personalizado" ? atual.ate : "",
                  }));
                }}
              >
                <SelectTrigger className={FILTRO_CAMPO}>
                  <SelectValue placeholder="Período" />
                </SelectTrigger>
                <SelectContent className="max-h-72">
                  {FUNIL_PERIODO_OPTIONS.map((opt) => (
                    <SelectItem key={opt.value} value={opt.value}>
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {isRecorteFunilPeriodo(filterPeriodo.periodo) ? (
                <Select
                  value={snapYearMonth(
                    filterPeriodo.recorte,
                    filterPeriodo.periodo,
                  )}
                  onValueChange={(recorte) =>
                    setFilterPeriodo((atual) => ({ ...atual, recorte }))
                  }
                >
                  <SelectTrigger className={FILTRO_CAMPO}>
                    <SelectValue
                      placeholder={
                        FUNIL_PERIODO_RECORTE_LABEL[filterPeriodo.periodo] ??
                        "Recorte"
                      }
                    />
                  </SelectTrigger>
                  <SelectContent className="max-h-72">
                    {recortePeriodoOptions.map((opt) => (
                      <SelectItem key={opt.value} value={opt.value}>
                        {opt.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              ) : null}
              {filterPeriodo.periodo === "data" ? (
                <Input
                  type="date"
                  className={FILTRO_CAMPO}
                  value={filterPeriodo.data}
                  aria-label="Data específica"
                  onChange={(e) =>
                    setFilterPeriodo((atual) => ({
                      ...atual,
                      data: e.target.value,
                    }))
                  }
                />
              ) : null}
              {filterPeriodo.periodo === "personalizado" ? (
                <div className="grid grid-cols-2 gap-2">
                  <Input
                    type="date"
                    className={FILTRO_CAMPO}
                    value={filterPeriodo.de}
                    aria-label="Início do período"
                    onChange={(e) =>
                      setFilterPeriodo((atual) => ({
                        ...atual,
                        de: e.target.value,
                      }))
                    }
                  />
                  <Input
                    type="date"
                    className={FILTRO_CAMPO}
                    value={filterPeriodo.ate}
                    aria-label="Fim do período"
                    onChange={(e) =>
                      setFilterPeriodo((atual) => ({
                        ...atual,
                        ate: e.target.value,
                      }))
                    }
                  />
                </div>
              ) : null}
              <p className="text-[11px] leading-snug text-muted-foreground">
                Leads que chegaram no período escolhido.
              </p>
              </div>
              </FiltrosPainel>
              {isPlatformAdmin ? (
                <Button
                  size="sm"
                  asChild
                  className={cn("h-9 gap-1.5 rounded-full px-4", FUNIL_GRADIENT_BTN)}
                  style={FUNIL_GRADIENT_STYLE}
                >
                  <Link to="/tenants" search={{ novo: true }}>
                    <Plus className="size-3.5" />
                    Novo cliente
                  </Link>
                </Button>
              ) : null}
              {!isCorretor && (
                <Button
                  size="sm"
                  asChild
                  className={cn("h-9 gap-1.5 rounded-full px-4", FUNIL_GRADIENT_BTN)}
                  style={FUNIL_GRADIENT_STYLE}
                >
                  <Link
                    to="/configuracoes"
                    search={{ secao: "operacao", item: "funil" }}
                  >
                    <Settings className="size-3.5" />
                    Configurar funil
                  </Link>
                </Button>
              )}
            <div className="flex h-9 items-center overflow-hidden rounded-full border border-border/80 bg-card shadow-sm">
              <Button
                type="button"
                size="icon"
                variant="ghost"
                className="h-9 w-9 rounded-none"
                disabled={!canScrollLeft}
                aria-label="Coluna anterior"
                title="Coluna anterior"
                onClick={() => scrollBoard(-1)}
              >
                <ChevronLeft className="w-4 h-4" />
              </Button>
              <div className="h-4 w-px bg-border" />
              <Button
                type="button"
                size="icon"
                variant="ghost"
                className="h-9 w-9 rounded-none"
                disabled={!canScrollRight}
                aria-label="Próxima coluna"
                title="Próxima coluna"
                onClick={() => scrollBoard(1)}
              >
                <ChevronRight className="w-4 h-4" />
              </Button>
            </div>
          </div>
        }
      />

      {showKanbanSkeleton ? (
        <SkeletonKanban columns={Math.max(boardStages.length, 5)} />
      ) : !catalogLoading && boardStages.length === 0 ? (
        <div className="rounded-xl border border-dashed bg-muted/20 px-6 py-16 text-center">
          <p className="text-sm font-medium text-foreground">
            Nenhum funil comercial ativo neste ambiente.
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            Crie as etapas em Configurações para o kanban aparecer aqui.
          </p>
          {!isCorretor ? (
            <Button
              asChild
              className={cn("mt-4", FUNIL_GRADIENT_BTN)}
              style={FUNIL_GRADIENT_STYLE}
            >
              <Link
                to="/configuracoes"
                search={{ secao: "operacao", item: "funil" }}
              >
                Configurar funil
              </Link>
            </Button>
          ) : null}
        </div>
      ) : (
        <>
      {orphanLeads.length > 0 && (
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-500/40 bg-amber-50 px-3 py-2 text-sm text-amber-950 dark:bg-amber-950/30 dark:text-amber-100">
          <p>
            {orphanLeads.length} lead(s) ainda estão nas etapas do funil
            anterior. Eles não foram apagados.
          </p>
          {(isAdmin || isGerente) && (
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="bg-background"
              loading={recoveringStages}
              loadingText="Restaurando..."
              disabled={!funilAtivo}
              onClick={() => void recoverOrphanStages()}
            >
              <LifeBuoy className="mr-1.5 h-3.5 w-3.5" />
              Restaurar etapas aqui
            </Button>
          )}
        </div>
      )}

      <div
        ref={bindBoardRef}
        data-guia="funil-board"
        onPointerDown={onBoardPointerDown}
        className={cn(
          "flex gap-3 overflow-x-auto overflow-y-clip pb-4 -mx-6 px-6 scroll-smooth cursor-grab",
        )}
      >
        {boardStages.map((stage) => {
          const isOrphanColumn = stage.id === FORA_DO_FUNIL_STAGE;
          const stageLeads = isOrphanColumn
            ? orphanLeads
            : leads.filter((l) =>
                leadMatchesStage(l.stage, stage.id, funnelStageIds),
              );
          const cap =
            visibleByStage[stage.id] ?? FUNIL_CARDS_PER_COLUMN;
          const visibleLeads = stageLeads.slice(0, cap);
          const hiddenCount = stageLeads.length - visibleLeads.length;
          const etapaVendidos = stage.papel === "venda";
          const total = stageLeads.reduce(
            (s, l) =>
              s + (etapaVendidos ? vgvVendaLead(l) : rendaParaTotal(l.renda)),
            0,
          );
          return (
            <FunilColumnShell
              key={stage.id}
              data-funnel-stage={isOrphanColumn ? undefined : stage.id}
              title={stage.name}
              count={stageLeads.length}
              total={brl(total)}
              color={stage.color}
              orphan={isOrphanColumn}
            >
                {visibleLeads.map((l) => (
                  <Card
                    key={l.id}
                    data-lead-card={l.id}
                    onPointerDown={(e) => onCardPointerDown(e, l.id)}
                    onClick={() => openDetail(l)}
                    className={cn(
                      "rounded-xl border-black/5 p-3 cursor-grab touch-none select-none shadow-sm transition-[opacity,box-shadow,transform] duration-150 hover:-translate-y-0.5 hover:shadow-md",
                      (l.origemAtrasoLiberacao === "retrabalho" ||
                        l.triagemOrigemHerdada === "retrabalho") &&
                        "border-amber-400/70 bg-amber-50/90 ring-1 ring-amber-400/30 dark:bg-amber-950/25",
                      l.roletaRedistribuido &&
                        "border-blue-500/70 bg-blue-50/90 ring-1 ring-blue-400/40 dark:bg-blue-950/30",
                      isClientesFunil &&
                        "border-2 bg-white dark:bg-card",
                      leadMonitoramentoCardClass(l),
                    )}
                  >
                    <div className="mb-1.5 space-y-1.5">
                      <div className="table-person-name flex items-start gap-1.5 text-sm">
                        <CircleUser
                          className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted-foreground"
                          aria-hidden
                        />
                        <span className="min-w-0 break-words leading-snug">
                          {l.nome}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-1">
                        {isGerente &&
                          !isClientesFunil &&
                          isLeadCarteiraPropria(l, user?.id) && (
                            <MeuLeadBadge />
                          )}
                        <LeadOrigemLiberacaoBadge lead={l} compact />
                        {l.roletaRedistribuido ? <LeadRoletaBadge compact /> : null}
                        {(isCorretor || isGerente || user?.role === "admin" || isPlatformAdmin) &&
                        l.historicoPendente ? (
                          <span
                            className="inline-flex h-5 items-center gap-1 rounded-full bg-orange-100 px-1.5 text-orange-800"
                            title="O sistema registrou o avanço da etapa automaticamente"
                          >
                            <Bot className="h-3.5 w-3.5" aria-hidden />
                            <span className="sr-only">
                              O sistema registrou o avanço da etapa automaticamente
                            </span>
                          </span>
                        ) : null}
                        {l.tipo === "cliente" && (
                          <Badge
                            variant="outline"
                            className="h-5 px-1.5 py-0 text-[9px] border-violet-500/40 bg-violet-500/10 text-violet-700 dark:text-violet-300"
                            title={`Cliente da carteira de ${l.corretor}`}
                          >
                            Cliente
                          </Badge>
                        )}
                        {(l.propostasCount ?? 0) > 0 ? (
                          <Badge
                            variant="outline"
                            className="h-5 px-1.5 py-0 text-[9px] border-amber-500/50 bg-amber-500/15 text-amber-800 dark:text-amber-200"
                            title={
                              (l.propostasCount ?? 0) > 1
                                ? `${l.propostasCount} propostas`
                                : "Proposta criada"
                            }
                          >
                            {(l.propostasCount ?? 0) > 1
                              ? "1+"
                              : "Proposta criada"}
                          </Badge>
                        ) : null}
                        <Badge
                          className={cn(
                            "h-5 w-auto shrink-0 rounded-full px-2 py-0 text-[10px] font-semibold",
                            l.prioridade === "Alta" &&
                              "border-transparent bg-rose-100 text-rose-700",
                            l.prioridade === "Média" &&
                              "border-transparent bg-amber-100 text-amber-800",
                            l.prioridade === "Baixa" &&
                              "border-transparent bg-sky-100 text-sky-700",
                          )}
                        >
                          {l.prioridade}
                        </Badge>
                        {stage.papel === "analise" ||
                        stage.papel === "aprovado" ||
                        stage.papel === "reprovado" ||
                        stage.papel === "venda" ? (
                          <Badge
                            className={cn(
                              "h-5 w-auto shrink-0 rounded-full border-transparent px-2 py-0 text-[10px] font-semibold text-white",
                              stage.papel === "analise" && "bg-[#2E90FA]",
                              stage.papel === "aprovado" && "bg-[#12B76A]",
                              stage.papel === "reprovado" && "bg-[#F04464]",
                              stage.papel === "venda" && "bg-[#875BF7]",
                            )}
                          >
                            {stage.papel === "analise"
                              ? "Em análise"
                              : stage.papel === "aprovado"
                                ? "Aprovado"
                                : stage.papel === "reprovado"
                                  ? "Reprovado"
                                  : "Vendido"}
                          </Badge>
                        ) : null}
                      </div>
                      <DocStatusFunilTags
                        status1={l.documentacaoStatus1}
                        status2={l.documentacaoStatus2}
                        layout="split"
                      />
                    </div>
                    {isOrphanColumn && (
                      <Badge
                        variant="outline"
                        className="mb-1 h-5 px-1.5 text-[9px] border-amber-500/40 bg-amber-500/10 text-amber-800 dark:text-amber-200"
                        title="Etapa do funil anterior"
                      >
                        {l.stage}
                      </Badge>
                    )}
                    {l.analise && shouldShowAnaliseStatus(l.analise.status) && (
                      <Badge
                        variant="outline"
                        className={cn("mb-1", analiseBadgeClass(l.analise.status))}
                        title={ANALISE_STATUS_LABEL[l.analise.status]}
                      >
                        {ANALISE_STATUS_LABEL[l.analise.status]}
                      </Badge>
                    )}
                    <div className="grid grid-cols-[14px_minmax(0,1fr)_22px] items-center gap-1.5 text-xs text-muted-foreground">
                      <Phone
                        className="h-3.5 w-3.5 shrink-0"
                        aria-hidden
                      />
                      <span className="truncate">{l.telefone}</span>
                      <button
                        type="button"
                        title="Abrir WhatsApp"
                        aria-label="Abrir WhatsApp"
                        disabled={phoneDigits(l.telefone).length < 10}
                        className="inline-flex h-[22px] w-[22px] items-center justify-center rounded-full text-[#25D366] hover:bg-[#25D366]/15 disabled:pointer-events-none disabled:opacity-40"
                        onPointerDown={(e) => e.stopPropagation()}
                        onClick={(e) => {
                          e.stopPropagation();
                          openLeadWhatsApp(l.telefone);
                        }}
                      >
                        <FaWhatsapp className="h-3.5 w-3.5" aria-hidden />
                      </button>
                    </div>
                    {l.tipo === "cliente" &&
                      !isCorretor &&
                      !isPlatformAdmin &&
                      !isClientesFunil && (
                      <div className="text-[10px] text-violet-600 dark:text-violet-300 mt-1">
                        Carteira de {l.corretor.split(" ")[0]}
                      </div>
                    )}
                    <div className="mt-1.5 grid grid-cols-[14px_minmax(0,1fr)_22px] items-center gap-1.5">
                      <Banknote
                        className="h-3.5 w-3.5 shrink-0 text-muted-foreground"
                        aria-hidden
                      />
                      <span
                        className="text-sm font-semibold leading-tight text-primary"
                        title={etapaVendidos ? "VGV da venda" : "Renda"}
                      >
                        {etapaVendidos ? vgvVendaExibicao(l) : rendaExibicao(l)}
                      </span>
                    </div>
                    <EmpreendimentosInteresseChips interesses={l.interesses} />
                    <div className="flex items-center justify-between mt-2 pt-2 border-t text-[11px] text-muted-foreground">
                      {isPlatformAdmin ? (
                        <ConverterLeadButton leadId={l.id} leadNome={l.nome} />
                      ) : (
                        <div className="flex min-w-0 items-center gap-1">
                          <User className="w-3 h-3 shrink-0" />
                          <span className="truncate">{l.corretor.split(" ")[0]}</span>
                        </div>
                      )}
                      <div className="flex shrink-0 items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {l.updatedAt}
                      </div>
                    </div>
                    <div className="mt-2 flex w-full flex-col gap-1.5">
                      <div className="flex w-full flex-row gap-1.5">
                        {l.tipo === "lead" &&
                        !isClientesFunil &&
                        !isPlatformAdmin &&
                        !clienteNoMenu ? (
                          <TornarClienteButton
                            compact
                            leadId={l.id}
                            leadNome={l.nome}
                            onConverted={applyLead}
                          />
                        ) : null}
                        <button
                          type="button"
                          className="flex h-7 min-w-0 flex-1 items-center justify-center gap-1 rounded-md border border-border/70 bg-muted/30 px-1.5 text-[11px] font-medium text-foreground hover:border-primary/30 hover:bg-muted/60"
                          onPointerDown={(e) => e.stopPropagation()}
                          onClick={(e) => {
                            e.stopPropagation();
                            openTriagemFromCard(l);
                          }}
                        >
                          <ClipboardList
                            className="h-3 w-3 text-primary"
                            aria-hidden
                          />
                          Triagem
                        </button>
                        {canReassign &&
                        leadPodeRedistribuir(
                          l,
                          funnelStages.find((s) => s.id === l.stage)?.papel,
                        ) ? (
                          <button
                            type="button"
                            className="flex h-7 min-w-0 flex-1 items-center justify-center gap-1 rounded-md border border-border/70 bg-muted/30 px-1.5 text-[11px] font-medium text-foreground hover:border-primary/30 hover:bg-muted/60"
                            onPointerDown={(e) => e.stopPropagation()}
                            onClick={(e) => {
                              e.stopPropagation();
                              setReassignLead(l);
                            }}
                          >
                            <UserRoundCog
                              className="h-3 w-3 text-primary"
                              aria-hidden
                            />
                            Reatribuir
                          </button>
                        ) : null}
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <button
                              type="button"
                              title="Mais ações"
                              aria-label="Mais ações"
                              className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-border/70 bg-muted/30 text-foreground hover:border-primary/30 hover:bg-muted/60"
                              onPointerDown={(e) => e.stopPropagation()}
                              onClick={(e) => e.stopPropagation()}
                            >
                              <MoreHorizontal className="h-3.5 w-3.5" />
                            </button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent
                            align="end"
                            className="w-52"
                            onPointerDown={(e) => e.stopPropagation()}
                            onClick={(e) => e.stopPropagation()}
                          >
                            {clienteNoMenu &&
                            l.tipo === "lead" &&
                            !isClientesFunil ? (
                              <DropdownMenuItem
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setClienteLead(l);
                                }}
                              >
                                <UserRoundPlus className="mr-2 h-4 w-4" />
                                Cliente
                              </DropdownMenuItem>
                            ) : null}
                            <DropdownMenuItem
                              onClick={(e) => {
                                e.stopPropagation();
                                setArquivosLead(l);
                              }}
                            >
                              <Upload className="mr-2 h-4 w-4" />
                              Documentação
                            </DropdownMenuItem>
                            {canContratos ? (
                              <DropdownMenuItem
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setContratoLead(l);
                                }}
                              >
                                <FileText className="mr-2 h-4 w-4" />
                                Contratos
                              </DropdownMenuItem>
                            ) : null}
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              className="text-destructive focus:text-destructive"
                              onClick={(e) => {
                                e.stopPropagation();
                                setLostMotivo("");
                                setLostMotivoOutro("");
                                setLostTarget(l);
                              }}
                            >
                              <Trash2 className="mr-2 h-4 w-4" />
                              Dar perda
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                      <LeadFunilAlerta
                        lead={l}
                        onUpdated={(next) => {
                          const atualizado = decorateLeadMonitoramento(next);
                          applyLead(atualizado);
                          setDetailLead((cur) =>
                            cur && cur.id === atualizado.id ? atualizado : cur,
                          );
                          setTriagemLead((cur) =>
                            cur && cur.id === atualizado.id ? atualizado : cur,
                          );
                          setReassignLead((cur) =>
                            cur && cur.id === atualizado.id ? atualizado : cur,
                          );
                        }}
                      />
                    </div>
                  </Card>
                ))}
                {hiddenCount > 0 ? (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-8 w-full text-xs"
                    onClick={() =>
                      setVisibleByStage((prev) => ({
                        ...prev,
                        [stage.id]: cap + FUNIL_CARDS_PER_COLUMN,
                      }))
                    }
                  >
                    Carregar mais 100
                    {hiddenCount > FUNIL_CARDS_PER_COLUMN
                      ? ` · restam ${hiddenCount}`
                      : ` (${hiddenCount})`}
                  </Button>
                ) : null}
            </FunilColumnShell>
          );
        })}
      </div>
        </>
      )}

      {typeof document !== "undefined" &&
        createPortal(
          <div
            ref={dragOverlayRef}
            className="pointer-events-none fixed left-0 top-0 z-[200] hidden will-change-transform"
            style={{ transform: "translate3d(0, 0, 0)" }}
          />,
          document.body,
        )}

      <LeadDetalheDialog
        lead={detailLead}
        open={!!detailLead}
        onOpenChange={(o) => {
          if (!o) {
            if (openLeadId) dismissedOpenLeadId.current = openLeadId;
            setDetailLead(null);
          }
        }}
        onUpdated={(next) => {
          const atualizado = decorateLeadMonitoramento(next);
          applyLead(atualizado);
          setDetailLead(atualizado);
        }}
        showCorretor={!isCorretor && !isPlatformAdmin}
        showMeuLeadBadge={Boolean(
          isGerente &&
          !isClientesFunil &&
          detailLead &&
          isLeadCarteiraPropria(detailLead, user?.id),
        )}
        inatividadeFallback={
          funilAtivo
            ? formatPrazoUnidade(
                funilAtivo.inatividadeValor,
                funilAtivo.inatividadeUnidade,
              )
            : undefined
        }
        onAddAtividade={
          canWriteTriagem && canAgenda && detailLead
            ? () => openAtividade(detailLead)
            : undefined
        }
        monitoramentoSlot={
          detailLead ? (
            <LeadFunilAlerta
              lead={detailLead}
              onUpdated={(next) => {
                applyLead(next);
                setDetailLead(next);
              }}
            />
          ) : null
        }
        moreActions={
          detailLead
            ? [
          ...(canWriteTriagem
            ? [
                {
                  label: "Registrar histórico",
                  icon: ClipboardList,
                  onClick: () => openManualTriagem(detailLead),
                },
              ]
            : []),
          ...(canReassign &&
          leadPodeRedistribuir(
            detailLead,
            funnelStages.find((s) => s.id === detailLead.stage)?.papel,
          )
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
            label: "Dar perda",
            destructive: true,
            onClick: openLostFromDetail,
          },
            ]
            : undefined
        }
        onSelectStage={(stage) => void moveDetailToStage(stage)}
        stageControl={
          detailLead ? (
          <Select
            value={detailLead.stage}
            onValueChange={(v) => void moveDetailToStage(v)}
          >
            <SelectTrigger className="h-9">
              <SelectValue placeholder="Etapa" />
            </SelectTrigger>
            <SelectContent>
              {funnelStages.map((s) => (
                <SelectItem key={s.id} value={s.id}>
                  {s.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          ) : null
        }
      />

      <LeadReatribuirDialog
        lead={reassignLead}
        open={!!reassignLead}
        onOpenChange={(o) => {
          if (!o) setReassignLead(null);
        }}
        onReassigned={(next) => {
          applyLead(next);
          setDetailLead((cur) => (cur && cur.id === next.id ? next : cur));
          setTriagemLead((cur) => (cur && cur.id === next.id ? next : cur));
        }}
      />

      <Dialog
        open={!!fichaEntrada && vendaDireta}
        onOpenChange={(open) => !open && !fichaSaving && setFichaEntrada(null)}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Entrar em análise</DialogTitle>
            <DialogDescription>
              {fichaEntrada
                ? `Escolha o empreendimento de ${fichaEntrada.lead.nome}. A construtora vem junto.`
                : null}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label>Empreendimento</Label>
              <Select
                value={fichaEmpreendimentoId}
                onValueChange={(id) => {
                  setFichaEmpreendimentoId(id);
                  setFichaConstrutoraId(construtoraDoEmpreendimento(id));
                }}
              >
                <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
                <SelectContent>
                  {empreendimentos.map((item) => (
                    <SelectItem key={item.id} value={item.id}>{item.nome}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Construtora</Label>
              <Input
                readOnly
                value={
                  construtoras.find((item) => item.id === construtoraDoEmpreendimento(fichaEmpreendimentoId))?.nome
                  ?? "Selecione o empreendimento"
                }
              />
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" disabled={fichaSaving} onClick={() => setFichaEntrada(null)}>
              Cancelar
            </Button>
            <Button type="button" disabled={fichaSaving} onClick={() => void confirmarAnaliseDireta()}>
              Confirmar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={!!negociacaoAlvo}
        onOpenChange={(open) =>
          !open && !negociacaoSaving && setNegociacaoAlvo(null)
        }
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Criar proposta?</DialogTitle>
            <DialogDescription>
              {negociacaoAlvo
                ? `${negociacaoAlvo.lead.nome} vai para ${
                    funnelStages.find((s) => s.id === negociacaoAlvo.stage)?.name ??
                    "Negociação"
                  }. Quer criar uma proposta agora?`
                : null}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={negociacaoSaving}
              onClick={() => void confirmarNegociacao(false)}
            >
              Não, só mover
            </Button>
            <Button
              type="button"
              disabled={negociacaoSaving}
              onClick={() => void confirmarNegociacao(true)}
            >
              Sim, criar proposta
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={!!propostaAlvo}
        onOpenChange={(open) => !open && !fichaSaving && setPropostaAlvo(null)}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Proposta</DialogTitle>
            <DialogDescription>
              {propostaAlvo
                ? `Quer registrar uma proposta de ${propostaAlvo.lead.nome} agora? Se pular, a pergunta volta na venda.`
                : null}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            {propostasDiretas.length > 0 ? (
              <div className="space-y-1.5">
                <Label>Proposta existente</Label>
                <Select value={propostaId} onValueChange={setPropostaId}>
                  <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
                  <SelectContent>
                    {propostasDiretas.map((item) => (
                      <SelectItem key={item.id} value={item.id}>
                        {rotuloProposta(item)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            ) : null}
            <div className="space-y-1.5">
              <Label>Ou crie uma com o valor</Label>
              <Input
                inputMode="numeric"
                placeholder="R$ 0,00"
                value={propostaValor}
                onChange={(ev) => {
                  setPropostaValor(maskMoneyInput(ev.target.value));
                  setPropostaId("");
                }}
              />
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" disabled={fichaSaving} onClick={() => void confirmarPropostaDireta(true)}>
              Seguir sem proposta
            </Button>
            <Button type="button" disabled={fichaSaving} onClick={() => void confirmarPropostaDireta(false)}>
              Registrar e avançar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={!!vendaDiretaAlvo}
        onOpenChange={(open) => !open && !fichaSaving && setVendaDiretaAlvo(null)}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Registrar venda</DialogTitle>
            <DialogDescription>
              {vendaDiretaAlvo
                ? `Informe o VGV, a data e confirme o empreendimento de ${vendaDiretaAlvo.lead.nome}.`
                : null}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label>Empreendimento</Label>
              <Select value={vendaDiretaEmpId} onValueChange={setVendaDiretaEmpId}>
                <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
                <SelectContent>
                  {empreendimentos.map((item) => (
                    <SelectItem key={item.id} value={item.id}>{item.nome}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Construtora</Label>
              <Input
                readOnly
                value={
                  construtoras.find((item) => item.id === construtoraDoEmpreendimento(vendaDiretaEmpId))?.nome
                  ?? "Selecione o empreendimento"
                }
              />
            </div>
            <div className="space-y-1.5">
              <Label>VGV</Label>
              <Input
                inputMode="numeric"
                placeholder="R$ 0,00"
                value={vendaVgv}
                onChange={(ev) => setVendaVgv(maskMoneyInput(ev.target.value))}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Data da venda</Label>
              <Input
                type="date"
                value={vendaDiretaData}
                onChange={(ev) => setVendaDiretaData(ev.target.value)}
              />
            </div>
            <div className="space-y-3 rounded-lg border p-3">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-medium">Outra parte da venda</p>
                  <p className="text-xs text-muted-foreground">
                    Ative para incluir outro corretor e gerente e repartir o VGV.
                  </p>
                </div>
                <Button
                  type="button"
                  variant={outraParteAtiva ? "default" : "outline"}
                  onClick={() => {
                    const ligar = !outraParteAtiva;
                    setOutraParteAtiva(ligar);
                    if (ligar && vendaDiretaAlvo) {
                      const gerenteId = gerenteIdOfCorretorFunil(
                        vendaDiretaAlvo.lead.corretorId ?? "",
                      );
                      setParticipantesVenda(
                        participantesDaParteAtual(
                          vendaDiretaAlvo.lead.corretorId,
                          gerenteId,
                        ),
                      );
                    }
                  }}
                >
                  Ativar
                </Button>
              </div>
              {outraParteAtiva ? (
                <VendaParticipantesFields
                  participantes={participantesVenda}
                  onChange={setParticipantesVenda}
                  corretores={docCorretoresFunil}
                  gerentes={[
                    ...new Map(
                      [
                        ...equipes.map((equipe) => equipe.gerente),
                        ...docCorretoresFunil.filter(
                          (item) => item.role === "gerente",
                        ),
                        ...docCorretoresFunil
                          .map((item) => item.gerente)
                          .filter((item): item is { id: string; name: string } =>
                            Boolean(item),
                          ),
                      ].map((item) => [item.id, item]),
                    ).values(),
                  ]}
                  gerenteIdOfCorretor={gerenteIdOfCorretorFunil}
                />
              ) : null}
            </div>
            <div className="flex items-center justify-between gap-3 rounded-lg border p-3">
              <div>
                <p className="text-sm font-medium">Venda sem proposta</p>
                <p className="text-xs text-muted-foreground">
                  Desligado, escolha uma proposta antes de confirmar.
                </p>
              </div>
              <Switch
                checked={vendaSemProposta}
                onCheckedChange={setVendaSemProposta}
                aria-label="Registrar a venda sem proposta"
              />
            </div>
            {vendaSemProposta ? null : (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <Label>Proposta</Label>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="h-7 px-2 text-xs"
                    onClick={() => setCriarProposta(true)}
                  >
                    <Plus className="mr-1 size-3.5" />
                    Criar proposta
                  </Button>
                </div>
                <Popover open={propostaPickerOpen} onOpenChange={setPropostaPickerOpen}>
                  <PopoverTrigger asChild>
                    <Button
                      type="button"
                      variant="outline"
                      role="combobox"
                      className="h-9 w-full justify-between px-3 font-normal"
                    >
                      <span className="truncate">
                        {propostasDiretas.find((item) => item.id === propostaId)
                          ? rotuloProposta(propostasDiretas.find((item) => item.id === propostaId)!)
                          : "Buscar proposta"}
                      </span>
                      <ChevronsUpDown className="ml-2 size-4 shrink-0 opacity-50" />
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-[var(--radix-popover-trigger-width)] p-0" align="start">
                    <Command>
                      <CommandInput placeholder="Buscar empreendimento, lead ou unidade" />
                      <CommandList>
                        <CommandEmpty>Nenhuma proposta encontrada.</CommandEmpty>
                        <CommandGroup>
                          {propostasDiretas.map((item) => (
                            <CommandItem
                              key={item.id}
                              value={`${item.clienteNome ?? ""} ${item.lead?.nome ?? ""} ${item.empreendimento?.nome ?? ""} ${item.construtora?.nome ?? ""}`}
                              onSelect={() => {
                                setPropostaId(item.id);
                                setPropostaPickerOpen(false);
                              }}
                            >
                              <Check className={cn("mr-2 size-4", propostaId === item.id ? "opacity-100" : "opacity-0")} />
                              <span className="truncate">{rotuloProposta(item)}</span>
                            </CommandItem>
                          ))}
                        </CommandGroup>
                      </CommandList>
                    </Command>
                  </PopoverContent>
                </Popover>
              </div>
            )}
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" disabled={fichaSaving} onClick={() => setVendaDiretaAlvo(null)}>
              Cancelar
            </Button>
            <Button type="button" disabled={fichaSaving} onClick={() => void confirmarVendaDireta()}>
              Confirmar venda
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <PropostaCadastroDialog
        open={criarPropostaVenda && !!vendaConferencia}
        seed={{
          nome: vendaConferencia?.lead.nome,
          leadId: vendaConferencia?.lead.id,
          construtoraId: vendaConferencia?.doc.construtoraId ?? vendaConferencia?.lead.construtoraId ?? undefined,
          empreendimentoId: vendaConferencia?.doc.empreendimentoId ?? vendaConferencia?.lead.empreendimentoId ?? undefined,
          corretorId: vendaConferencia?.lead.corretorId ?? undefined,
          valor: vendaVgv || undefined,
        }}
        onOpenChange={(open) => {
          if (!open) setCriarPropostaVenda(false);
        }}
        onCreated={(proposta) => {
          setVendaPropostas((prev) => [
            proposta,
            ...prev.filter((item) => item.id !== proposta.id),
          ]);
          setVendaPropostaId(proposta.id);
          const valorAtual = parseOptionalMoneyInput(vendaVgv);
          if (valorAtual == null || valorAtual === 0) {
            setVendaVgv(formatMoneyInput(proposta.valor));
          }
          setCriarPropostaVenda(false);
          toast.success("Proposta criada e vinculada nesta venda.");
        }}
      />

      <PropostaCadastroDialog
        open={!!propostaDoFunil}
        seed={{
          nome: propostaDoFunil?.nome,
          leadId: propostaDoFunil?.id,
          construtoraId: propostaDoFunil?.construtoraId ?? undefined,
          empreendimentoId: propostaDoFunil?.empreendimentoId ?? undefined,
          corretorId: propostaDoFunil?.corretorId ?? undefined,
        }}
        onOpenChange={(open) => {
          if (!open) setPropostaDoFunil(null);
        }}
        onCreated={() => {
          setPropostaDoFunil(null);
          toast.success("Proposta criada.");
        }}
      />

      <PropostaCadastroDialog
        open={criarProposta && !!vendaDiretaAlvo}
        seed={{
          nome: vendaDiretaAlvo?.lead.nome,
          leadId: vendaDiretaAlvo?.lead.id,
          construtoraId: vendaDiretaAlvo?.lead.construtoraId ?? undefined,
          empreendimentoId: vendaDiretaEmpId || vendaDiretaAlvo?.lead.empreendimentoId || undefined,
          corretorId: vendaDiretaAlvo?.lead.corretorId ?? undefined,
          valor: vendaVgv || undefined,
        }}
        onOpenChange={(open) => {
          if (!open) setCriarProposta(false);
        }}
        onCreated={(proposta) => {
          setPropostasDiretas((prev) => [
            proposta,
            ...prev.filter((item) => item.id !== proposta.id),
          ]);
          setPropostaId(proposta.id);
          setCriarProposta(false);
        }}
      />

      <Dialog open={!!fichaEntrada && !vendaDireta} onOpenChange={(open) => !open && !fichaSaving && setFichaEntrada(null)}>
        <DialogContent className={fichaEntrada?.comStatus ? "max-w-lg" : "max-w-md"}>
          <DialogHeader>
            <DialogTitle>
              {fichaEntrada?.comStatus ? "Avançar etapa" : "Entrar em análise"}
            </DialogTitle>
            <DialogDescription>
              {fichaEntrada
                ? fichaUsado
                  ? fichaEntrada.comStatus
                    ? `Informe a fonte e os dois status de ${fichaEntrada.lead.nome}. Construtora e empreendimento ficaram opcionais.`
                    : `Informe a fonte de ${fichaEntrada.lead.nome}. Construtora e empreendimento ficaram opcionais.`
                  : fichaEntrada.comStatus
                    ? `Informe a construtora, o empreendimento, a fonte e os dois status de ${fichaEntrada.lead.nome}. Sem isso o lead não avança.`
                    : `Informe a construtora, o empreendimento e a fonte de ${fichaEntrada.lead.nome}. Os três são obrigatórios.`
                : null}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3" key={fichaEntrada?.lead.id ?? "ficha"}>
            <Button
              type="button"
              variant={fichaUsado ? "default" : "outline"}
              className="w-full"
              disabled={fichaSaving}
              aria-pressed={fichaUsado}
              onClick={() => setFichaUsado((atual) => !atual)}
            >
              {fichaUsado ? "Imóvel usado ligado" : "Imóvel usado"}
            </Button>
            <div className="space-y-1.5">
              <Label>
                Construtora{fichaUsado ? " (opcional)" : ""}
              </Label>
              <Select
                value={fichaConstrutoraId}
                onValueChange={(id) => {
                  setFichaConstrutoraId(id);
                  setFichaEmpreendimentoId("");
                }}
              >
                <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
                <SelectContent>
                  {construtoras.map((item) => (
                    <SelectItem key={item.id} value={item.id}>{item.nome}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>
                Empreendimento{fichaUsado ? " (opcional)" : ""}
              </Label>
              <Select
                value={fichaEmpreendimentoId}
                onValueChange={(id) => {
                  const item = itemCatalogoFicha(id);
                  setFichaEmpreendimentoId(id);
                  setFichaUsado(Boolean(item?.usado));
                  if (item?.construtoraId) setFichaConstrutoraId(item.construtoraId);
                }}
              >
                <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
                <SelectContent>
                  {catalogoFichaDaConstrutora.length === 0 ? (
                    <SelectItem value="__none__" disabled>
                      {fichaConstrutoraId
                        ? "Nenhum imóvel vinculado a esta construtora"
                        : "Nenhum imóvel disponível"}
                    </SelectItem>
                  ) : (
                    catalogoFichaDaConstrutora.map((item) => (
                      <SelectItem key={item.value} value={item.value}>
                        {item.nome}
                      </SelectItem>
                    ))
                  )}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Fonte</Label>
              <Select value={fichaFonte} onValueChange={setFichaFonte}>
                <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
                <SelectContent>
                  {documentacaoFontes.map((label) => (
                    <SelectItem key={label} value={label}>{label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            {fichaEntrada?.comStatus ? (
              <>
                <div className="space-y-1.5">
                  <Label>Status da análise</Label>
                  <Select value={statusEtapa1} onValueChange={setStatusEtapa1}>
                    <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
                    <SelectContent>
                      {documentacaoStatus1.map((label) => (
                        <SelectItem key={label} value={label}>{label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label>Status do andamento</Label>
                  <Select value={statusEtapa2} onValueChange={setStatusEtapa2}>
                    <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
                    <SelectContent>
                      {documentacaoStatus2.map((label) => (
                        <SelectItem key={label} value={label}>{label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                {fichaEntrada.perguntarProposta &&
                statusPedeProposta(statusEtapa1) ? (
                  <div className="space-y-2 rounded-xl border bg-background/70 px-3 py-3">
                    <Label>Criar proposta?</Label>
                    <p className="text-xs text-muted-foreground">
                      {fichaEntrada.lead.nome} vai para{" "}
                      {funnelStages.find((s) => s.id === fichaEntrada.stage)
                        ?.name ?? "Negociação"}
                      . Quer criar uma proposta agora?
                    </p>
                    <div className="flex flex-wrap gap-2">
                      <Button
                        type="button"
                        size="sm"
                        variant={
                          negociacaoCriarProposta === false
                            ? "default"
                            : "outline"
                        }
                        disabled={fichaSaving}
                        onClick={() => setNegociacaoCriarProposta(false)}
                      >
                        Não, só mover
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant={
                          negociacaoCriarProposta === true
                            ? "default"
                            : "outline"
                        }
                        disabled={fichaSaving}
                        onClick={() => setNegociacaoCriarProposta(true)}
                      >
                        Sim, criar proposta
                      </Button>
                    </div>
                  </div>
                ) : null}
              </>
            ) : null}
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" disabled={fichaSaving} onClick={() => setFichaEntrada(null)}>
              Cancelar
            </Button>
            <Button type="button" disabled={fichaSaving} onClick={() => void confirmarEntradaAnalise()}>
              {fichaEntrada?.comStatus ? "Avançar" : "Abrir ficha"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!statusEtapa} onOpenChange={(open) => !open && !fichaSaving && setStatusEtapa(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>
              {funnelStages.find((s) => s.id === statusEtapa?.stage)?.name ?? "Status da etapa"}
            </DialogTitle>
            <DialogDescription>
              {statusEtapa
                ? statusEtapa.perguntarProposta
                  ? `Escolha o status da análise e o status do andamento de ${statusEtapa.lead.nome}. Reprovado envia o lead para a etapa de reprovado. Se seguir para negociação, diga se quer criar a proposta agora.`
                  : `Escolha o status da análise e o status do andamento de ${statusEtapa.lead.nome}. Reprovado envia o lead para a etapa de reprovado.`
                : null}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label>Status da análise</Label>
              <Select value={statusEtapa1} onValueChange={setStatusEtapa1}>
                <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
                <SelectContent>
                  {documentacaoStatus1.map((label) => (
                    <SelectItem key={label} value={label}>{label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Status do andamento</Label>
              <Select value={statusEtapa2} onValueChange={setStatusEtapa2}>
                <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
                <SelectContent>
                  {documentacaoStatus2.map((label) => (
                    <SelectItem key={label} value={label}>{label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            {statusEtapa?.perguntarProposta &&
            statusPedeProposta(statusEtapa1) ? (
              <div className="space-y-2 rounded-xl border bg-background/70 px-3 py-3">
                <Label>Criar proposta?</Label>
                <p className="text-xs text-muted-foreground">
                  {statusEtapa.lead.nome} vai para{" "}
                  {funnelStages.find((s) => s.id === statusEtapa.stage)?.name ??
                    "Negociação"}
                  . Quer criar uma proposta agora?
                </p>
                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant={
                      negociacaoCriarProposta === false ? "default" : "outline"
                    }
                    disabled={fichaSaving}
                    onClick={() => setNegociacaoCriarProposta(false)}
                  >
                    Não, só mover
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant={
                      negociacaoCriarProposta === true ? "default" : "outline"
                    }
                    disabled={fichaSaving}
                    onClick={() => setNegociacaoCriarProposta(true)}
                  >
                    Sim, criar proposta
                  </Button>
                </div>
              </div>
            ) : null}
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" disabled={fichaSaving} onClick={() => setStatusEtapa(null)}>
              Cancelar
            </Button>
            <Button type="button" disabled={fichaSaving} onClick={() => void confirmarStatusEtapa()}>
              Salvar status
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={escolhaVenda != null}
        onOpenChange={(open) => {
          if (!open && !fichaSaving) setEscolhaVenda(null);
        }}
      >
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Qual proposta entra na venda?</DialogTitle>
            <DialogDescription>
              {escolhaVenda && escolhaVenda.propostas.length > 1
                ? `${escolhaVenda.lead.nome} tem mais de uma proposta. A escolhida fica aceita. As outras ficam recusadas.`
                : `${escolhaVenda?.lead.nome ?? "Este lead"} ainda não tem proposta para a venda.`}
            </DialogDescription>
          </DialogHeader>
          <div className="max-h-80 space-y-2 overflow-y-auto">
            {escolhaVenda?.propostas.map((item) => (
              <div key={item.id} className="rounded-xl border px-3 py-2 text-sm">
                <p className="font-medium">{brl(item.valor)}</p>
                <p className="text-muted-foreground">
                  {item.construtora?.nome ?? "Sem construtora"}
                  {" · "}
                  {item.empreendimento?.nome ?? "Sem empreendimento"}
                </p>
                <div className="mt-2 flex gap-2">
                  <Button
                    type="button"
                    size="sm"
                    disabled={fichaSaving}
                    onClick={() => {
                      if (!escolhaVenda) return;
                      void (async () => {
                        setFichaSaving(true);
                        try {
                          await definirPropostaDaVenda(item.id, escolhaVenda.propostas);
                          const alvo = escolhaVenda;
                          setEscolhaVenda(null);
                          await seguirParaVenda(alvo.lead, alvo.stage);
                        } catch (err) {
                          toast.error(
                            err instanceof ApiError
                              ? err.message
                              : "Não foi possível escolher a proposta.",
                          );
                        } finally {
                          setFichaSaving(false);
                        }
                      })();
                    }}
                  >
                    Esta entra na venda
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      void navigate({ to: "/propostas", search: { id: item.id } });
                    }}
                  >
                    Editar
                  </Button>
                </div>
              </div>
            ))}
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                if (!escolhaVenda) return;
                void navigate({
                  to: "/propostas",
                  search: { lead: escolhaVenda.lead.id },
                });
              }}
            >
              Nova proposta
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <FormDialogShell
        open={!!vendaConferencia}
        onOpenChange={(open) => {
          if (!open && !fichaSaving) {
            setVendaConferencia(null);
            setCriarPropostaVenda(false);
          }
        }}
        icon={<Banknote className="size-5" />}
        title="Conferir a venda"
        description="Revise a ficha, escolha a proposta se quiser e informe o valor antes de confirmar."
        centered
        footer={
          <FormDialogActions>
            <Button type="button" variant="outline" disabled={fichaSaving} onClick={() => setVendaConferencia(null)}>
              Cancelar
            </Button>
            <Button type="button" disabled={fichaSaving} onClick={() => void confirmarVenda()}>
              Confirmar venda
            </Button>
          </FormDialogActions>
        }
      >
        {vendaConferencia ? (
          <FormDialogBody className="space-y-4">
            <FormSection
              icon={<User className="size-4" />}
              title={vendaConferencia.doc.nome}
              description="Dados da ficha que entram nesta venda."
            >
              <div className="grid gap-3 sm:grid-cols-2">
                <DetailField label="Construtora" value={vendaConferencia.doc.construtora?.nome ?? "—"} />
                <DetailField label="Empreendimento" value={vendaConferencia.doc.empreendimento?.nome ?? "—"} />
                <DetailField label="Quem abriu" value={vendaConferencia.doc.autor.name} />
                <DetailField label="Gerente" value={vendaConferencia.doc.gerente?.name ?? "—"} />
              </div>
            </FormSection>

            <FormSection
              icon={<User className="size-4" />}
              title="Outra parte da venda"
              description="Ative para incluir outro corretor e gerente e repartir o VGV."
            >
              <div className="flex items-center justify-between gap-3">
                <p className="text-sm text-muted-foreground">
                  Sem ativar, a venda fica com o corretor e o gerente atuais.
                </p>
                <Button
                  type="button"
                  variant={outraParteAtiva ? "default" : "outline"}
                  onClick={() => {
                    const ligar = !outraParteAtiva;
                    setOutraParteAtiva(ligar);
                    if (ligar) {
                      const corretorId =
                        vendaConferencia.doc.corretorId ??
                        vendaConferencia.lead.corretorId;
                      const gerenteId =
                        vendaConferencia.doc.gerenteId ??
                        gerenteIdOfCorretorFunil(corretorId ?? "");
                      setParticipantesVenda(
                        participantesDaParteAtual(corretorId, gerenteId),
                      );
                    }
                  }}
                >
                  Ativar
                </Button>
              </div>
              {outraParteAtiva ? (
                <VendaParticipantesFields
                  participantes={participantesVenda}
                  onChange={setParticipantesVenda}
                  corretores={docCorretoresFunil}
                  gerentes={[
                    ...new Map(
                      [
                        ...equipes.map((equipe) => equipe.gerente),
                        ...docCorretoresFunil.filter(
                          (item) => item.role === "gerente",
                        ),
                        ...docCorretoresFunil
                          .map((item) => item.gerente)
                          .filter((item): item is { id: string; name: string } =>
                            Boolean(item),
                          ),
                      ].map((item) => [item.id, item]),
                    ).values(),
                  ]}
                  gerenteIdOfCorretor={gerenteIdOfCorretorFunil}
                />
              ) : null}
            </FormSection>

            <FormSection
              icon={<ClipboardList className="size-4" />}
              title="Status da ficha"
              description="Ajuste a análise e o andamento antes de fechar a venda."
            >
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label>Status da análise</Label>
                  <Select value={vendaStatus1} onValueChange={setVendaStatus1}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {documentacaoStatus1.map((label) => (
                        <SelectItem key={label} value={label}>{label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label>Status do andamento</Label>
                  <Select value={vendaStatus2} onValueChange={setVendaStatus2}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {documentacaoStatus2.map((label) => (
                        <SelectItem key={label} value={label}>{label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </FormSection>

            <FormSection
              icon={<FileText className="size-4" />}
              title="Proposta"
              description="A proposta é opcional. Ative a exigência só quando a venda precisar dela."
              action={
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => setCriarPropostaVenda(true)}
                >
                  <Plus className="mr-1 size-3.5" />
                  Criar proposta
                </Button>
              }
            >
              <div className="flex items-center justify-between gap-3 rounded-xl border bg-background/70 px-3 py-3">
                <div>
                  <p className="text-sm font-medium">Exigir proposta nesta venda</p>
                  <p className="text-xs text-muted-foreground">
                    {vendaExigirProposta
                      ? "Ligado: a venda só confirma com uma proposta vinculada."
                      : "Desligado: a venda pode seguir sem proposta."}
                  </p>
                </div>
                <Switch
                  checked={vendaExigirProposta}
                  onCheckedChange={setVendaExigirProposta}
                  aria-label="Exigir proposta nesta venda"
                />
              </div>
              <div className="space-y-1.5">
                <Label>Proposta do lead</Label>
                <Select
                  value={vendaPropostaId || "__none__"}
                  onValueChange={(value) => {
                    const id = value === "__none__" ? "" : value;
                    setVendaPropostaId(id);
                    const escolhida = vendaPropostas.find((item) => item.id === id);
                    const valorAtual = parseOptionalMoneyInput(vendaVgv);
                    if (escolhida && (valorAtual == null || valorAtual === 0)) {
                      setVendaVgv(formatMoneyInput(escolhida.valor));
                    }
                  }}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione a proposta" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__none__">Sem proposta</SelectItem>
                    {vendaPropostas.map((item) => (
                      <SelectItem key={item.id} value={item.id}>
                        {item.codigo} · {brl(item.valor)} · {rotuloProposta(item)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {vendaPropostas.length === 0 ? (
                  <p className="text-xs text-muted-foreground">
                    Este lead ainda não tem proposta. Crie uma para vincular aqui.
                  </p>
                ) : null}
              </div>
            </FormSection>

            <FormSection
              icon={<Banknote className="size-4" />}
              title="Fechamento"
              description="Informe o valor e, se precisar, ajuste a observação."
            >
              <div className="space-y-1.5">
                <Label>Valor da venda</Label>
                <Input
                  value={vendaVgv}
                  onChange={(e) => setVendaVgv(maskMoneyInput(e.target.value))}
                  placeholder="0,00"
                />
              </div>
              <div className="space-y-1.5">
                <Label>Observação</Label>
                <Textarea value={vendaObs} onChange={(e) => setVendaObs(e.target.value)} rows={3} />
              </div>
            </FormSection>
          </FormDialogBody>
        ) : null}
      </FormDialogShell>

      <AlertDialog
        open={!!lostTarget}
        onOpenChange={(o) => {
          if (!o) {
            setLostTarget(null);
            setLostMotivo("");
            setLostMotivoOutro("");
          }
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Por que este lead foi perdido?</AlertDialogTitle>
            <AlertDialogDescription>
              {lostTarget
                ? lostTarget.tipo === "cliente"
                  ? `${lostTarget.nome} sairá do funil e da carteira, e irá para Perda de cliente (visível só para o corretor).`
                  : `${lostTarget.nome} sairá do funil e das listas operacionais, e irá para Leads Perdidos (visível só para o administrador).`
                : null}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="py-1">
            <LostMotivoFields
              value={lostMotivo}
              outroValue={lostMotivoOutro}
              onChange={setLostMotivo}
              onOutroChange={setLostMotivoOutro}
              selectId="funil-lost-motivo"
              outroId="funil-motivo-outro"
            />
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault();
                void confirmLost();
              }}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Confirmar perda
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <TornarClienteDialog
        lead={clienteLead}
        onClose={() => setClienteLead(null)}
        onConverted={applyLead}
      />

      <FormDialogShell
        open={Boolean(arquivosLead)}
        onOpenChange={(open) => {
          if (!open) setArquivosLead(null);
        }}
        icon={<Upload className="size-5" />}
        title="Documentação"
        description={
          arquivosLead
            ? `Envie e consulte os documentos de ${arquivosLead.nome}.`
            : "Envie e consulte os documentos do lead."
        }
        contentClassName="px-4 py-5 sm:px-6"
      >
        {arquivosLead ? (
          <DocumentacoesLeadPanel
            leadId={arquivosLead.id}
            leadResumo={{
              nome: arquivosLead.nome,
              cpf: arquivosLead.cpf,
              telefone: arquivosLead.telefone,
              email: arquivosLead.email,
              empreendimento:
                arquivosLead.empreendimento?.nome ??
                interessesAtivos(arquivosLead.interesses).find(
                  (item) => item.empreendimento?.nome,
                )?.empreendimento?.nome ??
                null,
            }}
          />
        ) : null}
      </FormDialogShell>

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

      <TriagemFunilDialog
        lead={triagemLead}
        open={Boolean(triagemLead)}
        onOpenChange={(open) => {
          if (!open) setTriagemLead(null);
        }}
        stageName={(slug) =>
          slug ? (funnelStages.find((s) => s.id === slug)?.name ?? slug) : "—"
        }
        canWrite={canWriteTriagem}
        onOpenDetails={openDetailFromTriagem}
        onLeadTouched={() => {
          void refreshLeads({ silent: true });
        }}
      />

      <LeadAtividadeDialog
        prompt={atividadePrompt}
        onClose={() => setAtividadePrompt(null)}
        onCreated={(leadId) => afterAtividadeCreated(leadId)}
      />

      <Dialog
        open={Boolean(triagemPrompt)}
        onOpenChange={(open) => {
          if (!open && triagemPrompt && !triagemSaving) {
            void skipTriagemHistory();
          }
        }}
      >
        <DialogContent className="max-h-[90vh] max-w-lg gap-5 overflow-y-auto">
          <DialogHeader>
            <div className="flex items-start gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground">
                <ClipboardList className="h-5 w-5" />
              </div>
              <div className="space-y-1">
                <DialogTitle>Registrar histórico</DialogTitle>
                <DialogDescription>
                  Guarde o contato desta mudança de etapa. Sem o relato, a etapa
                  continua e o histórico fica só com a movimentação.
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>
          <HistoricoRegistroForm
            value={triagemTipo}
            onChange={setTriagemTipo}
            texto={triagemTexto}
            onTextoChange={setTriagemTexto}
            textoId="funil-historico-texto"
            disabled={triagemSaving}
            leadNome={triagemPrompt?.leadNome}
            deEtapa={triagemPrompt?.fromStageName}
            paraEtapa={triagemPrompt?.stageName}
            permitirCompromisso={canAgenda}
            marcarCompromisso={triagemCompromissoOn}
            onMarcarCompromisso={setTriagemCompromissoOn}
            compromisso={triagemCompromisso}
            onCompromisso={setTriagemCompromisso}
            compromissoId="funil-historico-compromisso"
          />
          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              type="button"
              variant="outline"
              disabled={triagemSaving}
              onClick={() => void skipTriagemHistory()}
            >
              Não, obrigado
            </Button>
            <Button
              type="button"
              disabled={triagemSaving}
              onClick={() => void saveTriagemHistory()}
            >
              {triagemSaving && (
                <Loader2 className="w-4 h-4 mr-1 animate-spin" />
              )}
              Salvar histórico
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={Boolean(manualTriagem)}
        onOpenChange={(open) => {
          if (!open && !manualTriagemSaving) closeManualTriagem();
        }}
      >
        <DialogContent className="max-h-[90vh] max-w-lg gap-5 overflow-y-auto">
          <DialogHeader>
            <div className="flex items-start gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground">
                <ClipboardList className="h-5 w-5" />
              </div>
              <div className="space-y-1">
                <DialogTitle>Registrar histórico</DialogTitle>
                <DialogDescription>
                  Anote um contato sem mover o lead de etapa.
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>
          <HistoricoRegistroForm
            value={manualTriagemTipo}
            onChange={setManualTriagemTipo}
            texto={manualTriagemTexto}
            onTextoChange={setManualTriagemTexto}
            textoId="funil-manual-historico-texto"
            disabled={manualTriagemSaving}
            leadNome={manualTriagem?.leadNome}
            permitirCompromisso={canAgenda}
            marcarCompromisso={manualCompromissoOn}
            onMarcarCompromisso={setManualCompromissoOn}
            compromisso={manualCompromisso}
            onCompromisso={setManualCompromisso}
            compromissoId="funil-manual-compromisso"
          />
          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              type="button"
              variant="outline"
              disabled={manualTriagemSaving}
              onClick={closeManualTriagem}
            >
              Cancelar
            </Button>
            <Button
              type="button"
              disabled={manualTriagemSaving}
              onClick={() => void saveManualTriagem()}
            >
              {manualTriagemSaving && (
                <Loader2 className="w-4 h-4 mr-1 animate-spin" />
              )}
              Registrar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

const ANALISTA_COLUMNS: {
  id: AnaliseStatus;
  label: string;
}[] = [
  { id: "pendente", label: "Pendente" },
  { id: "em_analise", label: "Em análise" },
  { id: "aprovado", label: "Aprovado" },
  { id: "reprovado", label: "Reprovado" },
];

function AnalistaFunilBoard() {
  const navigate = useNavigate();
  const {
    documentacaoFontes,
    documentacaoStatus1,
    documentacaoStatus2,
    addItem,
  } = useCatalog();
  const fonteOptions = documentacaoFontes;
  const status1Options = documentacaoStatus1;
  const status2Options = documentacaoStatus2;

  const [items, setItems] = useState<Analise[]>([]);
  const [loading, setLoading] = useState(true);
  const showAnalistaSkeleton = useDeferredLoading(loading && items.length === 0);
  const [docPrompt, setDocPrompt] = useState<Analise | null>(null);
  const [docOpen, setDocOpen] = useState(false);
  const [docTarget, setDocTarget] = useState<Analise | null>(null);
  const [docSaving, setDocSaving] = useState(false);
  const [docFonte, setDocFonte] = useState("Outro");
  const [docStatus1, setDocStatus1] = useState("Em análise");
  const [docStatus2, setDocStatus2] = useState("Andamento");
  const [docObs, setDocObs] = useState("");
  const [docTemEntrada, setDocTemEntrada] = useState(false);
  const [docValorEntrada, setDocValorEntrada] = useState("");
  const [docTemFgts, setDocTemFgts] = useState(false);
  const [docValorFgts, setDocValorFgts] = useState("");
  const [docTemDependente, setDocTemDependente] = useState(false);
  const [quickCatalogOpen, setQuickCatalogOpen] = useState<
    null | "documentacao_fonte" | "documentacao_status1" | "documentacao_status2"
  >(null);
  const [quickCatalogLabel, setQuickCatalogLabel] = useState("");
  const [quickCatalogSaving, setQuickCatalogSaving] = useState(false);
  const [parecerTarget, setParecerTarget] = useState<Analise | null>(null);
  const [parecerStatus, setParecerStatus] = useState<AnaliseStatus>("aprovado");
  const [parecerTexto, setParecerTexto] = useState("");
  const [parecerSaving, setParecerSaving] = useState(false);
  const [vgvModalOpen, setVgvModalOpen] = useState(false);
  const [vgvValor, setVgvValor] = useState("");
  const fichaGuiadaAnalista =
    getSession()?.tenant?.modules?.fichaAnaliseGuiada === true;
  const [statusFichaOpen, setStatusFichaOpen] = useState(false);
  const [statusFicha1, setStatusFicha1] = useState("Aprovado");
  const [statusFicha2, setStatusFicha2] = useState("Andamento");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setItems(await fetchAnalises());
    } catch (err) {
      toast.error(
        err instanceof ApiError
          ? err.message
          : "Não foi possível carregar a fila de análise.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleAssumir(item: Analise) {
    try {
      const updated = await assumirAnalise(item.id);
      setItems((prev) => prev.map((a) => (a.id === updated.id ? updated : a)));
      toast.success("Processo assumido (Em análise).");
      setDocPrompt(updated);
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : "Não foi possível assumir.",
      );
    }
  }

  /** Evita auto-registro quando o usuário escolhe preencher o formulário. */
  const skipAutoDocRef = useRef(false);

  function defaultDocFonte() {
    return pickCatalogLabel(fonteOptions, ["Outro"]);
  }

  function defaultDocStatus1() {
    return pickCatalogLabel(status1Options, ["Em análise"]);
  }

  function defaultDocStatus2() {
    return pickCatalogLabel(status2Options, ["Andamento"]);
  }

  async function autoRegisterDoc(item: Analise) {
    try {
      const existing = await fetchDocumentacoes();
      // Uma ficha por lead: se corretor/gerente já registrou, não cria outra.
      if (existing.some((d) => d.leadId === item.leadId)) {
        toast.success("Documentação já existente para este cliente.");
        return;
      }
      const created = await createDocumentacao({
        leadId: item.leadId,
        nome: item.nome,
        construtoraId: item.lead.construtoraId,
        empreendimentoId: item.lead.empreendimentoId,
        fonte: defaultDocFonte(),
        status1: defaultDocStatus1(),
        status2: defaultDocStatus2(),
        corretorId: item.lead.corretorId,
        vgv: null,
        obs: null,
        dataAnalise: new Date().toISOString().slice(0, 10),
        temEntrada: item.temEntrada,
        valorEntrada: item.temEntrada ? item.valorEntrada : null,
        temFgts: item.temFgts,
        valorFgts: item.temFgts ? item.valorFgts : null,
        temDependente: item.temDependente,
      });
      toast.success("Documentação registrada automaticamente.");
      void celebrateAfterDocumentacao({
        corretorId: created.corretorId ?? item.lead.corretorId,
        docCreated: true,
        becameVendido: isStatusVendido(created.status2),
      });
    } catch (err) {
      toast.error(
        err instanceof ApiError
          ? err.message
          : "Não foi possível registrar a documentação automaticamente.",
      );
    }
  }

  function openDocForm(item: Analise) {
    setDocTarget(item);
    setDocFonte(defaultDocFonte());
    setDocStatus1(defaultDocStatus1());
    setDocStatus2(defaultDocStatus2());
    setDocObs("");
    setDocTemEntrada(item.temEntrada);
    setDocValorEntrada(
      item.valorEntrada != null ? formatMoneyInput(item.valorEntrada) : "",
    );
    setDocTemFgts(item.temFgts);
    setDocValorFgts(
      item.valorFgts != null ? formatMoneyInput(item.valorFgts) : "",
    );
    setDocTemDependente(item.temDependente);
    setDocOpen(true);
  }

  async function saveQuickCatalog() {
    if (!quickCatalogOpen) return;
    const label = quickCatalogLabel.trim();
    if (!label) {
      toast.error("Informe um nome.");
      return;
    }
    setQuickCatalogSaving(true);
    try {
      const count =
        quickCatalogOpen === "documentacao_fonte"
          ? fonteOptions.length
          : quickCatalogOpen === "documentacao_status1"
            ? status1Options.length
            : status2Options.length;
      await addItem({
        type: quickCatalogOpen,
        label,
        color: nextCatalogColor(count),
      });
      if (quickCatalogOpen === "documentacao_fonte") setDocFonte(label);
      if (quickCatalogOpen === "documentacao_status1") setDocStatus1(label);
      if (quickCatalogOpen === "documentacao_status2") setDocStatus2(label);
      setQuickCatalogOpen(null);
      setQuickCatalogLabel("");
      toast.success(`"${label}" adicionado.`);
    } catch (err) {
      toast.error(
        err instanceof ApiError
          ? err.message
          : "Não foi possível adicionar.",
      );
    } finally {
      setQuickCatalogSaving(false);
    }
  }

  async function saveDoc() {
    if (!docTarget) return;
    setDocSaving(true);
    try {
      const created = await createDocumentacao({
        leadId: docTarget.leadId,
        nome: docTarget.nome,
        construtoraId: docTarget.lead.construtoraId,
        empreendimentoId: docTarget.lead.empreendimentoId,
        fonte: docFonte,
        status1: docStatus1,
        status2: docStatus2,
        corretorId: docTarget.lead.corretorId,
        vgv: null,
        obs: docObs.trim() || null,
        dataAnalise: new Date().toISOString().slice(0, 10),
        temEntrada: docTemEntrada,
        valorEntrada: docTemEntrada
          ? parseOptionalMoneyInput(docValorEntrada)
          : null,
        temFgts: docTemFgts,
        valorFgts: docTemFgts
          ? parseOptionalMoneyInput(docValorFgts)
          : null,
        temDependente: docTemDependente,
      });
      toast.success("Documentação registrada.");
      void celebrateAfterDocumentacao({
        corretorId: created.corretorId ?? docTarget.lead.corretorId,
        docCreated: true,
        becameVendido: isStatusVendido(created.status2 ?? docStatus2),
      });
      setDocOpen(false);
      setDocTarget(null);
      void navigate({ to: "/documentacao" });
    } catch (err) {
      toast.error(
        err instanceof ApiError
          ? err.message
          : "Não foi possível registrar a documentação.",
      );
    } finally {
      setDocSaving(false);
    }
  }

  async function saveParecer() {
    if (!parecerTarget) return;
    if (fichaGuiadaAnalista && (parecerStatus === "aprovado" || parecerStatus === "reprovado")) {
      setStatusFicha1(parecerStatus === "aprovado" ? "Aprovado" : "Reprovado");
      setStatusFicha2("Andamento");
      setStatusFichaOpen(true);
      return;
    }
    if (parecerStatus === "aprovado") {
      setVgvValor("");
      setVgvModalOpen(true);
      return;
    }
    await commitParecer(null);
  }

  async function confirmarStatusFicha() {
    if (!parecerTarget) return;
    if (!statusFicha1 || !statusFicha2) {
      toast.error("Selecione os dois status.");
      return;
    }
    setParecerSaving(true);
    try {
      const docs = await fetchDocumentacoes();
      const doc = docs.find((item) => item.leadId === parecerTarget.leadId);
      if (!doc) {
        toast.error("Abra a ficha levando o lead para a análise antes do parecer.");
        return;
      }
      if (doc.autor.id !== getSession()?.id) {
        toast.error("Só quem abriu a ficha pode atualizar estes status.");
        return;
      }
      await updateDocumentacao(doc.id, {
        status1: statusFicha1,
        status2: statusFicha2,
      });
      setStatusFichaOpen(false);
      await commitParecer(null);
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : "Não foi possível atualizar a ficha.",
      );
    } finally {
      setParecerSaving(false);
    }
  }

  async function confirmParecerComVgv() {
    const vgv = parseOptionalMoneyInput(vgvValor);
    if (vgv == null) {
      toast.error("Informe o VGV do processo.");
      return;
    }
    if (vgv < 0) {
      toast.error("VGV inválido.");
      return;
    }
    setVgvModalOpen(false);
    await commitParecer(vgv);
  }

  async function commitParecer(vgv: number | null) {
    if (!parecerTarget) return;
    setParecerSaving(true);
    try {
      const updated = await updateAnalise(parecerTarget.id, {
        status: parecerStatus,
        parecer: parecerTexto.trim() || null,
        ...(vgv != null ? { vgv } : {}),
      });
      setItems((prev) => prev.map((a) => (a.id === updated.id ? updated : a)));
      toast.success(
        parecerStatus === "aprovado"
          ? "Processo aprovado — documentação e VGV atualizados."
          : "Processo reprovado — documentação atualizada.",
      );
      setParecerTarget(null);
      setVgvModalOpen(false);
      setVgvValor("");
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : "Não foi possível salvar.",
      );
    } finally {
      setParecerSaving(false);
    }
  }

  return (
    <div>
      <PageHeader
        title="Fila de Análise"
        description="Processos de toda a imobiliária: em análise e com resultado."
        actions={
          <Button size="sm" variant="outline" asChild>
            <Link to="/resultado">Abrir Análise</Link>
          </Button>
        }
      />

      {showAnalistaSkeleton ? (
        <SkeletonKanban columns={ANALISTA_COLUMNS.length} />
      ) : (
        <div className="flex gap-3 overflow-x-auto pb-4 -mx-6 px-6">
          {ANALISTA_COLUMNS.map((col) => {
            const colItems = items.filter((i) => i.status === col.id);
            return (
              <FunilColumnShell
                key={col.id}
                title={col.label}
                count={colItems.length}
                color="#334155"
              >
                  {colItems.map((item) => (
                    <Card key={item.id} className="space-y-2 rounded-xl border-black/5 p-3 shadow-sm">
                      <div className="text-sm font-semibold text-foreground/80 truncate">
                        {item.nome}
                      </div>
                      <div className="text-[11px] text-muted-foreground truncate">
                        {item.lead.tipo === "cliente" ? "Cliente · " : ""}
                        {item.lead.corretor?.name ?? "Sem responsável"}
                        {item.lead.corretor?.role === "gerente"
                          ? " (Gerente)"
                          : item.lead.corretor?.role === "admin"
                            ? " (Admin)"
                            : ""}
                        {item.lead.empreendimento
                          ? ` · ${item.lead.empreendimento.nome}`
                          : ""}
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {col.id === "pendente" && (
                          <Button
                            size="sm"
                            className="h-7 text-xs"
                            onClick={() => void handleAssumir(item)}
                          >
                            Assumir
                          </Button>
                        )}
                        {col.id === "em_analise" && (
                          <>
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-7 text-xs"
                              onClick={() => openDocForm(item)}
                            >
                              Documentação
                            </Button>
                            <Button
                              size="sm"
                              className="h-7 text-xs"
                              onClick={() => {
                                setParecerTarget(item);
                                setParecerStatus("aprovado");
                                setParecerTexto(item.parecer ?? "");
                              }}
                            >
                              Parecer
                            </Button>
                          </>
                        )}
                      </div>
                    </Card>
                  ))}
              </FunilColumnShell>
            );
          })}
        </div>
      )}

      <AlertDialog
        open={Boolean(docPrompt)}
        onOpenChange={(open) => {
          if (open) return;
          const target = docPrompt;
          setDocPrompt(null);
          if (!skipAutoDocRef.current && target) {
            void autoRegisterDoc(target);
          }
          skipAutoDocRef.current = false;
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Registrar documentação?</AlertDialogTitle>
            <AlertDialogDescription>
              {docPrompt
                ? `O processo de ${docPrompt.nome} foi assumido. Deseja registrar a documentação agora? Construtora e empreendimento já vêm do lead. Se preferir depois, a documentação será criada automaticamente com valores padrão.`
                : null}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Agora não</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (!docPrompt) return;
                skipAutoDocRef.current = true;
                const target = docPrompt;
                setDocPrompt(null);
                openDocForm(target);
              }}
            >
              Registrar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <FormDialogShell
        open={docOpen}
        onOpenChange={setDocOpen}
        icon={<ClipboardList className="w-5 h-5" />}
        title="Registrar documentação"
        description={
          docTarget
            ? `${docTarget.nome} · dados do lead já preenchidos`
            : undefined
        }
      >
        <FormDialogBody>
          <FormSection title="Do processo (automático)">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
              <DetailField
                label="Corretor"
                value={docTarget?.lead.corretor?.name ?? "—"}
              />
              <DetailField
                label="Gerente"
                value={
                  docTarget?.lead.corretor?.equipe?.gerente.name ?? "—"
                }
              />
              <DetailField
                label="Construtora"
                value={docTarget?.lead.construtora?.nome ?? "—"}
              />
              <DetailField
                label="Empreendimento"
                value={docTarget?.lead.empreendimento?.nome ?? "—"}
              />
            </div>
          </FormSection>
          <FormSection title="Dados restantes">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <Label>Fonte</Label>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-7 px-2 text-xs"
                    onClick={() => {
                      setQuickCatalogLabel("");
                      setQuickCatalogOpen("documentacao_fonte");
                    }}
                  >
                    <Plus className="w-3.5 h-3.5 mr-1" />
                    Nova
                  </Button>
                </div>
                <Select value={docFonte} onValueChange={setDocFonte}>
                  <SelectTrigger>
                    <SelectValue />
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
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <Label>Status 1</Label>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-7 px-2 text-xs"
                    onClick={() => {
                      setQuickCatalogLabel("");
                      setQuickCatalogOpen("documentacao_status1");
                    }}
                  >
                    <Plus className="w-3.5 h-3.5 mr-1" />
                    Novo
                  </Button>
                </div>
                <Select value={docStatus1} onValueChange={setDocStatus1}>
                  <SelectTrigger>
                    <SelectValue />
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
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <Label>Status 2</Label>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-7 px-2 text-xs"
                    onClick={() => {
                      setQuickCatalogLabel("");
                      setQuickCatalogOpen("documentacao_status2");
                    }}
                  >
                    <Plus className="w-3.5 h-3.5 mr-1" />
                    Novo
                  </Button>
                </div>
                <Select value={docStatus2} onValueChange={setDocStatus2}>
                  <SelectTrigger>
                    <SelectValue />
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
              <div className="space-y-3 sm:col-span-2 rounded-lg border border-border/60 p-3">
                <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                  Condições do cliente
                </p>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-3">
                      <Label htmlFor="doc-tem-entrada">Tem entrada?</Label>
                      <Switch
                        id="doc-tem-entrada"
                        checked={docTemEntrada}
                        onCheckedChange={(checked) => {
                          setDocTemEntrada(checked);
                          if (!checked) setDocValorEntrada("");
                        }}
                      />
                    </div>
                    {docTemEntrada && (
                      <Input
                        inputMode="numeric"
                        placeholder="0,00"
                        value={docValorEntrada}
                        onChange={(e) =>
                          setDocValorEntrada(maskMoneyInput(e.target.value))
                        }
                      />
                    )}
                  </div>
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-3">
                      <Label htmlFor="doc-tem-fgts">Tem FGTS?</Label>
                      <Switch
                        id="doc-tem-fgts"
                        checked={docTemFgts}
                        onCheckedChange={(checked) => {
                          setDocTemFgts(checked);
                          if (!checked) setDocValorFgts("");
                        }}
                      />
                    </div>
                    {docTemFgts && (
                      <Input
                        inputMode="numeric"
                        placeholder="0,00"
                        value={docValorFgts}
                        onChange={(e) =>
                          setDocValorFgts(maskMoneyInput(e.target.value))
                        }
                      />
                    )}
                  </div>
                </div>
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <Label>OBS</Label>
                <Input
                  value={docObs}
                  onChange={(e) => setDocObs(e.target.value)}
                />
              </div>
            </div>
          </FormSection>
        </FormDialogBody>
        <FormDialogActions>
          <Button
            type="button"
            variant="outline"
            onClick={() => setDocOpen(false)}
          >
            Cancelar
          </Button>
          <Button
            type="button"
            disabled={docSaving}
            onClick={() => void saveDoc()}
          >
            {docSaving && <Loader2 className="w-4 h-4 mr-1 animate-spin" />}
            Salvar documentação
          </Button>
        </FormDialogActions>
      </FormDialogShell>

      <Dialog
        open={Boolean(parecerTarget) && !vgvModalOpen && !statusFichaOpen}
        onOpenChange={(o) => {
          if (!o) {
            setParecerTarget(null);
            setVgvModalOpen(false);
            setVgvValor("");
          }
        }}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Parecer da análise</DialogTitle>
            <DialogDescription>{parecerTarget?.nome}</DialogDescription>
          </DialogHeader>
          <div className="grid gap-3">
            <div className="space-y-1.5">
              <Label>Resultado</Label>
              <Select
                value={parecerStatus}
                onValueChange={(v) => setParecerStatus(v as AnaliseStatus)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="aprovado">Aprovado</SelectItem>
                  <SelectItem value="reprovado">Reprovado</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Parecer</Label>
              <Input
                value={parecerTexto}
                onChange={(e) => setParecerTexto(e.target.value)}
                placeholder="Observações do parecer"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setParecerTarget(null)}>
              Cancelar
            </Button>
            <Button disabled={parecerSaving} onClick={() => void saveParecer()}>
              {parecerSaving && (
                <Loader2 className="w-4 h-4 mr-1 animate-spin" />
              )}
              Salvar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={statusFichaOpen} onOpenChange={(open) => !parecerSaving && setStatusFichaOpen(open)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>
              {parecerStatus === "aprovado" ? "Aprovado" : "Reprovado"}
            </DialogTitle>
            <DialogDescription>
              Escolha o status da análise e o status do andamento. A ficha já aberta será atualizada.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label>Status da análise</Label>
              <Select value={statusFicha1} onValueChange={setStatusFicha1}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {status1Options.map((label) => (
                    <SelectItem key={label} value={label}>{label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Status do andamento</Label>
              <Select value={statusFicha2} onValueChange={setStatusFicha2}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {status2Options.map((label) => (
                    <SelectItem key={label} value={label}>{label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" disabled={parecerSaving} onClick={() => setStatusFichaOpen(false)}>
              Cancelar
            </Button>
            <Button type="button" disabled={parecerSaving} onClick={() => void confirmarStatusFicha()}>
              Salvar status
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={vgvModalOpen}
        onOpenChange={(o) => {
          if (!o) {
            setVgvModalOpen(false);
            setVgvValor("");
          }
        }}
      >
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Informe o VGV</DialogTitle>
            <DialogDescription>
              {parecerTarget
                ? `Valor geral de vendas do processo de ${parecerTarget.nome}. Esse valor atualiza a documentação e os indicadores.`
                : null}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-1.5 py-1">
            <Label htmlFor="parecer-vgv">VGV (R$)</Label>
            <Input
              id="parecer-vgv"
              inputMode="numeric"
              placeholder="0,00"
              value={vgvValor}
              onChange={(e) => setVgvValor(maskMoneyInput(e.target.value))}
              autoFocus
            />
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setVgvModalOpen(false);
                setVgvValor("");
              }}
            >
              Voltar
            </Button>
            <Button
              type="button"
              disabled={parecerSaving}
              onClick={() => void confirmParecerComVgv()}
            >
              {parecerSaving && (
                <Loader2 className="w-4 h-4 mr-1 animate-spin" />
              )}
              Confirmar aprovação
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={Boolean(quickCatalogOpen)}
        onOpenChange={(o) => !o && setQuickCatalogOpen(null)}
      >
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>
              {quickCatalogOpen === "documentacao_fonte"
                ? "Nova fonte"
                : quickCatalogOpen === "documentacao_status1"
                  ? "Novo status 1"
                  : "Novo status 2"}
            </DialogTitle>
            <DialogDescription>
              O item fica disponível na fila do analista e em Configurações.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-1.5">
            <Label>Nome</Label>
            <Input
              value={quickCatalogLabel}
              onChange={(e) => setQuickCatalogLabel(e.target.value)}
              autoFocus
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  void saveQuickCatalog();
                }
              }}
            />
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setQuickCatalogOpen(null)}
            >
              Cancelar
            </Button>
            <Button
              type="button"
              disabled={quickCatalogSaving}
              onClick={() => void saveQuickCatalog()}
            >
              {quickCatalogSaving && (
                <Loader2 className="w-4 h-4 mr-1 animate-spin" />
              )}
              Adicionar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
