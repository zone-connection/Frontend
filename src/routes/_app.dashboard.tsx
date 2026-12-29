import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { AnimatedNumber } from "@/components/animated-number";
import { PageHeader } from "@/components/app-shell";
import { useVisiblePoll } from "@/hooks/use-visible-poll";
import { InlineSpinner } from "@/components/inline-spinner";
import { PagePanel } from "@/components/page-panel";
import { EvolucaoBadge, FinanceKpiCard } from "@/components/finance-kpi-card";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { FunnelBarChart } from "@/components/funnel-bar-chart";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { ApiError } from "@/lib/api";
import { getSession } from "@/lib/auth";
import { canAccessRoute, canSeeComissao, isCorretorLike } from "@/lib/permissions";
import { isTenantOperationEnabled } from "@/lib/tenant-modules";
import { hasUserModule } from "@/lib/user-permissions";
import { catalogColorToChartHex } from "@/lib/catalog-colors";
import { useCatalog, type FunnelStage } from "@/lib/catalog-store";
import {
  fetchDashboardAdmin,
  fetchDashboardCorretor,
  type DashboardAdmin,
  type DashboardCorretor,
} from "@/lib/dashboard-api";
import {
  AlertTriangle,
  Banknote,
  BriefcaseBusiness,
  CheckCircle2,
  BadgeCheck,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  CalendarDays,
  CalendarX,
  Clock3,
  FileCheck2,
  FileText,
  Goal,
  Home,
  Kanban,
  KeyRound,
  Percent,
  Phone,
  SlidersHorizontal,
  Target,
  TrendingUp,
  UserPlus,
  UserRound,
  Building2,
  Plus,
  UserX,
  Snowflake,
  UsersRound,
  Wallet,
} from "lucide-react";
import { SemConexao } from "@/components/sem-conexao";
import {
  DashDocResumo,
  DashPipelineDonut,
  DashRankBars,
  DashShareDonut,
} from "@/components/dashboard-info";
import { toast } from "sonner";
import { Progress } from "@/components/ui/progress";
import { SOFT_BTN } from "@/lib/soft-btn";
import { cn } from "@/lib/utils";
import { FILTER_CONTROL, FILTER_LABEL } from "@/lib/filter-bar";
import { brl } from "@/lib/crm-types";
import { fetchEquipes, type Equipe } from "@/lib/equipes-api";
import {
  fetchDashboardPlataforma,
  type PlataformaDashboard,
} from "@/lib/dashboard-api";

function buildFunnelChartData(
  funil: { etapa: string; total: number }[],
  funnelStages: FunnelStage[],
) {
  const totals = new Map(funil.map((item) => [item.etapa, item.total]));
  const known = new Set(funnelStages.map((stage) => stage.id));
  const fromFunil = funnelStages
    .filter((stage) => stage.papel !== "perdido")
    .map((stage) => ({
      etapa: stage.name,
      total: totals.get(stage.id) ?? 0,
      fill: catalogColorToChartHex(stage.color),
    }))
    .filter((row) => row.total > 0);
  const extras = funil
    .filter((item) => item.total > 0 && !known.has(item.etapa))
    .map((item) => ({
      etapa: item.etapa,
      total: item.total,
      fill: "hsl(var(--primary))",
    }));
  return [...fromFunil, ...extras];
}

export const Route = createFileRoute("/_app/dashboard")({
  head: () => ({ meta: [{ title: "Dashboard — Zone Connection" }] }),
  component: Page,
});

const ANALISE_LABELS = {
  pendente: "Pendente",
  em_analise: "Em análise",
  aprovado: "Aprovada",
  reprovado: "Reprovada",
} as const;

const META_TIPO_LABEL: Record<string, string> = {
  vendas: "Vendas",
  documentacoes: "Documentações",
  vgv: "VGV",
  leads: "Leads criados",
  ligacoes: "Ligações",
  agendamentos: "Agendamentos",
};

const MESES_PT = [
  "Janeiro",
  "Fevereiro",
  "Março",
  "Abril",
  "Maio",
  "Junho",
  "Julho",
  "Agosto",
  "Setembro",
  "Outubro",
  "Novembro",
  "Dezembro",
] as const;

