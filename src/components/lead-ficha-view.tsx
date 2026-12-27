import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { LeadCadastroOrigemBadge } from "@/components/lead-cadastro-origem";
import {
  ArrowLeft,
  ArrowUpRight,
  Banknote,
  Check,
  ChevronRight,
  ClipboardList,
  Clock,
  Download,
  Eye,
  FileText,
  Building2,
  Home,
  Mail,
  Megaphone,
  MoreHorizontal,
  Phone,
  Send,
  Share2,
  Trash2,
  Upload,
  UserRound,
  Users,
  Wallet,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { FaWhatsapp } from "react-icons/fa";
import { IdSearchSelect } from "@/components/id-search-select";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { DocumentacoesLeadPanel } from "@/components/documentacoes-lead-panel";
import { LeadChamadasPanel } from "@/components/lead-chamadas-panel";
import { DocumentacaoPropostaPainel } from "@/components/documentacao-proposta-painel";
import { catalogColorToChartHex } from "@/lib/catalog-colors";
import { apiFetch } from "@/lib/api";
import { fetchPropostas } from "@/lib/propostas-api";
import { LeadWhatsappChat } from "@/components/lead-whatsapp-chat";
import { MeuLeadBadge } from "@/components/meu-lead-badge";
import { LeadRoletaBadge } from "@/components/lead-origem-liberacao-badge";
import {
  HistoryTimeline,
  MAX_TRIAGEM_TEXTO,
  formatTriagemWhen,
} from "@/components/triagem-history-timeline";
import type { ArquivoHistoricoItem } from "@/lib/arquivos-api";
import {
  brl,
  interessesAtivos,
  rendaExibicao,
  rotuloInteresseAlvo,
  type Lead,
  type LeadConjuge,
  type LeadEmpreendimentoInteresse,
} from "@/lib/crm-types";
import { fetchCaptacaoImoveis } from "@/lib/captacao-api";
import { fetchEmpreendimentos } from "@/lib/empreendimentos-api";
import {
  addLeadInteresseApi,
  fetchLeadImoveisCompativeis,
  mapApiLead,
  type LeadImovelCompativel,
} from "@/lib/leads-api";
import { toast } from "sonner";
import { formatMoneyInput } from "@/lib/money-input";
import { formatDateTimePt } from "@/lib/lead-monitoramento";
import { formatPhone } from "@/lib/phone";
import type { TriagemEvent } from "@/lib/triagem-api";
import { cn, userFacingError } from "@/lib/utils";
import { getSession } from "@/lib/auth";
import { LeadAtribuicaoHistorico } from "@/components/lead-atribuicao-historico";

export type LeadFieldKey =
  | "nome"
  | "telefone"
  | "email"
  | "origem"
  | "cidade"
  | "bairro"
  | "renda"
  | "tipoRenda"
  | "estadoCivil"
  | "orcamentoMax"
  | "cpf"
  | "rg";

export type LeadConjugeFieldKey = keyof LeadConjuge;

type FichaAction = {
  label: string;
  onClick: () => void;
  icon?: LucideIcon;
  destructive?: boolean;
  disabled?: boolean;
};

const TABS = ["Dados", "Ligações", "Atividade", "Triagem", "WhatsApp", "Proposta", "Documentações", "Distribuição"] as const;

const FILTERS = [
  { id: "todos", label: "Todos" },
  { id: "relato", label: "Relatos da triagem" },
  { id: "envio", label: "Arquivos enviados" },
  { id: "visualizacao", label: "Visualizações" },
  { id: "download", label: "Downloads" },
  { id: "compartilhamento", label: "Compartilhamentos" },
  { id: "exclusao", label: "Exclusões" },
];

type HistoryKind = (typeof FILTERS)[number]["id"];

function fileKind(tipo: string): HistoryKind {
  if (tipo === "upload") return "envio";
  if (tipo === "visualizar") return "visualizacao";
  if (tipo === "download" || tipo === "download_zip") return "download";
  if (tipo === "excluir") return "exclusao";
  if (tipo === "compartilhar_email" || tipo.startsWith("share")) return "compartilhamento";
  return "envio";
}

function fileMeta(tipo: string): { title: string; icon: LucideIcon; tone: string } {
  switch (fileKind(tipo)) {
    case "visualizacao":
      return { title: "Arquivo visualizado", icon: Eye, tone: "bg-violet-500" };
    case "download":
      return { title: "Arquivo baixado", icon: Download, tone: "bg-cyan-600" };
    case "exclusao":
      return { title: "Arquivo excluído", icon: Trash2, tone: "bg-rose-500" };
    case "compartilhamento":
      return { title: "Arquivo compartilhado", icon: Share2, tone: "bg-indigo-500" };
    default:
      return { title: "Arquivo enviado", icon: Upload, tone: "bg-sky-500" };
  }
}

function fileDetail(ev: ArquivoHistoricoItem) {
  if (ev.nomes.length) return ev.nomes.join(", ");
  if (ev.arquivo) return ev.arquivo;
  if (ev.email) return ev.email;
  return "Arquivo";
}

function initials(nome: string) {
  return nome
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

type EtapaFunil = {
  id: string;
  name: string;
  papel?: string | null;
  color?: string | null;
  index?: number;
};

function corDaEtapaVisivel(stage: EtapaFunil, total: number) {
  if (stage.color) return catalogColorToChartHex(stage.color);
  return corDaEtapa(stage.index ?? 0, total);
}

function basicStages(
  stages: EtapaFunil[],
  currentIndex: number,
) {
  const tagged = stages.map((stage, index) => ({ ...stage, index }));
  if (tagged.length <= 6) return tagged;
  const wanted = new Set<number>([0, tagged.length - 1]);
  if (currentIndex >= 0) wanted.add(currentIndex);
  for (let i = 0; i < 6; i++) {
    wanted.add(Math.round((i / 5) * (tagged.length - 1)));
  }
  let indexes = [...wanted].sort((a, b) => a - b);
  while (indexes.length > 6) {
    const drop = indexes
      .filter((index) => index !== 0 && index !== tagged.length - 1 && index !== currentIndex)
      .sort((a, b) => Math.abs(b - currentIndex) - Math.abs(a - currentIndex))[0];
    if (drop == null) break;
    indexes = indexes.filter((index) => index !== drop);
  }
  return indexes.map((index) => tagged[index]);
}

const FUNIL_CORES = ["#12B76A", "#06B6D4", "#2E90FA", "#875BF7", "#EE46BC", "#F04464"];

function mixHex(from: string, to: string, amount: number) {
  const parse = (hex: string) => [
    Number.parseInt(hex.slice(1, 3), 16),
    Number.parseInt(hex.slice(3, 5), 16),
    Number.parseInt(hex.slice(5, 7), 16),
  ];
  const [ar, ag, ab] = parse(from);
  const [br, bg, bb] = parse(to);
  const channel = (a: number, b: number) => Math.round(a + (b - a) * amount);
  return `#${[channel(ar, br), channel(ag, bg), channel(ab, bb)]
    .map((value) => value.toString(16).padStart(2, "0"))
    .join("")}`;
}

function corDaEtapa(index: number, total: number) {
  if (total <= 1) return FUNIL_CORES[0];
  const pos = (index / (total - 1)) * (FUNIL_CORES.length - 1);
  const base = Math.min(Math.floor(pos), FUNIL_CORES.length - 2);
  return mixHex(FUNIL_CORES[base], FUNIL_CORES[base + 1], pos - base);
}

function daysSince(iso?: string | null) {
  if (!iso) return null;
  const time = new Date(iso).getTime();
  if (!Number.isFinite(time)) return null;
  return Math.max(0, Math.floor((Date.now() - time) / 86_400_000));
}

export function LeadFichaView({
  lead,
  stages,
  funnelName,
  email,
  temTelefone,
  showMeuLeadBadge,
  equipe,
  onBack,
  onSelectStage,
  onChangePrioridade,
  onSaveField,
  onToggleConjuge,
  onSaveConjuge,
  onCall,
  onWhatsApp,
  perdaAction,
  moreActions,
  primaryAction,
  triagemTexto,
  onTriagemTexto,
  onRegistrarTriagem,
  triagemSaving,
  podeTriagem,
  events,
  eventsLoading,
  stageLabel,
  onEventUpdated,
  fileEvents,
  onArquivosActivity,
  hasWhatsapp,
  onLeadUpdated,
}: {
  lead: Lead;
  stages: EtapaFunil[];
  funnelName?: string | null;
  email: string;
  temTelefone: boolean;
  showMeuLeadBadge?: boolean;
  equipe?: string | null;
  onBack: () => void;
  onSelectStage?: (stageId: string) => void;
  onChangePrioridade?: (prioridade: Lead["prioridade"]) => void;
  onSaveField?: (field: LeadFieldKey, value: string) => Promise<void>;
  onToggleConjuge?: (ativo: boolean) => Promise<void>;
  onSaveConjuge?: (field: LeadConjugeFieldKey, value: string) => Promise<void>;
  onCall: () => void;
  onWhatsApp: () => void;
  perdaAction?: FichaAction;
  moreActions: FichaAction[];
  primaryAction?: ReactNode;
  triagemTexto: string;
  onTriagemTexto: (value: string) => void;
  onRegistrarTriagem: () => void;
  triagemSaving: boolean;
  podeTriagem: boolean;
  events: TriagemEvent[];
  eventsLoading: boolean;
  stageLabel: (slug: string | null) => string;
  onEventUpdated: (event: TriagemEvent) => void;
  fileEvents: ArquivoHistoricoItem[];
  onArquivosActivity: () => void;
  hasWhatsapp: boolean;
  onLeadUpdated?: (lead: Lead) => void;
}) {
  const isAdmin = getSession()?.role === "admin";
  const [temProposta, setTemProposta] = useState((lead.propostasCount ?? 0) > 0);
  const [temDiscador, setTemDiscador] = useState(false);
  const tabs = TABS.filter((item) => {
    if (item === "Distribuição") return isAdmin;
    if (item === "WhatsApp") return hasWhatsapp;
    if (item === "Proposta") return temProposta;
    if (item === "Ligações") return temDiscador;
    return true;
  });
  const [tab, setTab] = useState<(typeof TABS)[number]>("Dados");
  const [conjugeAtivo, setConjugeAtivo] = useState(lead.temConjuge === true);
  const [conjugeSaving, setConjugeSaving] = useState(false);
  const [proponenteAba, setProponenteAba] = useState<1 | 2>(1);
  const [pendingStage, setPendingStage] = useState<string | null>(null);
  const [imovelOpen, setImovelOpen] = useState(false);
  const [compativeisOpen, setCompativeisOpen] = useState(false);
  const [compativeisLoading, setCompativeisLoading] = useState(false);
  const [compativeisErro, setCompativeisErro] = useState<string | null>(null);
  const [rendaCompativel, setRendaCompativel] = useState<number | null>(null);
  const [imoveisCompativeis, setImoveisCompativeis] = useState<LeadImovelCompativel[]>([]);
  const [imovelPick, setImovelPick] = useState("");
  const [imovelBusy, setImovelBusy] = useState(false);
  const [imoveisCatalogo, setImoveisCatalogo] = useState<
    Array<{ id: string; kind: "cap" | "emp"; label: string; keywords: string }>
  >([]);
  const [imovelVinculado, setImovelVinculado] = useState<LeadEmpreendimentoInteresse | null>(null);
  const [filter, setFilter] = useState<HistoryKind>("todos");
  const mon = lead.monitoramento;
  const principal = mon?.problemas[0];
  const atrasado = mon?.visual === "vermelho";
  const prazoProximo = mon?.visual === "laranja";
  const funnel = stages;
  const currentIndex = funnel.findIndex((s) => s.id === lead.stage);
  const basic = basicStages(funnel, currentIndex);
  const days = daysSince(mon?.stageEnteredAt);
  useEffect(() => {
    setPendingStage(null);
  }, [lead.stage, lead.id]);
  useEffect(() => {
    setConjugeAtivo(lead.temConjuge === true);
    if (lead.temConjuge !== true) setProponenteAba(1);
  }, [lead.id, lead.temConjuge]);
  useEffect(() => {
    setProponenteAba(1);
  }, [lead.id]);
  useEffect(() => {
    setTab("Dados");
    setTemProposta((lead.propostasCount ?? 0) > 0);
  }, [lead.id, lead.propostasCount]);
  useEffect(() => {
    let ativo = true;
    void apiFetch<{ ativo: boolean }>("/discador-3c/conexao")
      .then((dados) => {
        if (ativo) setTemDiscador(dados.ativo === true);
      })
      .catch(() => {
        if (ativo) setTemDiscador(false);
      });
    return () => {
      ativo = false;
    };
  }, []);
  useEffect(() => {
    let ativo = true;
    void fetchPropostas()
      .then((lista) => {
        if (!ativo) return;
        setTemProposta(lista.some((item) => item.leadId === lead.id));
      })
      .catch(() => undefined);
    return () => {
      ativo = false;
    };
  }, [lead.id]);
  const created = formatDateTimePt(lead.createdAt);

  const rows = useMemo(() => {
    const triagem = events.map((event) => ({
      id: `t-${event.id}`,
      kind: "relato" as const,
      title: event.origem === "manual" ? "Relato da triagem" : "Movimentação da triagem",
      detail: event.texto,
      who: event.autor?.name ?? "—",
      when: formatTriagemWhen(event.createdAt),
      at: event.createdAt,
      icon: event.origem === "manual" ? ClipboardList : Phone,
      tone: event.origem === "manual" ? "bg-slate-400" : "bg-emerald-500",
    }));
    const files = fileEvents.map((event) => {
      const meta = fileMeta(event.tipo);
      return {
        id: `a-${event.id}`,
        kind: fileKind(event.tipo),
        title: meta.title,
        detail: fileDetail(event),
        who: event.autor?.name ?? "—",
        when: formatTriagemWhen(event.createdAt),
        at: event.createdAt,
        icon: meta.icon,
        tone: meta.tone,
      };
    });
    return [...triagem, ...files].sort(
      (a, b) => new Date(b.at).getTime() - new Date(a.at).getTime(),
    );
  }, [events, fileEvents]);

  const visible = rows.filter((item) => filter === "todos" || item.kind === filter);
  const local = [lead.bairro, lead.cidade].filter(Boolean).join(", ");
  const imovelInteresse = useMemo(() => {
    if (imovelVinculado && (imovelVinculado.imovel || imovelVinculado.empreendimento)) {
      return imovelVinculado;
    }
    const ativos = interessesAtivos(lead.interesses);
    return (
      ativos.find((item) => item.imovelId && item.imovel) ??
      ativos.find((item) => item.empreendimentoId && item.empreendimento) ??
      null
    );
  }, [lead.interesses, imovelVinculado]);
  useEffect(() => {
    setImovelVinculado(null);
    setImovelPick("");
    setCompativeisOpen(false);
  }, [lead.id]);
  useEffect(() => {
    if (!compativeisOpen) return;
    let ativo = true;
    setCompativeisLoading(true);
    setCompativeisErro(null);
    void fetchLeadImoveisCompativeis(lead.id)
      .then((dados) => {
        if (!ativo) return;
        setRendaCompativel(dados.rendaLead);
        setImoveisCompativeis(dados.imoveis);
      })
      .catch((err) => {
        if (!ativo) return;
        setImoveisCompativeis([]);
        setRendaCompativel(null);
        setCompativeisErro(userFacingError(err, "Não foi possível buscar os imóveis compatíveis."));
      })
      .finally(() => {
        if (ativo) setCompativeisLoading(false);
      });
    return () => {
      ativo = false;
    };
  }, [compativeisOpen, lead.id, lead.renda]);
  useEffect(() => {
    if (!imovelOpen) return;
    void Promise.all([
      fetchCaptacaoImoveis().catch(() => []),
      fetchEmpreendimentos().catch(() => []),
    ]).then(([captados, lancamentos]) => {
      const unidades = captados.map((item) => {
        const endereco = [item.logradouro, item.numero].filter(Boolean).join(", ");
        const cidade = [item.bairro, item.cidade].filter(Boolean).join(" · ");
        const nome = item.titulo?.trim() || endereco || "Imóvel";
        return {
          id: `cap:${item.id}`,
          kind: "cap" as const,
          label: cidade ? `${nome} · ${cidade}` : nome,
          keywords: `${nome} ${endereco} ${cidade} ${item.tipo ?? ""} captação`,
        };
      });
      const empreendimentos = lancamentos.map((item) => ({
        id: `emp:${item.id}`,
        kind: "emp" as const,
        label: item.cidade ? `${item.nome} · ${item.cidade}` : item.nome,
        keywords: `${item.nome} ${item.cidade ?? ""} ${item.endereco ?? ""} lançamento empreendimento`,
      }));
      setImoveisCatalogo([...empreendimentos, ...unidades]);
    });
  }, [imovelOpen]);
  async function vincularImovel() {
    if (!imovelPick) {
      toast.error("Selecione um imóvel.");
      return;
    }
    const escolhidoCatalogo = imoveisCatalogo.find((item) => item.id === imovelPick);
    const alvoId = imovelPick.replace(/^(cap|emp):/, "");
    const lancamento = escolhidoCatalogo?.kind === "emp" || imovelPick.startsWith("emp:");
    setImovelBusy(true);
    try {
      const updated = mapApiLead(
        await addLeadInteresseApi(
          lead.id,
          lancamento ? { empreendimentoId: alvoId } : { imovelId: alvoId },
        ),
      );
      const escolhido =
        interessesAtivos(updated.interesses).find((item) =>
          lancamento ? item.empreendimentoId === alvoId : item.imovelId === alvoId,
        ) ?? null;
      setImovelVinculado(escolhido);
      onLeadUpdated?.(updated);
      setImovelOpen(false);
      setImovelPick("");
      toast.success("Imóvel vinculado como interesse.");
    } catch (err) {
      toast.error(userFacingError(err, "Não foi possível vincular o imóvel."));
    } finally {
      setImovelBusy(false);
    }
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-y-auto bg-background [scrollbar-width:thin]">
      <div className="flex items-center justify-between py-3 pl-6 pr-14">
        <button type="button" onClick={onBack} className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="h-4 w-4" /> Voltar
        </button>
        {created ? <span className="text-xs text-muted-foreground">Criado em: {created}</span> : null}
      </div>

      <div className="mx-6 rounded-2xl border border-border bg-card px-5 py-4 text-card-foreground shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex min-w-0 gap-4">
            <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-[#079ED4] text-lg font-semibold text-white">
              {initials(lead.nome) || "?"}
            </span>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-semibold tracking-tight text-foreground">{lead.nome}</h1>
                <LeadCadastroOrigemBadge origem={lead.cadastroOrigem} />
                {showMeuLeadBadge ? <MeuLeadBadge /> : null}
                {lead.roletaRedistribuido ? <LeadRoletaBadge /> : null}
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-1 font-medium text-emerald-700">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> {lead.tipo === "cliente" ? "Cliente" : "Lead"}
                </span>
                {lead.origem ? <span className="rounded-full bg-secondary px-2 py-1 text-secondary-foreground">{lead.origem}</span> : null}
                {onChangePrioridade ? (
                  <Select
                    value={lead.prioridade}
                    onValueChange={(value) => {
                      if (value === "Alta" || value === "Média" || value === "Baixa") {
                        onChangePrioridade(value);
                      }
                    }}
                  >
                    <SelectTrigger
                      className={cn(
                        "h-7 w-[9.5rem] rounded-full border-0 px-2 text-xs font-medium shadow-none",
                        lead.prioridade === "Alta" && "bg-rose-50 text-rose-700",
                        lead.prioridade === "Média" && "bg-amber-50 text-amber-800",
                        lead.prioridade === "Baixa" && "bg-sky-50 text-sky-700",
                      )}
                    >
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Alta">Prioridade Alta</SelectItem>
                      <SelectItem value="Média">Prioridade Média</SelectItem>
                      <SelectItem value="Baixa">Prioridade Baixa</SelectItem>
                    </SelectContent>
                  </Select>
                ) : (
                  <span className={cn(
                    "rounded-full px-2 py-1 font-medium",
                    lead.prioridade === "Alta" && "bg-rose-50 text-rose-700",
                    lead.prioridade === "Média" && "bg-amber-50 text-amber-800",
                    lead.prioridade === "Baixa" && "bg-sky-50 text-sky-700",
                  )}>
                    Prioridade {lead.prioridade}
                  </span>
                )}
              </div>
              <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                {lead.origem ? <span>Origem: {lead.origem}</span> : null}
                {lead.atrasoLiberadoAt ? <span>Liberado em: {formatDateTimePt(lead.atrasoLiberadoAt)}</span> : null}
                {equipe || lead.equipe ? (
                  <span className="inline-flex items-center gap-1"><Users className="h-3.5 w-3.5" /> Equipe: {equipe || lead.equipe}</span>
                ) : null}
                {lead.corretor ? (
                  <span className="inline-flex items-center gap-1"><UserRound className="h-3.5 w-3.5" /> Corretor: {lead.corretor}</span>
                ) : null}
              </div>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button type="button" disabled={!temTelefone} onClick={onCall}>
              <Phone /> Ligar
            </Button>
            <Button type="button" disabled={!temTelefone} onClick={onWhatsApp} className="bg-[#25D366] hover:bg-[#1ebe5d]">
              <FaWhatsapp /> WhatsApp
            </Button>
            {perdaAction ? (
              <Button type="button" variant="destructive" disabled={perdaAction.disabled} onClick={perdaAction.onClick}>
                <Trash2 /> {perdaAction.label}
              </Button>
            ) : null}
          </div>
        </div>
      </div>

      <div className="mx-6 mt-3 grid gap-3 xl:grid-cols-[minmax(0,1fr)_280px]">
        <section className="rounded-2xl border border-border bg-card px-5 py-4 text-card-foreground shadow-sm">
          <h2 className="text-sm font-semibold text-foreground">{funnelName || "Funil de vendas"}</h2>
          <style>{`
            @keyframes funil-brilho {
              0% { transform: translateX(-120%); }
              100% { transform: translateX(220%); }
            }
            @keyframes funil-pulso {
              0%, 100% { transform: translate(-50%, -50%) scale(1); opacity: 1; }
              50% { transform: translate(-50%, -50%) scale(1.55); opacity: 0.55; }
            }
            @keyframes funil-giro {
              to { transform: rotate(360deg); }
            }
          `}</style>
          <div className="mt-4 flex items-start">
            {basic.map((stage, index) => {
              const total = Math.max(funnel.length, 1);
              const cor = corDaEtapaVisivel(stage, total);
              const proxima = basic[index + 1];
              const corProxima = proxima ? corDaEtapaVisivel(proxima, total) : cor;
              const state = currentIndex < 0 ? "next" : stage.index < currentIndex ? "done" : stage.index === currentIndex ? "current" : "next";
              const saindoDaqui = state === "current" && proxima != null && proxima.index > currentIndex;
              const entre =
                saindoDaqui ||
                (Boolean(pendingStage) &&
                  proxima != null &&
                  ((stage.index === currentIndex && proxima.id === pendingStage) ||
                    (proxima.index === currentIndex && stage.id === pendingStage)));
              const linhaFeita = proxima != null && proxima.index <= currentIndex;
              const canMove = Boolean(onSelectStage) && state !== "current" && !pendingStage;
              return (
                <div key={stage.id} className="flex min-w-0 flex-1 items-start">
                  <button
                    type="button"
                    disabled={!canMove}
                    title={stage.papel ? `${stage.name} · ${stage.papel}` : stage.name}
                    onClick={() => {
                      if (!onSelectStage || stage.id === lead.stage) return;
                      setPendingStage(stage.id);
                      onSelectStage(stage.id);
                    }}
                    className={cn(
                      "flex w-[4.75rem] shrink-0 flex-col items-center rounded-xl px-1 py-1",
                      canMove && "cursor-pointer hover:bg-muted/70",
                      state === "current" && "cursor-default",
                    )}
                  >
                    <span
                      className={cn(
                        "relative flex h-8 w-8 items-center justify-center overflow-hidden rounded-full border-2 text-xs",
                        state === "next" && "border-border text-muted-foreground",
                      )}
                      style={
                        state === "done"
                          ? { borderColor: cor, backgroundColor: cor, color: "#fff" }
                          : state === "current"
                            ? { borderColor: cor, backgroundColor: "var(--card)", color: cor }
                            : undefined
                      }
                    >
                      {state === "done" ? (
                        <span
                          className="pointer-events-none absolute inset-y-0 w-2/3 bg-linear-to-r from-transparent via-white/75 to-transparent"
                          style={{ animation: "funil-brilho 1.6s linear infinite" }}
                        />
                      ) : null}
                      {state === "current" ? (
                        <span
                          className="pointer-events-none absolute inset-[-2px] rounded-full"
                          style={{
                            background: `conic-gradient(from 0deg, transparent 0%, ${cor} 28%, #fff 42%, transparent 58%)`,
                            animation: "funil-giro 1.2s linear infinite",
                            WebkitMask: "radial-gradient(farthest-side, transparent calc(100% - 3px), #000 calc(100% - 2px))",
                            mask: "radial-gradient(farthest-side, transparent calc(100% - 3px), #000 calc(100% - 2px))",
                          }}
                        />
                      ) : null}
                      <span className="relative z-10 flex items-center justify-center">
                        {state === "done" ? <Check className="h-4 w-4" /> : state === "current" ? <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: cor }} /> : <ChevronRight className="h-3.5 w-3.5" />}
                      </span>
                    </span>
                    {state === "current" && days != null ? (
                      <span className="mt-1 text-[10px] font-medium" style={{ color: cor }}>{days} dias</span>
                    ) : (
                      <span className="mt-1 h-4" />
                    )}
                    <span
                      className={cn(
                        "max-w-full truncate text-center text-xs",
                        state === "current" && "font-semibold",
                        state === "next" && "text-muted-foreground",
                      )}
                      style={state === "next" ? undefined : { color: cor }}
                    >
                      {stage.name}
                    </span>
                  </button>
                  {proxima ? (
                    <span className="relative mx-1 mt-4 h-1 min-w-3 flex-1 overflow-visible rounded-full bg-border">
                      {linhaFeita || entre ? (
                        <span
                          className="absolute inset-y-0 left-0 overflow-hidden rounded-full"
                          style={{
                            width: entre ? (pendingStage ? "68%" : "42%") : "100%",
                            background: `linear-gradient(90deg, ${cor}, ${corProxima})`,
                          }}
                        >
                          <span
                            className="absolute inset-y-0 w-1/2 bg-linear-to-r from-transparent via-white/80 to-transparent"
                            style={{ animation: "funil-brilho 1.6s linear infinite" }}
                          />
                        </span>
                      ) : null}
                      {entre ? (
                        <span
                          className="absolute top-1/2 h-2.5 w-2.5 rounded-full"
                          style={{
                            left: pendingStage ? "68%" : "42%",
                            backgroundColor: corProxima,
                            animation: "funil-pulso 1.1s ease-in-out infinite",
                          }}
                        />
                      ) : null}
                    </span>
                  ) : null}
                </div>
              );
            })}
          </div>
        </section>
        {principal ? (
          <aside className={cn("flex items-center gap-3 rounded-2xl border px-4 py-4", atrasado ? "border-rose-200 bg-rose-50 text-rose-900 dark:border-rose-500/30 dark:bg-rose-950/40 dark:text-rose-100" : "border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-500/30 dark:bg-amber-950/40 dark:text-amber-100")}>
            <Clock className="h-5 w-5 shrink-0" />
            <div>
              <p className="text-sm font-semibold">{atrasado ? "Atrasado" : prazoProximo ? "Prazo próximo" : principal.titulo}</p>
              <p className="text-xs">{principal.detalhe || principal.titulo}</p>
              <p className="text-xs font-medium">{mon?.tempoAtrasoLabel || mon?.tempoRestanteLabel || mon?.permanenciaLabel}</p>
            </div>
          </aside>
        ) : (
          <aside className="flex items-center gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-4 text-emerald-900 dark:border-emerald-500/30 dark:bg-emerald-950/40 dark:text-emerald-100">
            <Clock className="h-5 w-5 shrink-0" />
            <div>
              <p className="text-sm font-semibold">Em dia</p>
              <p className="text-xs">Nenhum prazo em aberto nesta etapa.</p>
            </div>
          </aside>
        )}
      </div>

      <div className="mx-6 mt-3 grid gap-2 sm:grid-cols-3 xl:grid-cols-6">
        <Fact icon={Phone} label="Telefone" value={lead.telefone ? formatPhone(lead.telefone) : "—"} editValue={lead.telefone || ""} onSave={onSaveField ? (value) => onSaveField("telefone", value) : undefined} />
        <Fact icon={Mail} label="E-mail" value={email || "—"} editValue={email} onSave={onSaveField ? (value) => onSaveField("email", value) : undefined} />
        <Fact icon={Wallet} label="Renda" value={rendaExibicao(lead)} editValue={lead.renda != null ? formatMoneyInput(lead.renda) : ""} onSave={onSaveField ? (value) => onSaveField("renda", value) : undefined} />
        <Fact
          icon={FileText}
          label="Interesse"
          value={
            imovelInteresse
              ? rotuloInteresseAlvo(imovelInteresse)
              : local || lead.interesse
          }
          editValue={imovelInteresse ? undefined : local || lead.interesse || ""}
          onSave={
            imovelInteresse || !onSaveField
              ? undefined
              : async (value) => {
                  const [bairro, ...rest] = value.split(",");
                  const cidade = rest.join(",").trim();
                  if (cidade) {
                    await onSaveField("bairro", bairro.trim());
                    await onSaveField("cidade", cidade);
                    return;
                  }
                  await onSaveField("cidade", bairro.trim());
                }
          }
          destino={
            imovelInteresse?.imovelId
              ? { to: "/captacao/imoveis/$id", id: imovelInteresse.imovelId }
              : imovelInteresse?.empreendimentoId
                ? { to: "/imoveis/$id", id: imovelInteresse.empreendimentoId }
                : null
          }
        />
        <Fact
          icon={Users}
          label="Origem"
          value={
            lead.aquisicao?.campanha ||
            lead.aquisicao?.formulario ||
            lead.origem ||
            "—"
          }
          editValue={lead.origem || ""}
          onSave={lead.aquisicao || !onSaveField ? undefined : (value) => onSaveField("origem", value)}
        />
        <Fact icon={Clock} label="Cadastro" value={created || "—"} />
        {lead.aquisicao ? (
          <>
            <Fact
              icon={Megaphone}
              label="Campanha"
              value={
                lead.aquisicao.campanha ||
                lead.aquisicao.anuncio ||
                lead.aquisicao.canal
              }
            />
            <Fact
              icon={Banknote}
              label="Custo do lead"
              value={
                lead.aquisicao.custoDisponivel && lead.aquisicao.custo != null
                  ? brl(lead.aquisicao.custo)
                  : "—"
              }
            />
          </>
        ) : null}
      </div>

      <div className="mx-6 mt-4 flex flex-wrap gap-2">
        {tabs.map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => setTab(item)}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm",
              tab === item ? "bg-[#079ED4] font-medium text-white" : "bg-card text-muted-foreground ring-1 ring-border",
            )}
          >
            {item}
            {item === "WhatsApp" && hasWhatsapp ? <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" /> : null}
          </button>
        ))}
      </div>

      <div className="mx-6 mb-8 mt-3 grid gap-3 xl:grid-cols-[minmax(0,1fr)_300px]">
        <section className="rounded-2xl border border-border bg-card p-4 text-card-foreground shadow-sm">
          {tab === "Atividade" || tab === "Triagem" ? (
            <>
              <h2 className="text-sm font-semibold">{tab === "Triagem" ? "Triagem" : "Atividade"}</h2>
              {podeTriagem ? (
                <div className="mt-3 rounded-xl border border-border p-3">
                  <textarea
                    value={triagemTexto}
                    maxLength={MAX_TRIAGEM_TEXTO}
                    onChange={(event) => onTriagemTexto(event.target.value)}
                    placeholder="Registre uma atividade, ligação, retorno ou observação sobre o lead..."
                    className="h-16 w-full resize-none bg-transparent text-sm outline-none"
                  />
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] text-muted-foreground">{triagemTexto.length}/{MAX_TRIAGEM_TEXTO}</span>
                    <Button type="button" size="sm" disabled={triagemSaving} onClick={onRegistrarTriagem}>
                      <Send /> {triagemSaving ? "Salvando..." : "Registrar atividade"}
                    </Button>
                  </div>
                </div>
              ) : null}
              {principal ? (
                <div className={cn("mt-3 flex items-center gap-3 rounded-xl border px-3 py-2.5 text-sm", atrasado ? "border-rose-200 bg-rose-50 text-rose-950 dark:border-rose-500/30 dark:bg-rose-950/40 dark:text-rose-100" : "border-amber-200 bg-amber-50 text-amber-950 dark:border-amber-500/30 dark:bg-amber-950/40 dark:text-amber-100")}>
                  <Clock className="h-4 w-4" />
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold">Atenção!</p>
                    <p className="text-xs">{principal.detalhe || principal.titulo}</p>
                  </div>
                  <p className="text-xs font-semibold">{mon?.tempoAtrasoLabel || mon?.tempoRestanteLabel}</p>
                </div>
              ) : null}
            </>
          ) : null}

          {tab === "Atividade" ? (
            <>
              <h3 className="mb-2 mt-5 text-sm font-semibold">Histórico de atividades</h3>
              <div className="flex flex-wrap gap-1.5">
                {FILTERS.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setFilter(item.id)}
                    className={cn("rounded-full px-2.5 py-1 text-[11px] font-medium", filter === item.id ? "bg-[#079ED4] text-white" : "bg-muted text-muted-foreground")}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
              {eventsLoading && visible.length === 0 ? (
                <p className="py-8 text-center text-sm text-muted-foreground">Carregando histórico...</p>
              ) : visible.length === 0 ? (
                <p className="py-8 text-center text-sm text-muted-foreground">Nenhuma atividade neste filtro.</p>
              ) : (
                <ul className="mt-3 divide-y">
                  {visible.map((item) => (
                    <li key={item.id} className="flex items-center gap-3 py-3">
                      <span className={cn("flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-white", item.tone)}>
                        <item.icon className="h-3.5 w-3.5" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-foreground">{item.title}</p>
                        <p className="truncate text-xs text-muted-foreground">{item.detail}</p>
                      </div>
                      <div className="hidden text-right sm:block">
                        <p className="text-xs font-medium text-foreground">{item.who}</p>
                        <p className="text-[11px] text-muted-foreground">{item.when}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </>
          ) : null}

          {tab === "Triagem" ? (
            <div className="mt-4">
              <HistoryTimeline
                events={events}
                contactName={lead.nome}
                stageLabel={stageLabel}
                fallbackStage={lead.stage}
                loading={eventsLoading}
                leadId={lead.id}
                onEventUpdated={onEventUpdated}
              />
            </div>
          ) : null}

          {tab === "WhatsApp" ? (
            hasWhatsapp ? (
              <LeadWhatsappChat leadId={lead.id} active className="min-h-[420px]" />
            ) : (
              <div className="py-10 text-center text-sm text-muted-foreground">
                <p>O chat do WhatsApp não está conectado nesta conta.</p>
                <Button type="button" disabled={!temTelefone} onClick={onWhatsApp} className="mt-4 bg-[#25D366] hover:bg-[#1ebe5d]">
                  <FaWhatsapp /> Abrir conversa
                </Button>
              </div>
            )
          ) : null}

          {isAdmin ? (
            <div className={tab === "Distribuição" ? undefined : "hidden"}>
              <h2 className="text-sm font-semibold">Histórico de distribuição</h2>
              <div className="mt-3">
                <LeadAtribuicaoHistorico leadId={lead.id} />
              </div>
            </div>
          ) : null}

          {tab === "Ligações" ? <LeadChamadasPanel leadId={lead.id} /> : null}

          {tab === "Dados" ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-3 rounded-xl bg-muted px-3 py-2.5">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-foreground">Cônjuge</p>
                  <p className="text-[11px] text-muted-foreground">
                    {conjugeAtivo
                      ? "Escolha o proponente para ver os dados dele."
                      : "Ative para incluir o cônjuge como segundo proponente."}
                  </p>
                </div>
                <Button
                  type="button"
                  variant={conjugeAtivo ? "outline" : "default"}
                  disabled={!onToggleConjuge || conjugeSaving}
                  onClick={() => {
                    if (!onToggleConjuge) return;
                    const next = !conjugeAtivo;
                    setConjugeAtivo(next);
                    setConjugeSaving(true);
                    void onToggleConjuge(next)
                      .catch(() => setConjugeAtivo(!next))
                      .finally(() => setConjugeSaving(false));
                  }}
                >
                  {conjugeAtivo ? "Desativar" : "Ativar"}
                </Button>
              </div>

              {conjugeAtivo ? (
                <div className="flex gap-2">
                  {([1, 2] as const).map((item) => (
                    <button
                      key={item}
                      type="button"
                      onClick={() => setProponenteAba(item)}
                      className={cn(
                        "h-8 rounded-full px-3 text-xs font-medium",
                        proponenteAba === item
                          ? "bg-[#079ED4] text-white"
                          : "bg-muted text-muted-foreground hover:text-foreground",
                      )}
                    >
                      Proponente {item}
                    </button>
                  ))}
                </div>
              ) : null}

              {conjugeAtivo && proponenteAba === 1 ? (
                <section className="space-y-2">
                  <h3 className="text-sm font-semibold">Proponente 1</h3>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Data label="Nome" value={lead.nome} onSave={onSaveField ? (value) => onSaveField("nome", value) : undefined} />
                    <Data label="Telefone" value={lead.telefone ? formatPhone(lead.telefone) : "—"} editValue={lead.telefone || ""} onSave={onSaveField ? (value) => onSaveField("telefone", value) : undefined} />
                    <Data label="E-mail" value={email || "—"} editValue={email} onSave={onSaveField ? (value) => onSaveField("email", value) : undefined} />
                    <Data label="Renda" value={rendaExibicao(lead)} editValue={lead.renda != null ? formatMoneyInput(lead.renda) : ""} onSave={onSaveField ? (value) => onSaveField("renda", value) : undefined} />
                    <Data label="Tipo de renda" value={lead.tipoRenda || "—"} editValue={lead.tipoRenda || ""} onSave={onSaveField ? (value) => onSaveField("tipoRenda", value) : undefined} />
                    <Data label="Estado civil" value={lead.estadoCivil || "—"} editValue={lead.estadoCivil || ""} onSave={onSaveField ? (value) => onSaveField("estadoCivil", value) : undefined} />
                    <Data label="CPF" value={lead.cpf || "—"} editValue={lead.cpf || ""} onSave={onSaveField ? (value) => onSaveField("cpf", value) : undefined} />
                    <Data label="RG" value={lead.rg || "—"} editValue={lead.rg || ""} onSave={onSaveField ? (value) => onSaveField("rg", value) : undefined} />
                  </div>
                </section>
              ) : null}

              {conjugeAtivo && proponenteAba === 2 ? (
                <section className="space-y-2">
                  <h3 className="text-sm font-semibold">Proponente 2</h3>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Data label="Nome" value={lead.conjuge?.nome || "—"} editValue={lead.conjuge?.nome || ""} onSave={onSaveConjuge ? (value) => onSaveConjuge("nome", value) : undefined} />
                    <Data label="Telefone" value={lead.conjuge?.telefone ? formatPhone(lead.conjuge.telefone) : "—"} editValue={lead.conjuge?.telefone || ""} onSave={onSaveConjuge ? (value) => onSaveConjuge("telefone", value) : undefined} />
                    <Data label="E-mail" value={lead.conjuge?.email || "—"} editValue={lead.conjuge?.email || ""} onSave={onSaveConjuge ? (value) => onSaveConjuge("email", value) : undefined} />
                    <Data label="Renda" value={lead.conjuge?.renda != null ? brl(lead.conjuge.renda) : "—"} editValue={lead.conjuge?.renda != null ? formatMoneyInput(lead.conjuge.renda) : ""} onSave={onSaveConjuge ? (value) => onSaveConjuge("renda", value) : undefined} />
                    <Data label="Tipo de renda" value={lead.conjuge?.tipoRenda || "—"} editValue={lead.conjuge?.tipoRenda || ""} onSave={onSaveConjuge ? (value) => onSaveConjuge("tipoRenda", value) : undefined} />
                    <Data label="Estado civil" value={lead.conjuge?.estadoCivil || "—"} editValue={lead.conjuge?.estadoCivil || ""} onSave={onSaveConjuge ? (value) => onSaveConjuge("estadoCivil", value) : undefined} />
                    <Data label="CPF" value={lead.conjuge?.cpf || "—"} editValue={lead.conjuge?.cpf || ""} onSave={onSaveConjuge ? (value) => onSaveConjuge("cpf", value) : undefined} />
                    <Data label="RG" value={lead.conjuge?.rg || "—"} editValue={lead.conjuge?.rg || ""} onSave={onSaveConjuge ? (value) => onSaveConjuge("rg", value) : undefined} />
                  </div>
                </section>
              ) : null}

              {conjugeAtivo && proponenteAba === 2 ? null : (
              <div className="grid gap-3 sm:grid-cols-2">
                {conjugeAtivo ? null : (
                  <>
                    <Data label="Nome" value={lead.nome} onSave={onSaveField ? (value) => onSaveField("nome", value) : undefined} />
                    <Data label="Telefone" value={lead.telefone ? formatPhone(lead.telefone) : "—"} editValue={lead.telefone || ""} onSave={onSaveField ? (value) => onSaveField("telefone", value) : undefined} />
                    <Data label="E-mail" value={email || "—"} editValue={email} onSave={onSaveField ? (value) => onSaveField("email", value) : undefined} />
                  </>
                )}
                <Data
                  label="Origem"
                  value={
                    lead.aquisicao?.campanha ||
                    lead.aquisicao?.formulario ||
                    lead.origem ||
                    "—"
                  }
                  editValue={lead.origem || ""}
                  onSave={lead.aquisicao || !onSaveField ? undefined : (value) => onSaveField("origem", value)}
                />
                {lead.aquisicao ? (
                  <>
                    <Data label="Canal do anúncio" value={lead.aquisicao.canal} />
                    <Data
                      label="Campanha"
                      value={lead.aquisicao.campanha || "—"}
                    />
                    <Data
                      label="Anúncio"
                      value={lead.aquisicao.anuncio || "—"}
                    />
                    {lead.aquisicao.formulario ? (
                      <Data
                        label="Formulário"
                        value={lead.aquisicao.formulario}
                      />
                    ) : null}
                    <Data
                      label="Custo do lead"
                      value={
                        lead.aquisicao.custoDisponivel &&
                        lead.aquisicao.custo != null
                          ? brl(lead.aquisicao.custo)
                          : lead.aquisicao.custoNota || "—"
                      }
                    />
                  </>
                ) : null}
                <Data label="Prioridade" value={lead.prioridade} />
                <Data label="Cidade" value={lead.cidade || "—"} editValue={lead.cidade || ""} onSave={onSaveField ? (value) => onSaveField("cidade", value) : undefined} />
                <Data label="Bairro" value={lead.bairro || "—"} editValue={lead.bairro || ""} onSave={onSaveField ? (value) => onSaveField("bairro", value) : undefined} />
                {conjugeAtivo ? null : (
                  <>
                    <Data label="Renda" value={rendaExibicao(lead)} editValue={lead.renda != null ? formatMoneyInput(lead.renda) : ""} onSave={onSaveField ? (value) => onSaveField("renda", value) : undefined} />
                    <Data label="Tipo de renda" value={lead.tipoRenda || "—"} editValue={lead.tipoRenda || ""} onSave={onSaveField ? (value) => onSaveField("tipoRenda", value) : undefined} />
                    <Data label="Estado civil" value={lead.estadoCivil || "—"} editValue={lead.estadoCivil || ""} onSave={onSaveField ? (value) => onSaveField("estadoCivil", value) : undefined} />
                  </>
                )}
                <Data label="Orçamento" value={lead.orcamentoMax != null ? brl(lead.orcamentoMax) : "—"} editValue={lead.orcamentoMax != null ? formatMoneyInput(lead.orcamentoMax) : ""} onSave={onSaveField ? (value) => onSaveField("orcamentoMax", value) : undefined} />
                {conjugeAtivo ? null : (
                  <Data label="CPF" value={lead.cpf || "—"} editValue={lead.cpf || ""} onSave={onSaveField ? (value) => onSaveField("cpf", value) : undefined} />
                )}
                <Data label="Corretor" value={lead.corretor || "—"} />
                <Data label="Equipe" value={equipe || lead.equipe || "—"} />
                {lead.empreendimento?.nome ? <Data label="Empreendimento" value={lead.empreendimento.nome} /> : null}
                {lead.construtora?.nome ? <Data label="Construtora" value={lead.construtora.nome} /> : null}
              </div>
              )}
            </div>
          ) : null}

          {tab === "Proposta" ? (
            <DocumentacaoPropostaPainel
              leadId={lead.id}
              empreendimentoId={lead.empreendimentoId ?? ""}
              clienteNome={lead.nome}
            />
          ) : null}

          {tab === "Documentações" ? (
            <DocumentacoesLeadPanel
              leadId={lead.id}
              leadResumo={{
                nome: lead.nome,
                cpf: lead.cpf,
                telefone: lead.telefone,
                email: lead.email,
                empreendimento:
                  lead.empreendimento?.nome ??
                  interessesAtivos(lead.interesses).find(
                    (item) => item.empreendimento?.nome,
                  )?.empreendimento?.nome ??
                  null,
              }}
              onActivity={onArquivosActivity}
            />
          ) : null}
        </section>

        <aside className="space-y-3">
          <section className="rounded-2xl border border-border bg-card p-4 text-card-foreground shadow-sm">
            <h2 className="text-sm font-semibold">Ações rápidas</h2>
            {onSelectStage && stages.length > 0 ? (
              <div className="mt-3">
                <p className="mb-1.5 text-xs text-muted-foreground">Avançar etapa</p>
                <Select
                  value={pendingStage ?? lead.stage}
                  onValueChange={(stageId) => {
                    if (!stageId || stageId === lead.stage) return;
                    setPendingStage(stageId);
                    onSelectStage(stageId);
                  }}
                >
                  <SelectTrigger className="h-9 w-full">
                    <SelectValue placeholder="Etapa" />
                  </SelectTrigger>
                  <SelectContent>
                    {stages.map((stage) => (
                      <SelectItem key={stage.id} value={stage.id}>
                        {stage.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            ) : null}
            <ul className="mt-2">
              <li>
                <button
                  type="button"
                  onClick={() => setImovelOpen(true)}
                  className="flex w-full items-center gap-2 border-b border-border py-2.5 text-left text-sm text-foreground hover:text-[#05749E]"
                >
                  <Home className="h-4 w-4 text-[#079ED4]" />
                  <span className="flex-1">Vincular imóvel</span>
                  <ChevronRight className="h-4 w-4 text-muted-foreground" />
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => setCompativeisOpen(true)}
                  className="flex w-full items-center gap-2 border-b border-border py-2.5 text-left text-sm text-foreground hover:text-[#05749E]"
                >
                  <Building2 className="h-4 w-4 text-[#079ED4]" />
                  <span className="flex-1">Imóveis compatíveis</span>
                  <ChevronRight className="h-4 w-4 text-muted-foreground" />
                </button>
              </li>
              {moreActions.map((action) => {
                const Icon = action.icon ?? MoreHorizontal;
                return (
                  <li key={action.label}>
                    <button type="button" disabled={action.disabled} onClick={action.onClick} className="flex w-full items-center gap-2 border-b border-border py-2.5 text-left text-sm text-foreground last:border-0 hover:text-[#05749E] disabled:opacity-40">
                      <Icon className="h-4 w-4 text-[#079ED4]" />
                      <span className="flex-1">{action.label}</span>
                      <ChevronRight className="h-4 w-4 text-muted-foreground" />
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
          <section className="rounded-2xl border border-border bg-card p-4 text-card-foreground shadow-sm">
            <h2 className="text-sm font-semibold">Status do monitoramento</h2>
            <p className={cn("mt-3 inline-flex items-center gap-2 text-sm font-medium", atrasado ? "text-rose-700" : prazoProximo ? "text-amber-700" : "text-emerald-700")}>
              <span className={cn("h-2 w-2 rounded-full", atrasado ? "bg-rose-500" : prazoProximo ? "bg-amber-500" : "bg-emerald-500")} />
              {atrasado ? "Atrasado" : prazoProximo ? "Prazo próximo" : "Ativo"}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              {principal?.detalhe || "O lead está sendo acompanhado nesta etapa."}
            </p>
          </section>
          {primaryAction ? (
            <section className="rounded-2xl border border-border bg-card p-4 text-card-foreground shadow-sm">
              <h2 className="text-sm font-semibold">Ação principal</h2>
              <div className="mt-3">{primaryAction}</div>
            </section>
          ) : null}
        </aside>
      </div>
      <Dialog open={imovelOpen} onOpenChange={setImovelOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Vincular imóvel</DialogTitle>
            <DialogDescription>
              O imóvel escolhido fica como interesse deste lead e aparece no card de Interesse.
            </DialogDescription>
          </DialogHeader>
          <IdSearchSelect
            value={imovelPick}
            options={imoveisCatalogo}
            onChange={setImovelPick}
            placeholder="Buscar imóvel…"
            searchPlaceholder="Rua, bairro ou título"
            emptyLabel="Nenhum imóvel cadastrado"
            noneLabel="Selecione"
            allowNone
            disabled={imovelBusy}
          />
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setImovelOpen(false)}>
              Cancelar
            </Button>
            <Button type="button" disabled={imovelBusy || !imovelPick} onClick={() => void vincularImovel()}>
              Vincular
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <Dialog open={compativeisOpen} onOpenChange={setCompativeisOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Imóveis compatíveis</DialogTitle>
            <DialogDescription>
              Imóveis gerais em que a renda do lead é maior ou igual à renda a partir de do imóvel.
            </DialogDescription>
          </DialogHeader>
          {compativeisLoading ? (
            <p className="text-sm text-muted-foreground">Buscando imóveis…</p>
          ) : compativeisErro ? (
            <p className="text-sm text-rose-700">{compativeisErro}</p>
          ) : rendaCompativel == null ? (
            <p className="text-sm text-muted-foreground">
              Cadastre a renda do lead para ver os imóveis compatíveis.
            </p>
          ) : (
            <div className="space-y-3">
              <p className="text-sm text-muted-foreground">
                Renda usada na comparação: {brl(rendaCompativel)}.
                {rendaExibicao(lead) !== brl(rendaCompativel)
                  ? ` No lead aparece ${rendaExibicao(lead)}.`
                  : ""}
              </p>
              {imoveisCompativeis.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  Nenhum imóvel geral tem renda a partir de compatível com este lead.
                </p>
              ) : (
                <ul className="max-h-80 space-y-2 overflow-y-auto">
                  {imoveisCompativeis.map((item) => (
                    <li key={item.id}>
                      <Link
                        to="/imoveis/$id"
                        params={{ id: item.id }}
                        className="block rounded-xl border border-border px-3 py-2 hover:border-[#079ED4]"
                        onClick={() => setCompativeisOpen(false)}
                      >
                        <p className="text-sm font-medium">{item.nome}</p>
                        <p className="text-xs text-muted-foreground">
                          {[item.construtora, item.cidade, item.tipo].filter(Boolean).join(" · ") || "Imóvel geral"}
                        </p>
                        <p className="mt-1 text-xs">
                          Renda a partir de {item.rendaAPartirDe != null ? brl(item.rendaAPartirDe) : "—"}
                          {item.valorReferencia != null ? ` · ${brl(item.valorReferencia)}` : ""}
                        </p>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function Fact({
  icon: Icon,
  label,
  value,
  editValue,
  onSave,
  destino,
}: {
  icon: LucideIcon;
  label: string;
  value: string;
  editValue?: string;
  onSave?: (next: string) => Promise<void>;
  destino?: { to: "/captacao/imoveis/$id" | "/imoveis/$id"; id: string } | null;
}) {
  const current = (editValue ?? (value === "—" ? "" : value)).trim();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(current);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!editing) setDraft(current);
  }, [current, editing]);

  async function commit() {
    const next = draft.trim();
    if (next === current || !onSave) {
      setEditing(false);
      return;
    }
    setSaving(true);
    try {
      await onSave(next);
      setEditing(false);
    } catch {
      setDraft(current);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="rounded-2xl border border-border bg-card px-3 py-2.5 text-card-foreground shadow-sm">
      <p className="flex items-center gap-1.5 text-[11px] text-muted-foreground"><Icon className="h-3.5 w-3.5 text-[#079ED4]" /> {label}</p>
      {editing ? (
        <Input
          autoFocus
          value={draft}
          disabled={saving}
          className="mt-1 h-8 text-sm"
          onChange={(event) => setDraft(event.target.value)}
          onBlur={() => void commit()}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              void commit();
            }
            if (event.key === "Escape") {
              setDraft(current);
              setEditing(false);
            }
          }}
        />
      ) : (
        <div className="mt-1 flex items-center gap-1">
          <button
            type="button"
            disabled={!onSave}
            onClick={() => onSave && setEditing(true)}
            className={cn(
              "block min-w-0 flex-1 truncate text-left text-sm font-medium text-foreground",
              onSave && "cursor-text",
            )}
          >
            {value || "—"}
          </button>
          {destino ? (
            <Link
              to={destino.to}
              params={{ id: destino.id }}
              aria-label="Abrir imóvel"
              className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-[#079ED4] hover:bg-[#E7F4FA]"
            >
              <ArrowUpRight className="h-4 w-4" />
            </Link>
          ) : null}
        </div>
      )}
    </div>
  );
}

function Data({
  label,
  value,
  editValue,
  onSave,
}: {
  label: string;
  value: string;
  editValue?: string;
  onSave?: (next: string) => Promise<void>;
}) {
  const current = (editValue ?? (value === "—" ? "" : value)).trim();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(current);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!editing) setDraft(current);
  }, [current, editing]);

  async function commit() {
    const next = draft.trim();
    if (next === current) {
      setEditing(false);
      return;
    }
    if (!onSave) {
      setEditing(false);
      return;
    }
    setSaving(true);
    try {
      await onSave(next);
      setEditing(false);
    } catch {
      setDraft(current);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="rounded-xl bg-muted px-3 py-2.5">
      <p className="text-[11px] text-muted-foreground">{label}</p>
      {editing ? (
        <Input
          autoFocus
          value={draft}
          disabled={saving}
          className="mt-1 h-8 bg-background text-sm"
          onChange={(event) => setDraft(event.target.value)}
          onBlur={() => void commit()}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              void commit();
            }
            if (event.key === "Escape") {
              setDraft(current);
              setEditing(false);
            }
          }}
        />
      ) : (
        <button
          type="button"
          disabled={!onSave}
          onClick={() => onSave && setEditing(true)}
          className={cn(
            "mt-0.5 block w-full truncate text-left text-sm font-medium text-foreground",
            onSave && "cursor-text rounded-sm hover:bg-background/70",
          )}
        >
          {value || "—"}
        </button>
      )}
    </div>
  );
}