function money(n: number) {
  return n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

function formatMetaValor(tipo: string | null | undefined, valor: number) {
  if (tipo === "vgv") return money(valor);
  return valor.toLocaleString("pt-BR");
}

function tipoAgregado(
  informado: string | null | undefined,
  tipos: string[],
) {
  if (informado) return informado;
  if (informado === null) return null;
  const unicos = [...new Set(tipos)];
  if (unicos.length === 1) return unicos[0];
  if (unicos.length > 1) return null;
  return undefined;
}

function metaTipoLabel(tipo: string | null | undefined) {
  if (!tipo) return tipo === null ? "Tipos mistos" : null;
  return META_TIPO_LABEL[tipo] ?? tipo;
}

const META_PERIODO_CURTO: Record<string, string> = {
  diaria: "Hoje",
  semanal: "Esta semana",
  mensal: "Este mês",
  trimestral: "Trimestre",
  semestral: "Semestre",
  anual: "Este ano",
};

const META_CARD_STYLE: Record<string, { bar: string; chip: string; icon: typeof Target }> = {
  vendas: { bar: "bg-[#079ED4]", chip: "bg-[#E7F4FA] text-[#0B6E96]", icon: Target },
  documentacoes: { bar: "bg-[#057aa8]", chip: "bg-[#E7F4FA] text-[#04648a]", icon: FileText },
  vgv: { bar: "bg-[#053647]", chip: "bg-[#EEF3F6] text-[#053647]", icon: Wallet },
  leads: { bar: "bg-[#0e8f6e]", chip: "bg-[#E7F6F1] text-[#0b6b53]", icon: UserPlus },
  ligacoes: { bar: "bg-[#3B6FD8]", chip: "bg-[#E7F0FF] text-[#2a4f9e]", icon: Phone },
  agendamentos: { bar: "bg-[#7C3AED]", chip: "bg-[#F3EEFF] text-[#5B21B6]", icon: CalendarDays },
};

function MetaProgressoCard({
  meta,
}: {
  meta: DashboardCorretor["metas"][number];
}) {
  const estilo = META_CARD_STYLE[meta.tipo] ?? META_CARD_STYLE.vendas;
  const Icon = estilo.icon;
  const nome = meta.titulo?.trim() || META_TIPO_LABEL[meta.tipo] || meta.tipo;
  const valor =
    meta.tipo === "vgv"
      ? `${money(meta.atual)} de ${money(meta.valor)}`
      : `${meta.atual.toLocaleString("pt-BR")} de ${meta.valor.toLocaleString("pt-BR")}`;
  const falta = Math.max(0, meta.valor - meta.atual);
  const restante =
    meta.percentual >= 100
      ? "Meta batida"
      : meta.tipo === "vgv"
        ? `Faltam ${money(falta)}`
        : `Faltam ${falta.toLocaleString("pt-BR")}`;

  return (
    <article className="flex min-w-0 flex-col rounded-2xl border border-[#E6EEF3] bg-white p-4 shadow-[0_8px_24px_rgba(11,49,72,0.04)]">
      <div className="flex items-start justify-between gap-3">
        <span className={cn("inline-flex size-10 items-center justify-center rounded-xl", estilo.chip)}>
          <Icon className="size-4" />
        </span>
        <span className="rounded-full bg-[#F4F7F8] px-2.5 py-1 text-[11px] font-semibold text-[#5C6B76]">
          {META_PERIODO_CURTO[meta.periodo] ?? meta.periodo}
        </span>
      </div>
      <p className="mt-3 truncate text-sm font-semibold text-[#0B3148]">{nome}</p>
      <p className="mt-0.5 text-xs text-[#8B98A3]">{META_TIPO_LABEL[meta.tipo] ?? meta.tipo}</p>
      <div className="mt-4 flex items-end justify-between gap-3">
        <p className="text-2xl font-semibold tracking-tight text-[#0B3148]">
          <AnimatedNumber value={meta.percentual} format="percent" />
        </p>
        <p className="pb-0.5 text-right text-xs text-[#5C6B76]">{valor}</p>
      </div>
      <div className="mt-3 h-2 overflow-hidden rounded-full bg-[#EEF3F6]">
        <div
          className={cn("h-full rounded-full", estilo.bar)}
          style={{ width: `${Math.min(100, meta.percentual)}%` }}
        />
      </div>
      <p className="mt-2 text-xs font-medium text-[#5C6B76]">{restante}</p>
    </article>
  );
}

const DASHBOARD_PAGE_SIZE = 5;

function usePagedList<T>(items: T[], pageSize = DASHBOARD_PAGE_SIZE) {
  const [page, setPage] = useState(1);
  const totalPages = Math.max(1, Math.ceil(items.length / pageSize));

  useEffect(() => {
    setPage((current) => Math.min(Math.max(1, current), totalPages));
  }, [totalPages, items.length]);

  const pageItems = useMemo(() => {
    const start = (page - 1) * pageSize;
    return items.slice(start, start + pageSize);
  }, [items, page, pageSize]);

  return {
    page,
    setPage,
    totalPages,
    pageItems,
    total: items.length,
    showPager: items.length > pageSize,
  };
}

function ListPager({
  page,
  totalPages,
  total,
  onPageChange,
}: {
  page: number;
  totalPages: number;
  total: number;
  onPageChange: (page: number) => void;
}) {
  if (totalPages <= 1) return null;
  return (
    <div className="mt-3 flex flex-col gap-2 border-t border-black/5 pt-3 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
      <span>
        Exibindo até {DASHBOARD_PAGE_SIZE} por página · {total} no total
      </span>
      <div className="flex items-center gap-1">
        <button
          type="button"
          className="inline-flex items-center gap-0.5 rounded-md px-1.5 py-1 text-xs text-muted-foreground transition-colors hover:text-foreground disabled:pointer-events-none disabled:opacity-40 cursor-pointer"
          disabled={page <= 1}
          onClick={() => onPageChange(Math.max(1, page - 1))}
          aria-label="Página anterior"
        >
          <ChevronLeft className="h-3.5 w-3.5" />
          Anterior
        </button>
        <span className="px-2 tabular-nums text-foreground">
          Página {page} de {totalPages}
        </span>
        <button
          type="button"
          className="inline-flex items-center gap-0.5 rounded-md px-1.5 py-1 text-xs text-muted-foreground transition-colors hover:text-foreground disabled:pointer-events-none disabled:opacity-40 cursor-pointer"
          disabled={page >= totalPages}
          onClick={() => onPageChange(Math.min(totalPages, page + 1))}
          aria-label="Próxima página"
        >
          Próxima
          <ChevronRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}

const MOTIVO_COLORS = ["#f43f5e", "#fb923c", "#f59e0b", "#94a3b8", "#64748b"];

function MotivosDonut({
  items,
}: {
  items: Array<{ motivo: string; valor: number }>;
}) {
  const total = items.reduce((sum, item) => sum + item.valor, 0);
  if (total === 0) {
    return (
      <div className="mx-auto flex size-36 items-center justify-center rounded-full border-10 border-[#F5B8C4] bg-[#FFF6F7] px-3 text-center text-[11px] leading-snug text-[#C01048]">
        Nenhum lead perdido neste mês
      </div>
    );
  }
  const r = 40;
  const circ = 2 * Math.PI * r;
  let acc = 0;
  return (
    <div className="relative mx-auto size-36">
      <svg viewBox="0 0 120 120" className="-rotate-90">
        {items.map((item, index) => {
          const len = (item.valor / total) * circ;
          const node = (
            <circle
              key={item.motivo}
              cx="60"
              cy="60"
              r={r}
              fill="none"
              strokeWidth="16"
              stroke={MOTIVO_COLORS[index % MOTIVO_COLORS.length]}
              strokeDasharray={`${len} ${circ - len}`}
              strokeDashoffset={-acc}
            />
          );
          acc += len;
          return node;
        })}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-xl font-bold tabular-nums">{total}</span>
        <span className="text-[10px] text-muted-foreground">perdidos</span>
      </div>
    </div>
  );
}

const WASH: Record<string, string> = {
  teal: "border-[#8FD9CF] bg-gradient-to-br from-[#C9F4EC] to-[#F3FBFA] dark:border-[#12B5A0]/40 dark:from-[#123830] dark:to-[#141a22]",
  sky: "border-[#9DCEF5] bg-gradient-to-br from-[#D3ECFE] to-[#F4F9FE] dark:border-[#2E90FA]/40 dark:from-[#13283a] dark:to-[#141a22]",
  emerald: "border-[#8ED9B0] bg-gradient-to-br from-[#CFF6E0] to-[#F3FBF6] dark:border-[#12B76A]/40 dark:from-[#123528] dark:to-[#141a22]",
  violet: "border-[#D0BEF5] bg-gradient-to-br from-[#E6DBFF] to-[#F8F5FF] dark:border-[#875BF7]/40 dark:from-[#261838] dark:to-[#141a22]",
  rose: "border-[#F5B8C4] bg-gradient-to-br from-[#FFD6DE] to-[#FFF6F7] dark:border-[#F04464]/40 dark:from-[#3a1822] dark:to-[#141a22]",
  orange: "border-[#F5C48A] bg-gradient-to-br from-[#FFE4C4] to-[#FFF8F1] dark:border-[#F79009]/40 dark:from-[#3a2a14] dark:to-[#141a22]",
  amber: "border-[#F5C48A] bg-gradient-to-br from-[#FFE4C4] to-[#FFF8F1] dark:border-[#F79009]/40 dark:from-[#3a2a14] dark:to-[#141a22]",
};

function WashTile({
  tone,
  children,
  className,
}: {
  tone: keyof typeof WASH;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("rounded-2xl border p-3", WASH[tone], className)}>
      {children}
    </div>
  );
}

function FunnelWashBars({
  data,
}: {
  data: Array<{ etapa: string; total: number; fill?: string }>;
}) {
  const max = Math.max(...data.map((row) => row.total), 1);
  return (
    <div className="space-y-1">
      {data.map((row) => {
        const width = Math.max(8, (row.total / max) * 100);
        return (
          <div
            key={row.etapa}
            className="grid grid-cols-[minmax(0,7.5rem)_minmax(0,1fr)_auto] items-center gap-2 rounded-xl border border-[#9DCEF5] bg-gradient-to-r from-[#D3ECFE] to-[#F4F9FE] px-2.5 py-1.5 dark:border-[#2E90FA]/40 dark:from-[#13283a] dark:to-[#141a22]"
          >
            <span className="truncate text-xs font-medium">{row.etapa}</span>
            <div className="h-1.5 overflow-hidden rounded-full bg-white/80 dark:bg-black/20">
              <div
                className="h-full rounded-full"
                style={{
                  width: `${width}%`,
                  backgroundColor: row.fill ?? "#0ea5e9",
                }}
              />
            </div>
            <span className="w-5 shrink-0 text-right text-xs font-semibold tabular-nums">
              {row.total}
            </span>
          </div>
        );
      })}
    </div>
  );
}

function ConversionRing({
  value,
  caption,
}: {
  value: number;
  caption?: string;
}) {
  const pct = Math.max(0, Math.min(100, value));
  const r = 42;
  const c = 2 * Math.PI * r;
  const offset = c - (pct / 100) * c;
  return (
    <div className="flex flex-col items-center">
      <div className="relative size-24">
        <svg viewBox="0 0 128 128" className="-rotate-90">
          <circle
            cx="64"
            cy="64"
            r={r}
            fill="none"
            strokeWidth="10"
            stroke="#B6EFE6"
          />
          <circle
            cx="64"
            cy="64"
            r={r}
            fill="none"
            strokeWidth="10"
            strokeLinecap="round"
            strokeDasharray={c}
            strokeDashoffset={offset}
            stroke="#12B5A0"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-xl font-bold tabular-nums tracking-tight">
            {pct.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%
          </span>
        </div>
      </div>
      {caption ? (
        <p className="mt-2 text-center text-xs text-muted-foreground">
          {caption}
        </p>
      ) : null}
    </div>
  );
}

function AgendaStatusBadge({
  status,
  startsAt,
}: {
  status: string;
  startsAt: string;
}) {
  if (status === "concluido") {
    return (
      <span className="rounded-full bg-emerald-500/12 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 dark:text-emerald-300">
        Concluído
      </span>
    );
  }
  const late = new Date(startsAt).getTime() < Date.now();
  if (late) {
    return (
      <span className="rounded-full bg-rose-500/12 px-2 py-0.5 text-[10px] font-semibold text-rose-700 dark:text-rose-300">
        Atrasado
      </span>
    );
  }
  return (
    <span className="rounded-full bg-amber-500/12 px-2 py-0.5 text-[10px] font-semibold text-amber-800 dark:text-amber-300">
      Pendente
    </span>
  );
}

type PanelHref =
  | "/leads"
  | "/leads-perdidos"
  | "/clientes"
  | "/vendas"
  | "/documentacao"
  | "/financeiro/comissao"
  | "/agenda"
  | "/metas"
  | "/funil"
  | "/corretores"
  | "/taxa-conversao";

function PanelLink({
  to,
  children,
}: {
  to: PanelHref;
  children: ReactNode;
}) {
  return (
    <Button
      asChild
      variant="outline"
      size="sm"
      className={SOFT_BTN}
    >
      <Link to={to}>{children}</Link>
    </Button>
  );
}

/** Primeiro e último dia do mês, no formato da tela de Vendas. */
function intervaloDoMes(ano: number, mes: number) {
  const ultimoDia = new Date(Date.UTC(ano, mes, 0)).getUTCDate();
  const mm = String(mes).padStart(2, "0");
  return {
    de: `${ano}-${mm}-01`,
    ate: `${ano}-${mm}-${String(ultimoDia).padStart(2, "0")}`,
  };
}

/** Ano/mês corrente no fuso de Brasília (UTC−3). */
function agoraBrasil() {
  const brasil = new Date(Date.now() - 3 * 60 * 60 * 1000);
  return {
    ano: brasil.getUTCFullYear(),
    mes: brasil.getUTCMonth() + 1,
  };
}

const PLANO_LABEL: Record<string, string> = {
  solo: "Solo",
  bronze: "Bronze",
  prata: "Prata",
  ouro: "Ouro",
};

function DashboardPlataformaView() {
  const agora = useMemo(() => agoraBrasil(), []);
  const [mes, setMes] = useState(agora.mes);
  const [ano, setAno] = useState(agora.ano);
  const [data, setData] = useState<PlataformaDashboard | null>(null);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setErro(null);
    void fetchDashboardPlataforma({ mes, ano })
      .then((resumo) => {
        if (!active) return;
        setData(resumo);
      })
      .catch((error: unknown) => {
        if (!active) return;
        setData(null);
        setErro(error instanceof ApiError ? error.message : "Não foi possível carregar o dashboard.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [mes, ano]);

  return (
    <div className="space-y-4">
      <PageHeader
        title="Dashboard"
        description="Comercial, carteira e receita contratada da Zone Connection."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Select value={String(mes)} onValueChange={(value) => setMes(Number(value))}>
              <SelectTrigger className="w-36">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {["Janeiro","Fevereiro","Março","Abril","Maio","Junho","Julho","Agosto","Setembro","Outubro","Novembro","Dezembro"].map((nome, index) => (
                  <SelectItem key={nome} value={String(index + 1)}>{nome}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={String(ano)} onValueChange={(value) => setAno(Number(value))}>
              <SelectTrigger className="w-24">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {[agora.ano, agora.ano - 1, agora.ano - 2].map((value) => (
                  <SelectItem key={value} value={String(value)}>{value}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button asChild size="sm" className="gap-2">
              <Link to="/tenants" search={{ novo: true }}>
                <Plus className="h-4 w-4" />
                Novo cliente
              </Link>
            </Button>
          </div>
        }
      />
      {loading ? (
        <InlineSpinner />
      ) : erro || !data ? (
        <p className="text-sm text-destructive">{erro ?? "Sem dados."}</p>
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <FinanceKpiCard label="Leads no mês" value={data.comercial.novos} format="number" icon={UsersRound} tone="blue" href="/leads" />
            <FinanceKpiCard label="Em andamento" value={data.comercial.emAndamento} format="number" icon={Building2} tone="teal" href="/funil" />
            <FinanceKpiCard label="Convertidos no mês" value={data.comercial.convertidos} format="number" icon={Plus} tone="emerald" href="/tenants" />
            <FinanceKpiCard
              label="Conversão"
              value={data.comercial.taxaConversao == null ? 0 : Math.round(data.comercial.taxaConversao * 1000) / 10}
              format="percent"
              icon={Wallet}
              tone="violet"
              href="/funil"
              valueLabel={data.comercial.taxaConversao == null ? "—" : undefined}
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <FinanceKpiCard label="Imobiliárias" value={data.carteira.total} format="number" icon={Building2} tone="blue" href="/tenants" />
            <FinanceKpiCard label="Cadastros ativos" value={data.carteira.ativos} format="number" icon={Building2} tone="teal" href="/tenants" />
            <FinanceKpiCard label="Cadastros inativos" value={data.carteira.inativos} format="number" icon={UsersRound} tone="orange" href="/tenants" />
            <FinanceKpiCard label="MRR contratado" value={data.receita.mrr} icon={Banknote} tone="emerald" href="/financeiro/visao-geral" />
          </div>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <FinanceKpiCard label="Adesões contratadas" value={data.receita.adesoesContratadas} icon={Wallet} tone="blue" href="/financeiro/contas-a-receber" />
            <FinanceKpiCard label="Recebido no mês" value={data.receita.recebido} icon={Banknote} tone="teal" href="/financeiro/contas-a-receber" />
            <FinanceKpiCard label="A receber em aberto" value={data.receita.aReceberAberto} icon={Wallet} tone="orange" href="/financeiro/contas-a-receber" />
            <FinanceKpiCard label="Vencido" value={data.receita.vencido} icon={Banknote} tone="red" href="/financeiro/contas-a-receber" />
          </div>
          <div className="grid gap-3 xl:grid-cols-[16rem_minmax(0,1fr)_minmax(0,1fr)]">
            <PagePanel title="Planos" description={`${data.comercial.total} leads no total da plataforma.`}>
              {data.carteira.porPlano.length === 0 ? (
                <p className="text-sm text-muted-foreground">Nenhuma imobiliária cadastrada.</p>
              ) : (
                <ul className="space-y-2.5">
                  {data.carteira.porPlano.map((item) => {
                    const max = Math.max(...data.carteira.porPlano.map((row) => row.total), 1);
                    return (
                      <li key={item.plano}>
                        <div className="mb-1 flex justify-between gap-3 text-sm">
                          <span>{PLANO_LABEL[item.plano] ?? item.plano}</span>
                          <span className="font-semibold tabular-nums">{item.total}</span>
                        </div>
                        <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                          <div className="h-full rounded-full bg-[#079ED4]" style={{ width: `${(item.total / max) * 100}%` }} />
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </PagePanel>
            <PagePanel
              title="Leads sem movimento há 7 dias"
              action={<Button asChild variant="ghost" size="sm"><Link to="/funil">Funil</Link></Button>}
            >
              {data.acompanhamento.leadsSemMovimento.length === 0 ? (
                <p className="py-6 text-center text-sm text-muted-foreground">Nenhum lead parado.</p>
              ) : (
                <ul className="grid gap-1.5 sm:grid-cols-2 xl:grid-cols-1">
                  {data.acompanhamento.leadsSemMovimento.map((lead) => (
                    <li key={lead.id} className="truncate rounded-lg bg-muted/40 px-3 py-2 text-sm">{lead.nome}</li>
                  ))}
                </ul>
              )}
            </PagePanel>
            <PagePanel
              title="Assinaturas em atenção"
              description="Atrasadas ou suspensas."
              action={<Button asChild variant="ghost" size="sm"><Link to="/financeiro/contas-a-receber">Títulos</Link></Button>}
            >
              {data.acompanhamento.assinaturasAtencao.length === 0 ? (
                <p className="py-6 text-center text-sm text-muted-foreground">Nenhuma assinatura nesses status.</p>
              ) : (
                <ul className="space-y-1.5 text-sm">
                  {data.acompanhamento.assinaturasAtencao.map((item) => (
                    <li key={item.id} className="flex items-center justify-between gap-2 rounded-lg bg-muted/40 px-3 py-2">
                      <span className="min-w-0 truncate">{item.tenantNome}</span>
                      <span className="shrink-0 text-xs text-muted-foreground">{item.status} · {brl(item.valorMensalidade)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </PagePanel>
          </div>
          <PagePanel title="Clientes convertidos recentemente">
            {data.carteira.recemConvertidos.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">Nenhuma conversão registrada.</p>
            ) : (
              <ul className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
                {data.carteira.recemConvertidos.map((item) => (
                  <li key={item.leadId} className="rounded-xl border border-black/5 bg-muted/30 px-3 py-3">
                    <span className="block truncate text-sm font-medium">{item.nome}</span>
                    <span className="text-xs text-muted-foreground">{new Date(item.criadoEm).toLocaleDateString("pt-BR")}</span>
                  </li>
                ))}
              </ul>
            )}
          </PagePanel>
        </>
      )}
    </div>
  );
}

function Page() {
  const user = getSession();
  const dashboardLiberado = Boolean(
    user &&
      hasUserModule(
        user.role,
        user.permissions,
        "dashboard",
        user.tenant?.plano,
      ),
  );

  if (user?.role === "super_admin") {
    return <DashboardPlataformaView />;
  }

  if (isCorretorLike(user?.role)) {
    return <DashboardCorretorView />;
  }

  if (user?.role === "admin" || user?.role === "gerente" || dashboardLiberado) {
    return <DashboardAdminView />;
  }

  return (
    <div>
      <PageHeader
        title="Dashboard"
        description="Painel gerencial disponível para admin e gerente."
      />
      <SemConexao
        title="Sem painel para este perfil"
        description="Peça ao administrador para liberar o módulo Dashboard nas permissões do seu usuário."
      />
    </div>
  );
}

function DashboardAdminView() {
  const user = getSession();
  const navigate = useNavigate();
  const { funnelStages, origens } = useCatalog();
  const agora = useMemo(() => agoraBrasil(), []);
  const [mes, setMes] = useState(agora.mes);
  const [ano, setAno] = useState(agora.ano);
  const [origemFilter, setOrigemFilter] = useState("all");
  const [operacaoFilter, setOperacaoFilter] = useState<
    "all" | "lancamento" | "usado" | "captacao"
  >("all");
  const [equipeIds, setEquipeIds] = useState<string[]>([]);
  const [equipes, setEquipes] = useState<Equipe[]>([]);
  const [summary, setSummary] = useState<DashboardAdmin | null>(null);
  const [loading, setLoading] = useState(true);
  const awaitingFirst = loading && !summary;
  const isPlatformAdmin = user?.role === "super_admin";
  const isSolo = user?.tenant?.plano === "solo";
  const modules = user?.tenant?.modules ?? null;
  const plano = user?.tenant?.plano ?? null;
  const dashCan = (path: string) =>
    Boolean(
      user &&
        canAccessRoute(
          user.role,
          path,
          modules,
          plano,
          user.permissions ?? null,
        ),
    );
  const showDoc = isPlatformAdmin || dashCan("/documentacao");
  const showVendas = isPlatformAdmin || dashCan("/vendas");
  const showComissao =
    isPlatformAdmin || (canSeeComissao(user) && dashCan("/financeiro/comissao"));
  const showRanking = !isSolo && dashCan("/corretores");
  const showEquipes = !isSolo && !isPlatformAdmin && dashCan("/equipes");
  const showMetas = isPlatformAdmin || dashCan("/metas");
  const showPerdidos = isPlatformAdmin || dashCan("/leads-perdidos");
  const showAgenda = isPlatformAdmin || dashCan("/agenda");
  const showFunil = isPlatformAdmin || dashCan("/funil");

  const anosDisponiveis = useMemo(() => {
    const list: number[] = [];
    for (let y = agora.ano; y >= agora.ano - 5; y -= 1) list.push(y);
    return list;
  }, [agora.ano]);

  const filtrosEntrada = useMemo(
    () => ({
      mes,
      ano,
      origem: origemFilter === "all" ? undefined : origemFilter,
      operacao:
        operacaoFilter === "lancamento" ||
        operacaoFilter === "usado" ||
        operacaoFilter === "captacao"
          ? operacaoFilter
          : undefined,
      equipeIds: equipeIds.length > 0 ? equipeIds : undefined,
    }),
    [mes, ano, origemFilter, operacaoFilter, equipeIds],
  );

  useEffect(() => {
    if (isSolo) return;
    let ativo = true;
    void fetchEquipes()
      .then((lista) => {
        if (ativo) setEquipes(lista.filter((equipe) => equipe.status === "ativo"));
      })
      .catch(() => {
        if (ativo) setEquipes([]);
      });
    return () => {
      ativo = false;
    };
  }, [isSolo]);

  const load = useCallback(async (quiet = false) => {
    if (!quiet) setLoading(true);
    try {
      setSummary(await fetchDashboardAdmin(filtrosEntrada));
    } catch (err) {
      toast.error(
        err instanceof ApiError
          ? err.message
          : "Não foi possível carregar o dashboard.",
      );
    } finally {
      if (!quiet) setLoading(false);
    }
  }, [filtrosEntrada]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    const refresh = () => {
      void load(true);
    };
    window.addEventListener("crm-leads-changed", refresh);
    return () => window.removeEventListener("crm-leads-changed", refresh);
  }, [load]);

  useVisiblePoll(() => {
    void load(true);
  });

  const funnelData = useMemo(() => {
    if (!summary) return [];
    return buildFunnelChartData(summary.funil, funnelStages);
  }, [summary, funnelStages]);

  const mesLabel = useMemo(
    () =>
      new Date(Date.UTC(ano, mes - 1, 1)).toLocaleDateString("pt-BR", {
        month: "long",
        year: "numeric",
        timeZone: "UTC",
      }),
    [mes, ano],
  );

  const perdidosMotivos = summary?.perdidos.motivos ?? [];
  const agendaItens = summary?.agenda.itens ?? [];
  const rankingItens = summary?.ranking ?? [];
  const equipesItens = summary?.equipes ?? [];
  const metasEquipes = summary?.metas.equipes ?? [];
  const metasCorretores = summary?.metas.corretores ?? [];

  const perdidosPage = usePagedList(perdidosMotivos);
  const agendaPage = usePagedList(agendaItens);
  const rankingPage = usePagedList(rankingItens);
  const equipesPage = usePagedList(equipesItens);
  const metasEquipesPage = usePagedList(metasEquipes);
  const metasCorretoresPage = usePagedList(metasCorretores);

  const showCaptacao = isTenantOperationEnabled(modules, "captacao");
  const botoesOperacao = (
    <div className="mt-3 flex flex-wrap gap-1">
      {(
        [
          ["lancamento", "Lançamentos"],
          ["all", "Geral"],
          ["usado", "Usados"],
          ...(showCaptacao ? ([["captacao", "Captações"]] as const) : []),
        ] as const
      ).map(([id, label]) => (
        <button
          key={id}
          type="button"
          className={cn(
            "inline-flex shrink-0 items-center rounded-lg px-3 py-2 text-[13px] font-semibold transition-colors",
            operacaoFilter === id
              ? "bg-[#079ED4] text-white shadow-sm"
              : "bg-secondary text-muted-foreground hover:bg-accent",
          )}
          onClick={() => setOperacaoFilter(id)}
        >
          {label}
        </button>
      ))}
    </div>
  );

  const filtros = (
    <Popover>
      <PopoverTrigger asChild>
        <Button type="button" variant="outline" size="sm" className="gap-2">
          <SlidersHorizontal className="h-4 w-4" />
          Filtros
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-72 space-y-3">
        <div className="space-y-1">
          <Label className={FILTER_LABEL}>Mês</Label>
          <Select value={String(mes)} onValueChange={(v) => setMes(Number(v))}>
            <SelectTrigger className={cn("w-full", FILTER_CONTROL)}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {MESES_PT.map((nome, idx) => (
                <SelectItem key={nome} value={String(idx + 1)}>
                  {nome}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1">
          <Label className={FILTER_LABEL}>Ano</Label>
          <Select value={String(ano)} onValueChange={(v) => setAno(Number(v))}>
            <SelectTrigger className={cn("w-full", FILTER_CONTROL)}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {anosDisponiveis.map((y) => (
                <SelectItem key={y} value={String(y)}>
                  {y}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        {equipes.length > 0 ? (
          <div className="space-y-1">
            <div className="flex items-center justify-between gap-2">
              <Label className={FILTER_LABEL}>Equipes</Label>
              {equipeIds.length > 0 ? (
                <button
                  type="button"
                  className="text-xs font-medium text-[#079ED4] hover:underline"
                  onClick={() => setEquipeIds([])}
                >
                  Todas
                </button>
              ) : null}
            </div>
            <div className="max-h-40 space-y-1 overflow-y-auto rounded-md border border-black/10 p-2">
              {equipes.map((equipe) => {
                const marcada = equipeIds.includes(equipe.id);
                return (
                  <label
                    key={equipe.id}
                    className="flex cursor-pointer items-center gap-2 rounded-md px-1 py-1 text-sm hover:bg-secondary"
                  >
                    <Checkbox
                      checked={marcada}
                      onCheckedChange={(checked) => {
                        setEquipeIds((atual) =>
                          checked === true
                            ? [...atual, equipe.id]
                            : atual.filter((id) => id !== equipe.id),
                        );
                      }}
                    />
                    <span className="truncate">{equipe.name}</span>
                  </label>
                );
              })}
            </div>
            <p className="text-[11px] text-muted-foreground">
              {equipeIds.length === 0
                ? "Visão geral da imobiliária."
                : equipeIds.length === 1
                  ? "1 equipe selecionada."
                  : `${equipeIds.length} equipes selecionadas.`}
            </p>
          </div>
        ) : null}
        <div className="space-y-1">
          <Label className={FILTER_LABEL}>Origem</Label>
          <Select value={origemFilter} onValueChange={setOrigemFilter}>
            <SelectTrigger className={cn("w-full", FILTER_CONTROL)}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todas</SelectItem>
              {origens.map((o) => (
                <SelectItem key={o} value={o}>
                  {o}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </PopoverContent>
    </Popover>
  );

  if (awaitingFirst) {
    return (
      <div>
        <PageHeader
          eyebrow="Bem-vindo(a)"
          title={user?.tenant?.name || "Dashboard"}
          description={
            <>
              <p>Visão gerencial da imobiliária.</p>
              {botoesOperacao}
            </>
          }
          actions={filtros}
        />
      </div>
    );
  }

  if (!summary) {
    return (
      <div>
        <PageHeader title="Dashboard" actions={filtros} />
        <SemConexao
          title="Indicadores indisponíveis"
          description="Não foi possível carregar os dados do dashboard."
        />
      </div>
    );
  }

  if (operacaoFilter === "captacao") {
    const cap = summary.captacao;
    const capFunil = (cap?.funil ?? [])
      .filter((row) => row.total > 0)
      .map((row) => ({
        etapa: row.etapa,
        total: row.total,
        fill: row.color ? catalogColorToChartHex(row.color) : "#0ea5e9",
      }));
    return (
      <div className="space-y-5">
        <PageHeader
          eyebrow="Bem-vindo(a)"
          title={user?.tenant?.name || "Dashboard"}
          description={
            <>
              <p className="max-w-2xl">
                Captações · {mesLabel} · comparação com o mês anterior.
              </p>
              {botoesOperacao}
            </>
          }
          actions={filtros}
        />
        {loading ? (
          <InlineSpinner label="Atualizando indicadores…" />
        ) : null}
        <PagePanel
          inset="muted"
          title="Captações do mês"
          description={`Novas captações registradas em ${mesLabel}.`}
          action={<PanelLink to="/captacao/visao-geral">Ver captação</PanelLink>}
        >
          <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
            <FinanceKpiCard
              label="Novas captações"
              value={cap?.novas.valor ?? 0}
              evolucaoPct={cap?.novas.evolucaoPct}
              valorMesAnterior={cap?.novas.valorMesAnterior}
              icon={Home}
              tone="violet"
              format="number"
              variant="dash"
            />
            <FinanceKpiCard
              label="Captações ativas"
              value={cap?.ativas ?? 0}
              icon={Kanban}
              tone="orange"
              format="number"
              variant="dash"
            />
            <FinanceKpiCard
              label="Imóveis captados"
              value={cap?.captados ?? 0}
              icon={Home}
              tone="emerald"
              format="number"
              variant="dash"
            />
            <FinanceKpiCard
              label="Proprietários"
              value={cap?.proprietarios ?? 0}
              icon={UsersRound}
              tone="blue"
              format="number"
              variant="dash"
            />
          </div>
        </PagePanel>
        <PagePanel
          inset="muted"
          title="Acompanhamento"
          description="Captações paradas, avisos do portal e exclusividade."
          action={<PanelLink to="/captacao/funil">Ver funil</PanelLink>}
        >
          <div className="grid grid-cols-2 gap-3 xl:grid-cols-3">
            <FinanceKpiCard
              label="Captações paradas"
              value={cap?.paradas ?? 0}
              icon={AlertTriangle}
              tone="orange"
              format="number"
              variant="dash"
            />
            <FinanceKpiCard
              label="Avisos do portal"
              value={cap?.portal ?? 0}
              icon={KeyRound}
              tone="teal"
              format="number"
              variant="dash"
            />
            <FinanceKpiCard
              label="Exclusividade"
              value={cap?.exclusividade ?? 0}
              icon={FileCheck2}
              tone="violet"
              format="number"
              variant="dash"
            />
          </div>
        </PagePanel>
        <PagePanel
          inset="muted"
          title="Funil de captação"
          description="Volume atual em cada etapa do funil de captação."
          action={<PanelLink to="/captacao/funil">Ver funil</PanelLink>}
        >
          {capFunil.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Nenhuma captação nas etapas ativas.
            </p>
          ) : (
            <FunnelWashBars data={capFunil} />
          )}
        </PagePanel>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <PageHeader
          eyebrow="Bem-vindo(a)"
          title={user?.tenant?.name || "Dashboard"}
          description={
            <>
              <p className="max-w-2xl">
                Visão gerencial · {mesLabel} · comparação com o mês anterior.
              </p>
              {botoesOperacao}
            </>
          }
          actions={filtros}
        />

      {loading ? (
        <InlineSpinner label="Atualizando indicadores…" />
      ) : null}

      <PagePanel
        inset="muted"
        guia="dashboard-kpis"
        title="Entrada do mês"
        description={`Novos leads${showVendas ? " e VGV" : ""} em ${mesLabel}.`}
        action={<PanelLink to="/leads">Ver leads</PanelLink>}
      >
        <div
          className={
            showVendas
              ? "grid grid-cols-2 gap-3 xl:grid-cols-4"
              : "grid grid-cols-2 gap-3 xl:grid-cols-3"
          }
        >
          <FinanceKpiCard
            label="Novos leads (mês)"
            value={summary.entradas.mes.valor}
            evolucaoPct={summary.entradas.mes.evolucaoPct}
            valorMesAnterior={summary.entradas.mes.valorMesAnterior}
            icon={TrendingUp}
            tone="emerald"
            format="number"
            variant="dash"
            onClick={() => void navigate({ to: "/leads", search: {} })}
          />
          <FinanceKpiCard
            label="Novos hoje"
            value={summary.entradas.hoje}
            icon={UsersRound}
            tone="blue"
            format="number"
            variant="dash"
            onClick={() => void navigate({ to: "/leads", search: {} })}
          />
          <FinanceKpiCard
            label="Novos na semana"
            value={summary.entradas.semana}
            icon={ClipboardList}
            tone="violet"
            format="number"
            variant="dash"
            onClick={() => void navigate({ to: "/leads", search: {} })}
          />
          {showVendas ? (
          <FinanceKpiCard
            label="VGV vendido (mês)"
            value={summary.conversao.vgv.valor}
            evolucaoPct={summary.conversao.vgv.evolucaoPct}
            valorMesAnterior={summary.conversao.vgv.valorMesAnterior}
            icon={Wallet}
            tone="teal"
            variant="dash"
            onClick={() =>
              void navigate({
                to: "/vendas",
                search: intervaloDoMes(ano, mes),
              })
            }
          />
          ) : null}
        </div>
      </PagePanel>

      {modules?.leadsFrios === true && summary.leadsFrios ? (
        <PagePanel
          inset="muted"
          title="Leads frios"
          description={`Fora da entrada de ${mesLabel}. Quem entrou na base neste mês, o estoque atual e quem já saiu.`}
          action={<PanelLink to="/leads-frios">Ver base fria</PanelLink>}
        >
          <div className="grid grid-cols-2 gap-3 xl:grid-cols-3">
            <FinanceKpiCard
              label="Entraram no mês"
              value={summary.leadsFrios.entraramMes}
              icon={Snowflake}
              tone="blue"
              format="number"
              variant="dash"
              onClick={() => void navigate({ to: "/leads-frios" })}
            />
            <FinanceKpiCard
              label="Na base agora"
              value={summary.leadsFrios.total}
              icon={Snowflake}
              tone="violet"
              format="number"
              variant="dash"
              onClick={() => void navigate({ to: "/leads-frios" })}
            />
            <FinanceKpiCard
              label="Saíram da base"
              value={summary.leadsFrios.sairam}
              icon={Snowflake}
              tone="emerald"
              format="number"
              variant="dash"
              onClick={() => void navigate({ to: "/leads", search: { distribuicao: "baseFria" } })}
            />
          </div>
        </PagePanel>
      ) : null}

      <PagePanel
        inset="muted"
        title="Precisa de atenção"
        description={
          isPlatformAdmin
            ? "Leads parados, perdidos e taxa de conversão neste período."
            : "Leads sem dono, parados e perdidos neste período."
        }
        action={<PanelLink to="/leads">Ver leads</PanelLink>}
      >
        <div
          className={
            isPlatformAdmin
              ? showDoc || showVendas
                ? "grid grid-cols-2 gap-3 xl:grid-cols-3"
                : "grid grid-cols-2 gap-3"
              : showDoc || showVendas
                ? "grid grid-cols-2 gap-3 xl:grid-cols-4"
                : "grid grid-cols-2 gap-3 xl:grid-cols-3"
          }
        >
          {isPlatformAdmin ? null : (
            <FinanceKpiCard
              label="Sem corretor atribuído"
              value={summary.atencao.semDono}
              icon={UserX}
              tone="orange"
              format="number"
              variant="dash"
            />
          )}
          <FinanceKpiCard
            label={`Parados (${summary.atencao.diasParado}d)`}
            value={summary.atencao.parados}
            icon={AlertTriangle}
            tone="rose"
            format="number"
            variant="dash"
          />
          <FinanceKpiCard
            label="Perdidos no mês"
            value={summary.perdidos.mes.valor}
            evolucaoPct={summary.perdidos.mes.evolucaoPct}
            valorMesAnterior={summary.perdidos.mes.valorMesAnterior}
            invertEvolucao
            icon={UserX}
            tone="red"
            format="number"
            variant="dash"
          />
          {showDoc ? (
          <FinanceKpiCard
            label={
              isPlatformAdmin ? "Taxa de conversão" : "Conversão (doc → venda)"
            }
            value={summary.conversao.taxa.valor}
            evolucaoPct={summary.conversao.taxa.evolucaoPct}
            valorMesAnterior={summary.conversao.taxa.valorMesAnterior}
            icon={Goal}
            tone="teal"
            format="percent"
            variant="dash"
          />
          ) : showVendas ? (
          <FinanceKpiCard
            label="Vendas no mês"
            value={summary.conversao.vendas.valor}
            evolucaoPct={summary.conversao.vendas.evolucaoPct}
            valorMesAnterior={summary.conversao.vendas.valorMesAnterior}
            icon={Goal}
            tone="teal"
            format="number"
            variant="dash"
          />
          ) : null}
        </div>
      </PagePanel>

      {isPlatformAdmin ? null : showDoc || showComissao ? (
      <div
        className={
          showDoc && showComissao
            ? "grid gap-4 xl:grid-cols-2"
            : "grid gap-4"
        }
      >
        {showDoc ? (
        <PagePanel
          inset="muted"
          title="Pipeline de documentação"
          description="Aprovadas, reprovadas e em análise — mesmos totais da tela Documentação."
          action={<PanelLink to="/documentacao">Ver documentação</PanelLink>}
        >
          <DashPipelineDonut
            aprovadas={summary.documentacaoPipeline.aprovadas.valor}
            reprovadas={summary.documentacaoPipeline.reprovadas.valor}
            emAnalise={summary.documentacaoPipeline.emAnalise.valor}
          />
        </PagePanel>
        ) : null}

        {showComissao ? (
        <PagePanel
          inset="muted"
          guia="dashboard-comissao"
          title={
            summary.comissao.papel === "admin"
              ? "Comissões do mês"
              : "Sua comissão do mês"
          }
          description={
            summary.comissao.papel === "admin"
              ? `Comissão líquida lançada nas vendas de ${mesLabel}.`
              : summary.comissao.papel === "gerente"
                ? `O que falta receber e o que já foi pago em ${mesLabel} (sua fatia de gerente).`
                : `O que falta receber e o que já foi pago em ${mesLabel}.`
          }
          action={<PanelLink to="/financeiro/comissao">Ver comissões</PanelLink>}
        >
          <div className="grid grid-cols-2 gap-3">
            <FinanceKpiCard
              label={
                summary.comissao.papel === "admin"
                  ? "Total líquido"
                  : "A receber"
              }
              value={
                summary.comissao.papel === "admin"
                  ? summary.comissao.total.valor
                  : summary.comissao.aReceber.valor
              }
              evolucaoPct={
                summary.comissao.papel === "admin"
                  ? summary.comissao.total.evolucaoPct
                  : summary.comissao.aReceber.evolucaoPct
              }
              valorMesAnterior={
                summary.comissao.papel === "admin"
                  ? summary.comissao.total.valorMesAnterior
                  : summary.comissao.aReceber.valorMesAnterior
              }
              icon={Percent}
              tone="violet"
              variant="dash"
            />
            <FinanceKpiCard
              label="Pagas"
              value={summary.comissao.paga.valor}
              evolucaoPct={summary.comissao.paga.evolucaoPct}
              valorMesAnterior={summary.comissao.paga.valorMesAnterior}
              icon={CheckCircle2}
              tone="emerald"
              variant="dash"
            />
            <FinanceKpiCard
              label="Comissão sem previsão"
              value={summary.comissao.semPrevisao?.valor ?? 0}
              evolucaoPct={summary.comissao.semPrevisao?.evolucaoPct}
              valorMesAnterior={summary.comissao.semPrevisao?.valorMesAnterior}
              icon={CalendarX}
              tone="red"
              variant="dash"
              className="col-span-2"
            />
          </div>
        </PagePanel>
        ) : null}
      </div>
      ) : null}

      {isSolo || isPlatformAdmin ? (
        showDoc || showVendas ? (
        <PagePanel
          inset="muted"
          title={showDoc ? "Documentações" : "Vendas"}
          description={`Resumo de ${mesLabel}.`}
          action={
            <PanelLink to={showDoc ? "/documentacao" : "/vendas"}>
              {showDoc ? "Ver documentação" : "Ver vendas"}
            </PanelLink>
          }
        >
          <DashDocResumo
            aprovadas={summary.documentacaoPipeline.aprovadas.valor}
            vendas={summary.conversao.vendas.valor}
            vgv={summary.conversao.vgv.valor}
            showAprovacoes={showDoc}
          />
        </PagePanel>
        ) : null
      ) : showRanking || showEquipes || showDoc || showVendas ? (
      <section
        className={
          [showRanking, showEquipes, showDoc || showVendas].filter(Boolean)
            .length >= 3
            ? "grid min-w-0 gap-4 xl:grid-cols-3"
            : [showRanking, showEquipes, showDoc || showVendas].filter(Boolean)
                  .length === 2
              ? "grid min-w-0 gap-4 xl:grid-cols-2"
              : "grid min-w-0 gap-4"
        }
      >
        {showRanking ? (
        <PagePanel
          inset="muted"
          title="Ranking de corretores"
          description="Ordenado por VGV do mês."
          action={<PanelLink to="/corretores">Ver corretores</PanelLink>}
        >
          {rankingItens.length === 0 ? (
            <p className="py-4 text-sm text-muted-foreground">
              Nenhum corretor ativo.
            </p>
          ) : (
            <>
              <DashRankBars
                format="money"
                items={rankingPage.pageItems.map((r) => ({
                  id: r.corretorId,
                  nome: r.nome,
                  valor: r.vgv.valor,
                }))}
              />
              <ListPager
                page={rankingPage.page}
                totalPages={rankingPage.totalPages}
                total={rankingPage.total}
                onPageChange={rankingPage.setPage}
              />
            </>
          )}
        </PagePanel>
        ) : null}

        {showEquipes ? (
        <PagePanel
          inset="muted"
          title="Carteira por equipe"
          description="Leads e clientes ativos por time."
          action={<PanelLink to="/leads">Ver carteira</PanelLink>}
        >
          {equipesItens.length === 0 ? (
            <p className="py-4 text-sm text-muted-foreground">
              Nenhuma equipe cadastrada.
            </p>
          ) : (
            <DashShareDonut
              centerLabel="Total"
              items={equipesItens.map((eq) => ({
                nome: eq.nome,
                valor: eq.total,
              }))}
            />
          )}
        </PagePanel>
        ) : null}

        {showDoc || showVendas ? (
        <PagePanel
          inset="muted"
          title={showDoc ? "Documentações" : "Vendas"}
          description={`Resumo de ${mesLabel}.`}
          action={
            <PanelLink to={showDoc ? "/documentacao" : "/vendas"}>
              {showDoc ? "Ver documentação" : "Ver vendas"}
            </PanelLink>
          }
        >
          <DashDocResumo
            aprovadas={summary.documentacaoPipeline.aprovadas.valor}
            vendas={summary.conversao.vendas.valor}
            vgv={summary.conversao.vgv.valor}
            showAprovacoes={showDoc}
          />
        </PagePanel>
        ) : null}
      </section>
      ) : null}

      {showFunil || showDoc || showVendas || isPlatformAdmin ? (
      <section
        data-guia="dashboard-funil"
        className={
          showFunil && (showDoc || showVendas || isPlatformAdmin)
            ? "grid min-w-0 gap-4 xl:grid-cols-[minmax(0,1.4fr)_minmax(18rem,1fr)]"
            : "grid min-w-0 gap-4"
        }
      >
        {showFunil ? (
        <PagePanel
          inset="muted"
          title="Funil geral"
          description="Leads ativos nas etapas do funil de vendas."
          action={<PanelLink to="/funil">Ver funil</PanelLink>}
        >
          {funnelData.length === 0 ? (
            <p className="rounded-xl border border-[#9DCEF5] bg-gradient-to-br from-[#D3ECFE] to-[#F4F9FE] py-10 text-center text-sm text-[#1570C8] dark:border-[#2E90FA]/40 dark:from-[#13283a] dark:to-[#141a22] dark:text-[#7DD3FC]">
              Nenhum lead ativo no funil.
            </p>
          ) : (
            <FunnelWashBars data={funnelData} />
          )}
        </PagePanel>
        ) : null}

        {showDoc || showVendas || isPlatformAdmin ? (
        <PagePanel
          inset="muted"
          title="Conversão do mês"
          description={
            isPlatformAdmin
              ? "% de conversão do mês (vs mês anterior)."
              : showDoc
                ? "Documentações, aprovações e vendas do período (vs recorte anterior)."
                : "Vendas do mês (vs mês anterior)."
          }
          action={
            <PanelLink
              to={
                isPlatformAdmin
                  ? "/taxa-conversao"
                  : showDoc
                    ? "/documentacao"
                    : "/vendas"
              }
            >
              {isPlatformAdmin
                ? "Ver conversão"
                : showDoc
                  ? "Ver documentação"
                  : "Ver vendas"}
            </PanelLink>
          }
        >
          <div className="space-y-2">
            <div className="flex flex-col items-stretch gap-2 sm:flex-row sm:items-center">
              {isPlatformAdmin || showDoc ? (
              <WashTile tone="teal" className="flex justify-center p-2 sm:w-28 sm:shrink-0">
                <ConversionRing value={summary.conversao.taxa.valor} />
              </WashTile>
              ) : null}
              <div className="w-full min-w-0 flex-1 space-y-1.5">
                {isPlatformAdmin || !showDoc ? null : (
                  <>
                  <WashTile tone="sky" className="flex items-center gap-2.5 py-1.5">
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-[#2E90FA] text-white shadow-[0_6px_14px_rgba(46,144,250,0.35)]">
                      <FileText className="size-3.5" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="text-sm text-muted-foreground">
                          Documentações
                        </span>
                        <span className="font-semibold tabular-nums">
                          {summary.conversao.documentacoes.valor}
                        </span>
                      </div>
                      <EvolucaoBadge
                        value={summary.conversao.documentacoes.evolucaoPct}
                        previous={
                          summary.conversao.documentacoes.valorMesAnterior
                        }
                      />
                    </div>
                  </WashTile>
                  <WashTile tone="violet" className="flex items-center gap-2.5 py-1.5">
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-[#875BF7] text-white shadow-[0_6px_14px_rgba(135,91,247,0.35)]">
                      <BadgeCheck className="size-3.5" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="text-sm text-muted-foreground">
                          Aprovações
                        </span>
                        <span className="font-semibold tabular-nums">
                          {summary.conversao.aprovacoes?.valor ?? 0}
                        </span>
                      </div>
                      <p className="text-[11px] text-muted-foreground">
                        Venda / aprovação:{" "}
                        {(
                          summary.conversao.taxaAprovacao?.valor ?? 0
                        ).toLocaleString("pt-BR", {
                          maximumFractionDigits: 1,
                        })}
                        %
                      </p>
                    </div>
                  </WashTile>
                  </>
                )}
                <WashTile tone="emerald" className="flex items-center gap-2.5 py-1.5">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-[#12B76A] text-white shadow-[0_6px_14px_rgba(18,183,106,0.35)]">
                    <CheckCircle2 className="size-3.5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-sm text-muted-foreground">
                        Viraram venda
                      </span>
                      <span className="font-semibold tabular-nums">
                        {summary.conversao.vendas.valor}
                      </span>
                    </div>
                    <EvolucaoBadge
                      value={summary.conversao.vendas.evolucaoPct}
                      previous={summary.conversao.vendas.valorMesAnterior}
                    />
                  </div>
                </WashTile>
                <WashTile tone="teal" className="flex items-center gap-2.5 py-1.5">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-[#12B5A0] text-white shadow-[0_6px_14px_rgba(18,181,160,0.35)]">
                    <Wallet className="size-3.5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-sm text-muted-foreground">
                        VGV do mês
                      </span>
                      <span className="text-sm font-semibold tabular-nums">
                        {money(summary.conversao.vgv.valor)}
                      </span>
                    </div>
                    <EvolucaoBadge
                      value={summary.conversao.vgv.evolucaoPct}
                      previous={summary.conversao.vgv.valorMesAnterior}
                    />
                  </div>
                </WashTile>
              </div>
            </div>
            {summary.entradas.semana > 0 ? (
              <WashTile
                tone="amber"
                className="px-2.5 py-1.5 text-xs leading-snug text-amber-800 dark:text-amber-200"
              >
                {summary.entradas.semana} novo
                {summary.entradas.semana === 1 ? "" : "s"} nesta semana
                {summary.entradas.semana > summary.entradas.mes.valor
                  ? " — parte pode ser de dias do mês passado (a semana começa na segunda)."
                  : "."}
              </WashTile>
            ) : null}
          </div>
        </PagePanel>
        ) : null}
      </section>
      ) : null}

      {showPerdidos || showAgenda ? (
      <section
        className={
          showPerdidos && showAgenda
            ? "grid gap-4 lg:grid-cols-2"
            : "grid gap-4"
        }
      >
        {showPerdidos ? (
        <PagePanel
          inset="muted"
          title="Leads perdidos — motivos"
          description={`Motivos registrados em ${mesLabel}.`}
          action={<PanelLink to="/leads-perdidos">Ver perdidos</PanelLink>}
        >
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
            <WashTile tone="rose" className="flex justify-center sm:w-44 sm:shrink-0">
              <MotivosDonut items={perdidosMotivos} />
            </WashTile>
            <div className="min-w-0 flex-1 space-y-2">
            {perdidosMotivos.length === 0 ? (
              <p className="py-4 text-sm text-muted-foreground">
                Nenhum lead perdido neste mês.
              </p>
            ) : (
              <>
                {perdidosPage.pageItems.map((m) => {
                  const total = perdidosMotivos.reduce((s, row) => s + row.valor, 0) || 1;
                  const share = Math.round((m.valor / total) * 100);
                  const colorIndex = perdidosMotivos.findIndex(
                    (row) => row.motivo === m.motivo,
                  );
                  const barColor =
                    MOTIVO_COLORS[
                      Math.max(0, colorIndex) % MOTIVO_COLORS.length
                    ];
                  return (
                  <WashTile key={m.motivo} tone="rose" className="space-y-1.5 py-2.5">
                    <div className="flex items-center justify-between gap-3 text-sm">
                      <span className="truncate font-medium">{m.motivo}</span>
                      <span className="shrink-0 tabular-nums text-muted-foreground">
                        {m.valor} · {share}%
                      </span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-white/70 dark:bg-black/20">
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${Math.max(8, share)}%`,
                          backgroundColor: barColor,
                        }}
                      />
                    </div>
                  </WashTile>
                  );
                })}
                <ListPager
                  page={perdidosPage.page}
                  totalPages={perdidosPage.totalPages}
                  total={perdidosPage.total}
                  onPageChange={perdidosPage.setPage}
                />
              </>
            )}
            </div>
          </div>
        </PagePanel>
        ) : null}

        {showAgenda ? (
        <PagePanel
          inset="muted"
          title="Agenda de hoje"
          description={`${summary.agenda.totalHoje} compromisso${summary.agenda.totalHoje === 1 ? "" : "s"} · ${summary.agenda.atrasados} atrasado${summary.agenda.atrasados === 1 ? "" : "s"}`}
          action={<PanelLink to="/agenda">Abrir agenda</PanelLink>}
        >
          <div className="mb-3 grid grid-cols-3 gap-2">
            <WashTile tone="sky" className="px-2.5 py-2 text-center">
              <p className="text-lg font-semibold tabular-nums leading-none">
                {summary.agenda.pendentesHoje}
              </p>
              <p className="mt-1 text-[10px] font-medium uppercase tracking-wide text-sky-700 dark:text-sky-300">
                Pendentes
              </p>
            </WashTile>
            <WashTile tone="emerald" className="px-2.5 py-2 text-center">
              <p className="text-lg font-semibold tabular-nums leading-none">
                {summary.agenda.concluidosHoje}
              </p>
              <p className="mt-1 text-[10px] font-medium uppercase tracking-wide text-emerald-700 dark:text-emerald-300">
                Concluídos
              </p>
            </WashTile>
            <WashTile tone="rose" className="px-2.5 py-2 text-center">
              <p className="text-lg font-semibold tabular-nums leading-none">
                {summary.agenda.atrasados}
              </p>
              <p className="mt-1 text-[10px] font-medium uppercase tracking-wide text-rose-700 dark:text-rose-300">
                Atrasados
              </p>
            </WashTile>
          </div>
          {agendaItens.length === 0 ? (
            <p className="py-4 text-sm text-muted-foreground">
              Nenhum compromisso hoje.
            </p>
          ) : (
            <>
              <div className="space-y-2">
                {agendaPage.pageItems.map((item) => {
                  const late =
                    item.status !== "concluido" &&
                    new Date(item.startsAt).getTime() < Date.now();
                  const tone =
                    item.status === "concluido"
                      ? "emerald"
                      : late
                        ? "rose"
                        : "amber";
                  return (
                  <WashTile
                    key={item.id}
                    tone={tone}
                    className="flex items-center gap-3 py-2.5"
                  >
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-white/80 text-foreground">
                      <CalendarDays className="size-4" />
                    </span>
                    <time className="w-12 shrink-0 text-xs font-semibold tabular-nums">
                      {new Date(item.startsAt).toLocaleTimeString("pt-BR", {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </time>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">
                        {item.titulo}
                      </p>
                      <p className="truncate text-xs text-muted-foreground">
                        {item.contato ?? item.tipo}
                      </p>
                    </div>
                    <AgendaStatusBadge
                      status={item.status}
                      startsAt={item.startsAt}
                    />
                  </WashTile>
                  );
                })}
              </div>
              <ListPager
                page={agendaPage.page}
                totalPages={agendaPage.totalPages}
                total={agendaPage.total}
                onPageChange={agendaPage.setPage}
              />
            </>
          )}
        </PagePanel>
        ) : null}
      </section>
      ) : null}

      {showMetas ? (
      <PagePanel
        inset="muted"
        title="Metas vs realizado"
        description={
          isPlatformAdmin
            ? "Metas mensais ativas da empresa."
            : isSolo
            ? "Metas ativas do período · tipo, valor e progresso."
            : "Metas mensais ativas · imobiliária, equipes e corretores."
        }
        action={<PanelLink to="/metas">Ver metas</PanelLink>}
      >
        <div className="space-y-5">
          {isSolo ? (
            metasCorretores.length > 0 ? (
              <div className="space-y-2">
                {metasCorretoresPage.pageItems.map((m) => (
                  <WashTile key={m.id} tone="violet">
                    <div className="mb-1.5 flex justify-between gap-3 text-sm">
                      <span className="font-medium">
                        {META_TIPO_LABEL[m.tipo] ?? m.tipo}
                      </span>
                      <span className="tabular-nums text-muted-foreground">
                        {m.tipo === "vgv"
                          ? `${money(m.atual)} / ${money(m.valor)}`
                          : `${m.atual.toLocaleString("pt-BR")} / ${m.valor.toLocaleString("pt-BR")}`}{" "}
                        ({m.percentual}%)
                      </span>
                    </div>
                    <Progress value={m.percentual} />
                  </WashTile>
                ))}
                <ListPager
                  page={metasCorretoresPage.page}
                  totalPages={metasCorretoresPage.totalPages}
                  total={metasCorretoresPage.total}
                  onPageChange={metasCorretoresPage.setPage}
                />
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">
                Nenhuma meta mensal ativa. Cadastre em Metas.
              </p>
            )
          ) : (
            <div className="grid gap-3 lg:grid-cols-3">
              <WashTile tone="teal" className="space-y-3">
                <h3 className="text-xs font-semibold uppercase tracking-wide text-teal-800 dark:text-teal-200">
                  {isPlatformAdmin ? "Empresa" : "Imobiliária"}
                </h3>
                <div>
                  <div className="mb-1 flex items-start justify-between gap-3 text-sm">
                    <div className="min-w-0">
                      <span className="font-medium">Meta do mês</span>
                      <p className="text-xs text-muted-foreground">
                        {metaTipoLabel(
                          tipoAgregado(
                            summary.metas.imobiliaria.tipo,
                            metasCorretores.map((m) => m.tipo),
                          ),
                        )}
                      </p>
                    </div>
                    <span className="shrink-0 text-right tabular-nums text-muted-foreground">
                      <span className="block">
                        {formatMetaValor(
                          tipoAgregado(
                            summary.metas.imobiliaria.tipo,
                            metasCorretores.map((m) => m.tipo),
                          ),
                          summary.metas.imobiliaria.atual,
                        )}{" "}
                        /{" "}
                        {formatMetaValor(
                          tipoAgregado(
                            summary.metas.imobiliaria.tipo,
                            metasCorretores.map((m) => m.tipo),
                          ),
                          summary.metas.imobiliaria.meta,
                        )}
                      </span>
                      <span className="block text-xs">
                        {summary.metas.imobiliaria.percentual}%
                      </span>
                    </span>
                  </div>
                  <Progress value={summary.metas.imobiliaria.percentual} />
                </div>
              </WashTile>

              {isPlatformAdmin || !showEquipes ? null : (
                <WashTile tone="violet" className="space-y-3">
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-violet-800 dark:text-violet-200">
                    Por equipe
                  </h3>
                  {metasEquipes.length === 0 ? (
                    <p className="text-sm text-muted-foreground">
                      Nenhuma meta de equipe.
                    </p>
                  ) : (
                    <>
                      {metasEquipesPage.pageItems.map((eq) => (
                        <div key={eq.equipeId}>
                          <div className="mb-1 flex items-start justify-between gap-2 text-sm">
                            <div className="min-w-0">
                              <div className="truncate">{eq.nome}</div>
                              <div className="truncate text-xs text-muted-foreground">
                                {metaTipoLabel(
                                  tipoAgregado(
                                    eq.tipo,
                                    metasCorretores
                                      .filter(
                                        (m) =>
                                          (m.equipeId ?? "sem-equipe") ===
                                          eq.equipeId,
                                      )
                                      .map((m) => m.tipo),
                                  ),
                                )}
                              </div>
                            </div>
                            <span className="shrink-0 text-right tabular-nums text-muted-foreground">
                              <span className="block">
                                {formatMetaValor(
                                  tipoAgregado(
                                    eq.tipo,
                                    metasCorretores
                                      .filter(
                                        (m) =>
                                          (m.equipeId ?? "sem-equipe") ===
                                          eq.equipeId,
                                      )
                                      .map((m) => m.tipo),
                                  ),
                                  eq.atual,
                                )}{" "}
                                /{" "}
                                {formatMetaValor(
                                  tipoAgregado(
                                    eq.tipo,
                                    metasCorretores
                                      .filter(
                                        (m) =>
                                          (m.equipeId ?? "sem-equipe") ===
                                          eq.equipeId,
                                      )
                                      .map((m) => m.tipo),
                                  ),
                                  eq.meta,
                                )}
                              </span>
                              <span className="block text-xs">
                                {eq.percentual}%
                              </span>
                            </span>
                          </div>
                          <Progress value={eq.percentual} />
                        </div>
                      ))}
                      <ListPager
                        page={metasEquipesPage.page}
                        totalPages={metasEquipesPage.totalPages}
                        total={metasEquipesPage.total}
                        onPageChange={metasEquipesPage.setPage}
                      />
                    </>
                  )}
                </WashTile>
              )}

              {isPlatformAdmin ? null : (
                <WashTile tone="sky" className="space-y-3">
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-sky-800 dark:text-sky-200">
                    Por corretor
                  </h3>
                  {metasCorretores.length === 0 ? (
                    <p className="text-sm text-muted-foreground">
                      Nenhuma meta mensal ativa. Cadastre em Metas.
                    </p>
                  ) : (
                    <>
                      {metasCorretoresPage.pageItems.map((m) => (
                        <div key={m.id}>
                          <div className="mb-1 flex justify-between gap-2 text-sm">
                            <div className="min-w-0">
                              <div className="truncate font-medium">
                                {m.corretorNome}
                              </div>
                              <div className="truncate text-xs text-muted-foreground">
                                {META_TIPO_LABEL[m.tipo] ?? m.tipo}
                                {m.equipeNome ? ` · ${m.equipeNome}` : ""}
                              </div>
                            </div>
                            <span className="shrink-0 text-right tabular-nums text-muted-foreground">
                              <span className="block">
                                {formatMetaValor(m.tipo, m.atual)} /{" "}
                                {formatMetaValor(m.tipo, m.valor)}
                              </span>
                              <span className="block text-xs">
                                {m.percentual}%
                              </span>
                            </span>
                          </div>
                          <Progress value={m.percentual} className="h-1.5" />
                        </div>
                      ))}
                      <ListPager
                        page={metasCorretoresPage.page}
                        totalPages={metasCorretoresPage.totalPages}
                        total={metasCorretoresPage.total}
                        onPageChange={metasCorretoresPage.setPage}
                      />
                    </>
                  )}
                </WashTile>
              )}
            </div>
          )}
        </div>
      </PagePanel>
      ) : null}
    </div>
  );
}

function DashboardCorretorView() {
  const user = getSession();
  const modules = user?.tenant?.modules ?? null;
  const plano = user?.tenant?.plano ?? null;
  const dashCan = (path: string) =>
    Boolean(
      user &&
        canAccessRoute(
          user.role,
          path,
          modules,
          plano,
          user.permissions ?? null,
        ),
    );
  const canOpenDocumentacao = dashCan("/documentacao");
  const showVendas = dashCan("/vendas");
  const showComissao = canSeeComissao(user) && dashCan("/financeiro/comissao");
  const showFunil = dashCan("/funil");
  const showAgenda = dashCan("/agenda");
  const { funnelStages, stageByPapel } = useCatalog();
  const [summary, setSummary] = useState<DashboardCorretor | null>(null);
  const [loading, setLoading] = useState(true);
  const awaitingFirst = loading && !summary;

  const load = useCallback(async (quiet = false) => {
    if (!quiet) setLoading(true);
    try {
      setSummary(await fetchDashboardCorretor());
    } catch (err) {
      toast.error(
        err instanceof ApiError
          ? err.message
          : "Não foi possível carregar os indicadores.",
      );
    } finally {
      if (!quiet) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    const refresh = () => {
      void load(true);
    };
    window.addEventListener("crm-leads-changed", refresh);
    return () => window.removeEventListener("crm-leads-changed", refresh);
  }, [load]);

  useVisiblePoll(() => {
    void load(true);
  });

  const funnelData = useMemo(() => {
    if (!summary) return [];
    return buildFunnelChartData(summary.funil, funnelStages);
  }, [summary, funnelStages]);

  const analiseData = useMemo(
    () =>
      summary?.analises.map((item) => ({
        label: ANALISE_LABELS[item.status],
        total: item.total,
      })) ?? [],
    [summary],
  );
  const agendaPessoal = useMemo(
    () =>
      summary?.agenda.itens.filter((item) => item.categoria === "pessoal") ??
      [],
    [summary],
  );
  const agendaCompartilhada = useMemo(
    () =>
      summary?.agenda.itens.filter(
        (item) => item.categoria === "compartilhada",
      ) ?? [],
    [summary],
  );

  if (awaitingFirst) {
    return (
      <div>
        <PageHeader
          title="Dashboard"
          description="Visão geral da sua operação."
        />
      </div>
    );
  }

  if (!summary) {
    return (
      <div>
        <PageHeader
          title="Dashboard"
          description="Visão geral da sua operação."
        />
        <SemConexao
          title="Indicadores indisponíveis"
          description="Não foi possível carregar os dados do dashboard."
        />
      </div>
    );
  }

  const analiseSlug = stageByPapel("analise") ?? "em-analise";
  const emAnalise =
    summary.funil.find((item) => item.etapa === analiseSlug)?.total ?? 0;
  const mesLabel = new Date(summary.periodo.inicio).toLocaleDateString(
    "pt-BR",
    { month: "long", year: "numeric" },
  );

  return (
    <div className="space-y-5">
      <PageHeader
        title="Dashboard"
        description={`Visão da sua carteira em ${mesLabel}.`}
      />

      <section className="rounded-2xl border border-[#E2E8EC] bg-gradient-to-br from-[#F7FBFD] via-white to-[#F4F7FF] p-4 shadow-[0_8px_24px_rgba(11,49,72,0.05)] sm:p-5">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#079ED4]">
              Suas metas
            </p>
            <h2 className="mt-1 text-lg font-semibold text-[#0B3148]">
              O que falta para bater o período
            </h2>
          </div>
          <Link
            to="/metas"
            className="text-sm font-medium text-[#079ED4] hover:text-[#057aa8]"
          >
            Ver metas
          </Link>
        </div>
        {(summary.metas ?? []).filter((meta) => meta.escopo !== "imobiliaria").length === 0 ? (
          <p className="rounded-xl border border-dashed border-[#D5E2EA] bg-white/70 px-4 py-6 text-sm text-[#5C6B76]">
            Nenhuma meta ativa agora. Quando houver uma meta para você, o progresso aparece aqui.
          </p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {(summary.metas ?? [])
              .filter((meta) => meta.escopo !== "imobiliaria")
              .map((meta) => (
              <MetaProgressoCard key={meta.id} meta={meta} />
            ))}
          </div>
        )}
      </section>

      <PagePanel
        inset="muted"
        guia="dashboard-kpis"
        title="Sua carteira"
        description={`Resumo operacional em ${mesLabel}.`}
        action={<PanelLink to="/leads">Ver leads</PanelLink>}
      >
        <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
          <FinanceKpiCard
            label="Leads ativos"
            value={summary.carteira.leads}
            icon={UsersRound}
            tone="teal"
            format="number"
            variant="dash"
          />
          <FinanceKpiCard
            label="Clientes na carteira"
            value={summary.carteira.clientes}
            icon={UserRound}
            tone="blue"
            format="number"
            variant="dash"
          />
          <FinanceKpiCard
            label="Novos contatos no mês"
            value={summary.carteira.novosContatos}
            icon={TrendingUp}
            tone="orange"
            format="number"
            variant="dash"
          />
          <FinanceKpiCard
            label="Em análise"
            value={emAnalise}
            icon={ClipboardList}
            tone="violet"
            format="number"
            variant="dash"
          />
        </div>
      </PagePanel>

      {canOpenDocumentacao || showVendas || showComissao ? (
      <div
        className={
          (canOpenDocumentacao || showVendas) && showComissao
            ? "grid gap-4 xl:grid-cols-2"
            : "grid gap-4"
        }
      >
        {canOpenDocumentacao || showVendas ? (
        <PagePanel
          inset="muted"
          title={canOpenDocumentacao ? "Documentação e vendas" : "Vendas"}
          description={`Resultado da sua carteira em ${mesLabel}.`}
          action={
            canOpenDocumentacao ? (
              <PanelLink to="/documentacao">Ver documentação</PanelLink>
            ) : showVendas ? (
              <PanelLink to="/vendas">Ver vendas</PanelLink>
            ) : undefined
          }
        >
          <div className="grid grid-cols-2 gap-3">
            {canOpenDocumentacao ? (
              <>
            <FinanceKpiCard
              label="Documentações registradas"
              value={summary.documentacao.registrados}
              icon={BriefcaseBusiness}
              tone="blue"
              format="number"
              variant="dash"
            />
            <FinanceKpiCard
              label="Em andamento"
              value={summary.documentacao.emAndamento}
              icon={FileCheck2}
              tone="orange"
              format="number"
              variant="dash"
            />
              </>
            ) : null}
            <FinanceKpiCard
              label="Vendas registradas"
              value={summary.documentacao.vendidos}
              icon={FileCheck2}
              tone="emerald"
              format="number"
              variant="dash"
            />
            <FinanceKpiCard
              label="VGV do mês"
              value={summary.documentacao.vgvVendidoMes}
              icon={Banknote}
              tone="teal"
              format="money"
              variant="dash"
            />
          </div>
        </PagePanel>
        ) : null}

        {showComissao ? (
        <PagePanel
          inset="muted"
          guia="dashboard-comissao"
          title="Sua comissão do mês"
          description={`Quanto você recebe nas vendas de ${mesLabel}.`}
          action={<PanelLink to="/financeiro/comissao">Ver comissões</PanelLink>}
        >
          <div className="grid grid-cols-2 gap-3">
            <FinanceKpiCard
              label="A receber"
              value={summary.comissao.aReceber}
              icon={Percent}
              tone="violet"
              variant="dash"
            />
            <FinanceKpiCard
              label="Pendentes"
              value={summary.comissao.pendente}
              icon={Clock3}
              tone="orange"
              variant="dash"
            />
            <FinanceKpiCard
              label="Liberadas"
              value={summary.comissao.liberada}
              icon={Banknote}
              tone="blue"
              variant="dash"
            />
            <FinanceKpiCard
              label="Pagas"
              value={summary.comissao.paga}
              icon={CheckCircle2}
              tone="emerald"
              variant="dash"
            />
            <FinanceKpiCard
              label="Comissão sem previsão"
              value={summary.comissao.semPrevisao ?? 0}
              icon={CalendarX}
              tone="red"
              variant="dash"
              className="col-span-2"
            />
          </div>
        </PagePanel>
        ) : null}
      </div>
      ) : null}

      {showFunil || canOpenDocumentacao ? (
      <section
        data-guia="dashboard-funil"
        className={
          showFunil && canOpenDocumentacao
            ? "grid gap-4 xl:grid-cols-[minmax(0,1.55fr)_minmax(18rem,1fr)]"
            : "grid gap-4"
        }
      >
        {showFunil ? (
        <PagePanel
          title="Funil atual"
          description="Seus leads ativos nas etapas do funil de vendas."
          action={
            dashCan("/funil") ? (
              <PanelLink to="/funil">Ver funil</PanelLink>
            ) : (
              <PanelLink to="/leads">Ver leads</PanelLink>
            )
          }
        >
          <FunnelBarChart
            data={funnelData}
            emptyLabel="Nenhum lead ativo no funil."
          />
        </PagePanel>
        ) : null}
        {canOpenDocumentacao ? (
        <PagePanel title="Status das análises">
          <div className="space-y-3">
            {analiseData.map((item) => (
              <div
                key={item.label}
                className="flex items-center justify-between rounded-xl bg-muted/40 px-3 py-2.5"
              >
                <span className="text-sm text-muted-foreground">
                  {item.label}
                </span>
                <span className="font-semibold tabular-nums">{item.total}</span>
              </div>
            ))}
          </div>
        </PagePanel>
        ) : null}
      </section>
      ) : null}

      {showAgenda ? (
      <PagePanel
        title="Minha agenda de hoje"
        description={`${summary.agenda.totalHoje} compromisso${summary.agenda.totalHoje === 1 ? "" : "s"} marcado${summary.agenda.totalHoje === 1 ? "" : "s"} para hoje.`}
        action={<PanelLink to="/agenda">Abrir agenda</PanelLink>}
      >
        <div className="mb-3 flex flex-wrap gap-2 text-xs">
          <span className="rounded-full bg-secondary px-2.5 py-1 text-secondary-foreground">
            {summary.agenda.pendentesHoje} pendente
            {summary.agenda.pendentesHoje === 1 ? "" : "s"}
          </span>
          <span className="rounded-full bg-emerald-500/10 px-2.5 py-1 text-emerald-700 dark:text-emerald-300">
            {summary.agenda.concluidosHoje} concluído
            {summary.agenda.concluidosHoje === 1 ? "" : "s"}
          </span>
        </div>
        <div className="grid gap-4 lg:grid-cols-2">
          <AgendaCategoria
            title="Atividades pessoais"
            items={agendaPessoal}
            emptyMessage="Nenhuma atividade pessoal marcada para hoje."
          />
          <AgendaCategoria
            title="Com gerente ou superior"
            items={agendaCompartilhada}
            emptyMessage="Nenhuma atividade compartilhada marcada para hoje."
          />
        </div>
      </PagePanel>
      ) : null}
    </div>
  );
}

function AgendaCategoria({
  title,
  items,
  emptyMessage,
}: {
  title: string;
  items: DashboardCorretor["agenda"]["itens"];
  emptyMessage: string;
}) {
  const pageState = usePagedList(items);

  return (
    <div className="rounded-xl bg-muted/30 p-3">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h3 className="text-sm font-semibold">{title}</h3>
        <span className="text-xs text-muted-foreground">{items.length}</span>
      </div>
      {items.length === 0 ? (
        <p className="py-4 text-sm text-muted-foreground">{emptyMessage}</p>
      ) : (
        <>
          <div className="space-y-2">
            {pageState.pageItems.map((item) => (
              <div
                key={item.id}
                className="flex items-center gap-3 rounded-xl bg-background px-3 py-2.5"
              >
                <time className="w-12 shrink-0 text-xs font-semibold tabular-nums text-muted-foreground">
                  {new Date(item.startsAt).toLocaleTimeString("pt-BR", {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </time>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{item.titulo}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {item.contato ?? item.tipo}
                  </p>
                </div>
                <AgendaStatusBadge
                  status={item.status}
                  startsAt={item.startsAt}
                />
              </div>
            ))}
          </div>
          <ListPager
            page={pageState.page}
            totalPages={pageState.totalPages}
            total={pageState.total}
            onPageChange={pageState.setPage}
          />
        </>
      )}
    </div>
  );
}
