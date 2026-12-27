import { createFileRoute, useNavigate } from "@tanstack/react-router";
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import { Banknote, Building2, CalendarDays, CalendarX, CheckCircle2, Clock3, Eye, FileText, LayoutList, Loader2, MoreHorizontal, Pencil, Percent, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/app-shell";
import { HideFinanceValuesButton } from "@/components/hide-finance-values-button";
import { useHideFinanceiroValues } from "@/lib/financeiro-prefs";
import { useMostrarDatasPrevisao } from "@/lib/previsao-visibilidade";
import { TablePager } from "@/components/table-pager";
import { useTablePager } from "@/lib/use-table-pager";
import { PagePanel } from "@/components/page-panel";
import { FinanceKpiCard } from "@/components/finance-kpi-card";
import { FinanceiroFiltrosBar } from "@/components/financeiro-filtros";
import { FILTRO_CAMPO } from "@/components/filtros-painel";
import { Label } from "@/components/ui/label";
import {
  DetailField,
  FormDialogActions,
  FormDialogBody,
  FormDialogShell,
  FormSection,
} from "@/components/form-dialog";
import { ComissaoLancamentoDialog, numberValue, relationName } from "@/components/comissao-lancamento-dialog";
import {
  ComprovantesLista,
  GuardarComprovanteDialog,
} from "@/components/guardar-comprovante-dialog";
import {
  ComissaoCalendario,
  filterComissoesCalendario,
  type ComissaoVista,
} from "@/components/comissao-calendario";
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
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
  FILTER_VISTA_BTN,
  FILTER_VISTA_BTN_ACTIVE,
  FILTER_VISTA_WRAP,
  TABLE_LUX,
  TABLE_SHELL,
} from "@/lib/filter-bar";
import { cn } from "@/lib/utils";
import { canFinanceiroAction, isCorretorLike } from "@/lib/permissions";
import {
  deleteComissao,
  fetchComissoes,
  updateComissao,
  type Comissao,
  type ComissaoStatus,
} from "@/lib/financeiro-api";
import {
  brl,
  formatDate,
  matchesPeriodoFiltro,
  statusBadgeClass,
  statusLabel,
  type PeriodoFiltro,
} from "@/lib/financeiro-mock";

export const Route = createFileRoute("/_app/financeiro/comissao")({
  head: () => ({ meta: [{ title: "Comissão — Zone Connection" }] }),
  validateSearch: (search: Record<string, unknown>): { id?: string } => ({
    id: typeof search.id === "string" ? search.id : undefined,
  }),
  component: Page,
});

const STATUS_OPTIONS: { value: ComissaoStatus; label: string }[] = [
  { value: "pendente", label: "Pendente" },
  { value: "liberada", label: "Liberada" },
  { value: "paga", label: "Paga" },
];

type ListaComissao = "lancadas" | "rascunhos";
type RecebimentoFiltro = "todos" | "nao_recebidas" | "recebidas";

const RECEBIMENTO_OPTIONS: { value: RecebimentoFiltro; label: string }[] = [
  { value: "todos", label: "Todas" },
  { value: "nao_recebidas", label: "Não recebidas" },
  { value: "recebidas", label: "Recebidas" },
];

function matchesRecebimento(
  status: ComissaoStatus,
  filtro: RecebimentoFiltro,
) {
  if (filtro === "recebidas") return status === "paga";
  if (filtro === "nao_recebidas") return status !== "paga";
  return true;
}

function Page() {
  const { id: comissaoIdFromUrl } = Route.useSearch();
  const navigate = useNavigate();
  const session = getSession();
  const isSolo = session?.tenant?.plano === "solo";
  const role = session?.role;
  const veVendasGerais =
    isCorretorLike(role) && session?.permissions?.modules?.financeiro === true;
  const isFinanceTeam =
    role === "admin" ||
    role === "super_admin" ||
    role === "financeiro" ||
    veVendasGerais;
  const isCorretorViewer = isCorretorLike(role) && !veVendasGerais;
  const preferCalendar = isCorretorViewer || role === "gerente";
  const [vista, setVista] = useState<ComissaoVista>(
    preferCalendar ? "calendario" : "tabela",
  );
  const [hideValues] = useHideFinanceiroValues();
  const mostrarPrevisao = useMostrarDatasPrevisao();
  const canCreateFin = isFinanceTeam && canFinanceiroAction(session, "create");
  const canEditFin = isFinanceTeam && canFinanceiroAction(session, "edit");
  const canDeleteFin = isFinanceTeam && canFinanceiroAction(session, "delete");
  const commissionValue = useCallback(
    (item: Comissao) =>
      isCorretorLike(role)
        ? item.valorCorretor
        : role === "gerente"
          ? item.valorGerente
          : item.comissaoBruta,
    [role],
  );
  const commissionValueLabel = isFinanceTeam ? "Total bruto" : "Total a receber";
  const commissionColumnLabel = isFinanceTeam ? "Bruta" : "Sua comissão";
  const [items, setItems] = useState<Comissao[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  // Padrão "tudo": vendas de meses anteriores (jun/jul) não somem no filtro.
  const [periodo, setPeriodo] = useState<PeriodoFiltro>("tudo");
  const [lista, setLista] = useState<ListaComissao>("lancadas");
  const [recebimento, setRecebimento] = useState<RecebimentoFiltro>("todos");
  const [equipe, setEquipe] = useState("todos");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [mode, setMode] = useState<"create" | "edit">("create");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Comissao | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [detail, setDetail] = useState<Comissao | null>(null);
  const [comprovanteAlvo, setComprovanteAlvo] = useState<{
    entityType: "financeiro_comissao";
    entityId: string;
    descricao: string;
  } | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setItems(await fetchComissoes());
    } catch (err) {
      toast.error(
        err instanceof ApiError
          ? err.message
          : "Não foi possível carregar as comissões.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (!comissaoIdFromUrl || items.length === 0) return;
    const found = items.find((item) => item.id === comissaoIdFromUrl);
    if (found) setDetail(found);
  }, [comissaoIdFromUrl, items]);

  function closeDetail() {
    setDetail(null);
    if (comissaoIdFromUrl) {
      void navigate({ to: "/financeiro/comissao", search: {}, replace: true });
    }
  }

  const editingItem = useMemo(
    () => items.find((item) => item.id === editingId) ?? null,
    [items, editingId],
  );

  const equipeOptions = useMemo(() => {
    const names = new Set(
      items
        .map((item) => relationName(item.equipe, ""))
        .filter((name) => name.length > 0),
    );
    return [
      { value: "todos", label: "Todas as equipes" },
      ...[...names].sort().map((name) => ({ value: name, label: name })),
    ];
  }, [items]);

  const rascunhosCount = useMemo(
    () => items.filter((item) => item.status === "rascunho").length,
    [items],
  );
  const rows = useMemo(() => {
    const query = search.trim().toLowerCase();
    return items.filter((item) => {
      if (lista === "rascunhos") {
        if (item.status !== "rascunho") return false;
      } else if (item.status === "rascunho") {
        return false;
      }
      if (!matchesRecebimento(item.status, recebimento)) return false;
      if (equipe !== "todos" && relationName(item.equipe) !== equipe)
        return false;
      // Mês atual considera data da venda OU data do lançamento da comissão.
      const inPeriodo =
        matchesPeriodoFiltro(item.dataVenda, periodo) ||
        matchesPeriodoFiltro(item.createdAt, periodo) ||
        Boolean(
          item.dataPrevistaRecebimento &&
            matchesPeriodoFiltro(item.dataPrevistaRecebimento, periodo),
        );
      if (!inPeriodo) return false;
      if (!query) return true;
      return [
        item.corretor,
        item.cliente,
        item.empreendimento,
        item.equipe,
        item.observacao ?? "",
      ]
        .map((value) => relationName(value, "").toLowerCase())
        .some((value) => value.includes(query));
    });
  }, [items, search, periodo, recebimento, equipe, lista]);
  const calendarRows = useMemo(
    () =>
      filterComissoesCalendario(items, {
        search,
        recebimento,
        equipe,
      }),
    [items, search, recebimento, equipe],
  );
  const pager = useTablePager(
    rows,
    `${search}|${periodo}|${recebimento}|${equipe}|${lista}`,
  );

  const kpis = useMemo(() => {
    const source = vista === "calendario" ? calendarRows : rows;
    const sum = (state?: ComissaoStatus) =>
      source
        .filter((item) => !state || item.status === state)
        .reduce((total, item) => total + numberValue(commissionValue(item)), 0);
    const caixaDe = (item: Comissao) => numberValue(item.valorCaixa);
    return {
      total: sum(),
      pending: sum("pendente"),
      released: sum("liberada"),
      paid: sum("paga"),
      caixa: source.reduce((total, item) => total + caixaDe(item), 0),
      caixaPago: source
        .filter((item) => item.status === "paga")
        .reduce((total, item) => total + caixaDe(item), 0),
      semPrevisao: source
        .filter((item) => !item.dataPrevistaRecebimento && item.status !== "paga")
        .reduce((total, item) => total + numberValue(commissionValue(item)), 0),
      vgv: source.reduce((total, item) => total + numberValue(item.vgv), 0),
    };
  }, [rows, calendarRows, vista, commissionValue]);

  function openCreate() {
    setMode("create");
    setEditingId(null);
    setDialogOpen(true);
  }

  function openEdit(item: Comissao) {
    setMode("edit");
    setEditingId(item.id);
    setDialogOpen(true);
  }

  function upsert(item: Comissao) {
    setItems((current) => [
      item,
      ...current.filter((existing) => existing.id !== item.id),
    ]);
  }

  async function handleStatus(item: Comissao, nextStatus: ComissaoStatus) {
    try {
      upsert(await updateComissao(item.id, { status: nextStatus }));
      toast.success(
        nextStatus === "paga"
          ? "Comissão paga — títulos baixados e registrados no fluxo de caixa."
          : `Status alterado para ${statusLabel(nextStatus)}.`,
      );
      if (nextStatus === "paga" && item.status !== "paga") {
        setComprovanteAlvo({
          entityType: "financeiro_comissao",
          entityId: item.id,
          descricao: relationName(item.cliente),
        });
      }
    } catch (err) {
      toast.error(
        err instanceof ApiError
          ? err.message
          : "Não foi possível alterar o status.",
      );
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteComissao(deleteTarget.id);
      setItems((current) =>
        current.filter((item) => item.id !== deleteTarget.id),
      );
      setDeleteTarget(null);
      toast.success("Comissão excluída.");
    } catch (err) {
      toast.error(
        err instanceof ApiError
          ? err.message
          : "Não foi possível excluir a comissão.",
      );
    } finally {
      setDeleting(false);
    }
  }

  const hasActive = Boolean(
    search ||
      periodo !== "tudo" ||
      recebimento !== "todos" ||
      equipe !== "todos",
  );

  return (
    <div>
      <PageHeader
        title="Comissão"
        description={
          isFinanceTeam
            ? "Gestão das comissões por venda. Ao lançar, as fatias já entram em Contas a receber e a pagar; se estiver pendente, o fluxo projeta o recebimento. Ao marcar como paga (aqui ou na baixa), o fluxo registra como realizado."
            : "Calendário das comissões no dia previsto de recebimento. Troque para a tabela se quiser a lista."
        }
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <HideFinanceValuesButton />
            {canCreateFin ? (
              <Button type="button" onClick={openCreate}>
                <Plus className="mr-1 size-4" />
                Lançar comissão
              </Button>
            ) : null}
          </div>
        }
      />

      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div
          className="inline-flex rounded-full border bg-muted/40 p-1"
          role="group"
          aria-label="Comissões lançadas ou rascunhos"
        >
          <button
            type="button"
            onClick={() => setLista("lancadas")}
            aria-pressed={lista === "lancadas"}
            className={cn(
              "rounded-full px-4 py-1.5 text-sm font-medium transition-colors",
              lista === "lancadas"
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            Lançadas
          </button>
          <button
            type="button"
            onClick={() => {
              setLista("rascunhos");
              setVista("tabela");
            }}
            aria-pressed={lista === "rascunhos"}
            className={cn(
              "inline-flex items-center rounded-full px-4 py-1.5 text-sm font-medium transition-colors",
              lista === "rascunhos"
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            <FileText className="mr-1.5 size-3.5" />
            Rascunhos
            {rascunhosCount > 0 ? (
              <span className="ml-1.5 grid h-5 min-w-5 place-items-center rounded-full bg-[#079ED4] px-1.5 text-[11px] font-semibold text-white">
                {rascunhosCount}
              </span>
            ) : null}
          </button>
        </div>
        {lista === "lancadas" ? (
        <div
          className="inline-flex rounded-full border bg-muted/40 p-1"
          role="group"
          aria-label="Separar comissões recebidas e não recebidas"
        >
        {RECEBIMENTO_OPTIONS.map((option) => (
          <button
            key={option.value}
            type="button"
            onClick={() => setRecebimento(option.value)}
            aria-pressed={recebimento === option.value}
            className={cn(
              "rounded-full px-4 py-1.5 text-sm font-medium transition-colors",
              recebimento === option.value
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            {option.label}
          </button>
        ))}
        </div>
        ) : null}
        <div className={FILTER_VISTA_WRAP} role="group" aria-label="Tipo de visualização">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className={cn(
              FILTER_VISTA_BTN,
              vista === "calendario" && FILTER_VISTA_BTN_ACTIVE,
            )}
            onClick={() => setVista("calendario")}
          >
            <CalendarDays className="mr-1.5 h-4 w-4" />
            Calendário
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className={cn(
              FILTER_VISTA_BTN,
              vista === "tabela" && FILTER_VISTA_BTN_ACTIVE,
            )}
            onClick={() => setVista("tabela")}
          >
            <LayoutList className="mr-1.5 h-4 w-4" />
            Lista
          </Button>
        </div>
      </div>

      {lista === "lancadas" ? (
      <PagePanel
        inset="muted"
        className="mb-4"
        title="Pipeline de comissões"
        description="Valores no recorte filtrado."
      >
      <section className={cn("grid grid-cols-2 gap-3", isFinanceTeam ? "xl:grid-cols-6" : "xl:grid-cols-5")}>
        <FinanceKpiCard
          label={
            recebimento === "nao_recebidas"
              ? "Não recebidas"
              : recebimento === "recebidas"
                ? "Recebidas"
                : commissionValueLabel
          }
          value={
            recebimento === "recebidas"
              ? kpis.paid
              : recebimento === "nao_recebidas" || !isFinanceTeam
                ? kpis.pending + kpis.released
                : kpis.total
          }
          icon={Percent}
          variant="dash"
          tone="emerald"
          blurValue={hideValues}
        />
        <FinanceKpiCard
          label="Pendentes"
          value={kpis.pending}
          icon={Clock3}
          variant="dash"
          tone="blue"
          blurValue={hideValues}
        />
        <FinanceKpiCard
          label="Liberadas"
          value={kpis.released}
          icon={Banknote}
          variant="dash"
          tone="violet"
          blurValue={hideValues}
        />
        <FinanceKpiCard
          label="Pagas"
          value={kpis.paid}
          icon={CheckCircle2}
          variant="dash"
          tone="teal"
          blurValue={hideValues}
        />
        <FinanceKpiCard
          label="Comissão sem previsão"
          value={kpis.semPrevisao}
          icon={CalendarX}
          variant="dash"
          tone="red"
          blurValue={hideValues}
        />
        {isFinanceTeam ? (
          <FinanceKpiCard
            label="Caixa da imobiliária"
            value={kpis.caixa}
            icon={Building2}
            variant="dash"
            tone="orange"
            blurValue={hideValues}
            suffix={hideValues ? undefined : `${brl(kpis.caixaPago)} já recebido`}
          />
        ) : null}
      </section>
      </PagePanel>
      ) : null}

      <FinanceiroFiltrosBar
        kicker="Comissão"
        resultCount={rows.length}
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="Buscar corretor, cliente, empreendimento…"
        periodo={periodo}
        onPeriodoChange={setPeriodo}
        extra={
          <div className="space-y-1.5">
          <Label>Equipe</Label>
          <Select value={equipe} onValueChange={setEquipe}>
            <SelectTrigger className={FILTRO_CAMPO}>
              <SelectValue placeholder="Equipe" />
            </SelectTrigger>
            <SelectContent>
              {equipeOptions.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          </div>
        }
        hasActive={hasActive}
        onClear={() => {
          setSearch("");
          setPeriodo("tudo");
          setRecebimento("todos");
          setEquipe("todos");
        }}
      />

      {vista === "calendario" && lista === "lancadas" && mostrarPrevisao ? (
        loading ? (
          <div className="flex justify-center py-16">
            <Loader2 className="size-5 animate-spin text-muted-foreground" />
          </div>
        ) : (
          <ComissaoCalendario
            items={calendarRows}
            amountOf={(item) => numberValue(commissionValue(item))}
            hideValues={hideValues}
            onOpen={setDetail}
          />
        )
      ) : (
      <div className={TABLE_SHELL}>
        <div className="overflow-x-auto overflow-y-hidden">
          <Table className={TABLE_LUX}>
            <TableHeader>
              <TableRow>
                <TableHead className="h-9">Corretor</TableHead>
                <TableHead className="h-9">Equipe</TableHead>
                <TableHead className="h-9">Empreendimento</TableHead>
                <TableHead className="h-9">Cliente</TableHead>
                <TableHead className="h-9">Venda</TableHead>
                {mostrarPrevisao ? (
                  <TableHead className="h-9">Prev. receb.</TableHead>
                ) : null}
                <TableHead className="h-9 text-right">VGV</TableHead>
                <TableHead className="h-9 text-right">
                  {commissionColumnLabel}
                </TableHead>
                <TableHead className="h-9">Status</TableHead>
                <TableHead className="h-9 text-right">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={10} className="py-10 text-center">
                    <Loader2 className="mx-auto size-5 animate-spin text-muted-foreground" />
                    <span className="mt-2 block text-sm text-muted-foreground">
                      Carregando comissões…
                    </span>
                  </TableCell>
                </TableRow>
              ) : rows.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={10} className="py-8 text-center">
                    {items.length > 0 ? (
                      <div className="space-y-2">
                        <p className="text-sm text-muted-foreground">
                          Há {items.length} comissão(ões), mas nenhuma neste
                          filtro.
                        </p>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setPeriodo("tudo");
                            setRecebimento("todos");
                            setEquipe("todos");
                            setSearch("");
                          }}
                        >
                          Ver todas as comissões
                        </Button>
                      </div>
                    ) : (
                      <p className="text-sm text-muted-foreground">
                        {lista === "rascunhos"
                          ? "Nenhum rascunho salvo."
                          : "Nenhuma comissão lançada ainda."}
                      </p>
                    )}
                  </TableCell>
                </TableRow>
              ) : (
                pager.pageItems.map((item) => (
                  <TableRow
                    key={item.id}
                    className="cursor-pointer"
                    onClick={() => setDetail(item)}
                  >
                    <TableCell className="py-2 font-medium">
                      {relationName(item.corretor)}
                    </TableCell>
                    <TableCell className="py-2">
                      {relationName(item.equipe)}
                    </TableCell>
                    <TableCell className="py-2">
                      {relationName(item.empreendimento)}
                    </TableCell>
                    <TableCell className="py-2">
                      <div className="flex flex-col items-start gap-1">
                        <span>{relationName(item.cliente)}</span>
                        {(item.quantidadeParcelas ?? item.parcelas?.length ?? 1) > 1 ? (
                          <Badge
                            variant="outline"
                            className="border-sky-200 bg-sky-50 text-[10px] font-semibold text-sky-800"
                          >
                            {item.quantidadeParcelas ?? item.parcelas?.length} parcelas
                          </Badge>
                        ) : null}
                      </div>
                    </TableCell>
                    <TableCell className="py-2 whitespace-nowrap tabular-nums">
                      {formatDate(item.dataVenda)}
                    </TableCell>
                    {mostrarPrevisao ? (
                    <TableCell className="py-2 whitespace-nowrap tabular-nums">
                      {item.dataPrevistaRecebimento
                        ? formatDate(item.dataPrevistaRecebimento)
                        : "Sem previsão"}
                    </TableCell>
                    ) : null}
                    <TableCell className="py-2 text-right tabular-nums">
                      {brl(numberValue(item.vgv))}
                    </TableCell>
                    <TableCell className="py-2 text-right font-semibold tabular-nums">
                      {commissionValue(item) == null
                        ? "—"
                        : brl(numberValue(commissionValue(item)))}
                    </TableCell>
                    <TableCell
                      className="py-2 whitespace-nowrap"
                      onClick={(event) => event.stopPropagation()}
                    >
                      {canEditFin && item.status !== "rascunho" ? (
                        <Select
                          value={item.status}
                          onValueChange={(value) =>
                            void handleStatus(item, value as ComissaoStatus)
                          }
                        >
                          <SelectTrigger className="h-8 w-auto gap-1 border-0 bg-transparent p-0 shadow-none dark:bg-transparent dark:focus:bg-transparent">
                            <Badge
                              variant="outline"
                              className={cn(statusBadgeClass(item.status), "w-auto")}
                            >
                              {statusLabel(item.status)}
                            </Badge>
                          </SelectTrigger>
                          <SelectContent>
                            {STATUS_OPTIONS.map((option) => (
                              <SelectItem
                                key={option.value}
                                value={option.value}
                              >
                                {option.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      ) : (
                        <Badge
                          variant="outline"
                          className={cn(statusBadgeClass(item.status), "w-auto")}
                        >
                          {statusLabel(item.status)}
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell
                      className="py-2 text-right whitespace-nowrap"
                      onClick={(event) => event.stopPropagation()}
                    >
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8"
                            aria-label="Ações da comissão"
                            title="Ações"
                          >
                            <MoreHorizontal className="size-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-44">
                          <DropdownMenuItem onClick={() => setDetail(item)}>
                            <Eye className="mr-2 size-4" />
                            Ver detalhes
                          </DropdownMenuItem>
                          {canEditFin ? (
                            <DropdownMenuItem onClick={() => openEdit(item)}>
                              <Pencil className="mr-2 size-4" />
                              Editar
                            </DropdownMenuItem>
                          ) : null}
                          {canDeleteFin ? (
                            <DropdownMenuItem
                              className="text-destructive focus:text-destructive"
                              onClick={() => setDeleteTarget(item)}
                            >
                              <Trash2 className="mr-2 size-4" />
                              Excluir
                            </DropdownMenuItem>
                          ) : null}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
          <TablePager
            page={pager.page}
            totalPages={pager.totalPages}
            total={pager.total}
            onPageChange={pager.setPage}
          />
        </div>
      </div>
      )}
      {vista === "tabela" ? (
      <p className="mt-2 mb-4 text-xs text-muted-foreground">
        VGV filtrado: {brl(kpis.vgv)} · {rows.length} de {items.length}{" "}
        comissão(ões)
      </p>
      ) : (
        <p className="mt-3 mb-4 text-xs text-muted-foreground">
          {mostrarPrevisao
            ? `${calendarRows.filter((item) => item.dataPrevistaRecebimento).length} comissão(ões) com data prevista · clique no dia para ver o detalhe.`
            : "As datas de previsão estão ocultas para o seu perfil."}
        </p>
      )}

      <GuardarComprovanteDialog
        alvo={comprovanteAlvo}
        onClose={() => setComprovanteAlvo(null)}
      />

      <ComissaoLancamentoDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        mode={mode}
        editing={editingItem}
        onSaved={(item, { created }) => {
          const jaEstavaPaga =
            editingItem?.id === item.id && editingItem.status === "paga";
          upsert(item);
          setLista(item.status === "rascunho" ? "rascunhos" : "lancadas");
          if (item.status === "paga" && !jaEstavaPaga) {
            setComprovanteAlvo({
              entityType: "financeiro_comissao",
              entityId: item.id,
              descricao: relationName(item.cliente),
            });
          }
          if (created) {
            setPeriodo("tudo");
            setRecebimento("todos");
            setEquipe("todos");
            setSearch("");
            void load();
          }
        }}
      />

      <FormDialogShell
        open={Boolean(detail)}
        onOpenChange={(open) => !open && closeDetail()}
        icon={<Eye className="size-5" />}
        title="Detalhes da comissão"
        description={
          detail
            ? `${relationName(detail.cliente)} · ${relationName(detail.empreendimento)}`
            : undefined
        }
        className="max-w-2xl"
        footer={
          <FormDialogActions>
            <Button type="button" variant="outline" onClick={() => closeDetail()}>
              Fechar
            </Button>
            {canEditFin && detail && (
              <Button
                type="button"
                onClick={() => {
                  const item = detail;
                  closeDetail();
                  openEdit(item);
                }}
              >
                <Pencil className="mr-2 size-4" />
                Editar
              </Button>
            )}
          </FormDialogActions>
        }
      >
        {detail && (
          <FormDialogBody>
            <FormSection title="Venda">
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                <DetailField label="Cliente" value={relationName(detail.cliente)} />
                <DetailField
                  label="Empreendimento"
                  value={relationName(detail.empreendimento)}
                />
                <DetailField
                  label="Corretor"
                  value={relationName(detail.corretor)}
                />
                <DetailField
                  label="Gerente"
                  value={relationName(detail.gerente)}
                />
                <DetailField
                  label="Equipe"
                  value={relationName(detail.equipe)}
                />
                <DetailField
                  label="Data da venda"
                  value={formatDate(detail.dataVenda)}
                />
                {mostrarPrevisao ? (
                <DetailField
                  label="Previsto recebimento"
                  value={
                    detail.dataPrevistaRecebimento
                      ? formatDate(detail.dataPrevistaRecebimento)
                      : "Sem previsão"
                  }
                />
                ) : null}
                <DetailField
                  label="VGV"
                  value={brl(numberValue(detail.vgv))}
                />
                <DetailField
                  label="Status"
                  value={
                    <Badge
                      variant="outline"
                      className={statusBadgeClass(detail.status)}
                    >
                      {statusLabel(detail.status)}
                    </Badge>
                  }
                />
                <DetailField
                  label="Observação"
                  value={detail.observacao?.trim() || "—"}
                />
              </div>
            </FormSection>

            <ComprovantesLista
              entityType="financeiro_comissao"
              entityId={detail.id}
            />

            {isCorretorViewer ? (
              <>
                <FormSection title="Sua comissão" className="bg-muted/20">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <DetailField
                      label="Participação"
                      value={`${numberValue(detail.percentualCorretor).toLocaleString("pt-BR")}%`}
                    />
                    <DetailField
                      label="Valor a receber"
                      value={
                        <span className="font-semibold text-primary">
                          {brl(numberValue(detail.valorCorretor))}
                        </span>
                      }
                    />
                  </div>
                </FormSection>
                {numberValue(detail.valorPremiacaoCorretor) > 0 && (
                  <FormSection title="Sua premiação">
                    <div className="grid gap-3 sm:grid-cols-2">
                      <DetailField
                        label="Participação"
                        value={`${numberValue(detail.percentualPremiacaoCorretor).toLocaleString("pt-BR")}%`}
                      />
                      <DetailField
                        label="Valor"
                        value={brl(numberValue(detail.valorPremiacaoCorretor))}
                      />
                    </div>
                  </FormSection>
                )}
              </>
            ) : (
              <>
                <FormSection title="Percentuais">
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    <DetailField
                      label={isSolo ? "Comissão" : "Imobiliária"}
                      value={`${numberValue(detail.percentualImobiliaria).toLocaleString("pt-BR")}%`}
                    />
                    <DetailField
                      label="ISS"
                      value={`${numberValue(detail.percentualIss).toLocaleString("pt-BR")}%`}
                    />
                    <DetailField
                      label="Tributos"
                      value={`${numberValue(detail.percentualTributos).toLocaleString("pt-BR")}%`}
                    />
                    <DetailField
                      label={isSolo ? "Uso pessoal" : "Corretor"}
                      value={`${numberValue(detail.percentualCorretor).toLocaleString("pt-BR")}%`}
                    />
                    {!isSolo ? (
                      <DetailField
                        label="Gerente"
                        value={`${numberValue(detail.percentualGerente).toLocaleString("pt-BR")}%`}
                      />
                    ) : null}
                    <DetailField
                      label="Caixa"
                      value={`${numberValue(detail.percentualCaixa).toLocaleString("pt-BR")}%`}
                    />
                    {!isSolo ? (
                      <DetailField
                        label="Sócios"
                        value={`${numberValue(detail.percentualSocios).toLocaleString("pt-BR")}%`}
                      />
                    ) : null}
                  </div>
                </FormSection>

                <FormSection title="Valores calculados" className="bg-muted/20">
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {detail.notaFiscal ? (
                      <DetailField
                        label="Nota fiscal"
                        value={
                          <span className="space-y-1">
                            <span className="block">NF {detail.notaFiscal.numero}</span>
                            {detail.notaFiscal.cliente ? <span className="block">Cliente: {detail.notaFiscal.cliente}</span> : null}
                            {detail.notaFiscal.vgv != null ? <span className="block">VGV: {brl(detail.notaFiscal.vgv)}</span> : null}
                            {detail.notaFiscal.corretor ? <span className="block">Corretor: {detail.notaFiscal.corretor}</span> : null}
                            {detail.notaFiscal.construtora ? <span className="block">Construtora: {detail.notaFiscal.construtora}</span> : null}
                            {detail.notaFiscal.empreendimento ? <span className="block">Empreendimento: {detail.notaFiscal.empreendimento}</span> : null}
                            {detail.notaFiscal.torreBloco ? <span className="block">Torre/bloco: {detail.notaFiscal.torreBloco}</span> : null}
                            {detail.notaFiscal.dataEmissao ? <span className="block">Emissão: {formatDate(detail.notaFiscal.dataEmissao)}</span> : null}
                            {detail.notaFiscal.arquivoUrl ? (
                              <a className="block text-primary underline" href={detail.notaFiscal.arquivoUrl} target="_blank" rel="noreferrer">
                                {detail.notaFiscal.arquivoNome || "Abrir arquivo"}
                              </a>
                            ) : null}
                          </span>
                        }
                      />
                    ) : null}
                    <DetailField
                      label="Comissão bruta"
                      value={brl(numberValue(detail.comissaoBruta))}
                    />
                    {(detail.parcelas?.length ?? 0) > 1
                      ? detail.parcelas?.map((parcela) => (
                          <DetailField
                            key={`parcela-${parcela.numero}`}
                            label={`Parcela ${parcela.numero}`}
                            value={
                              parcela.percentualImobiliaria
                                ? `${brl(numberValue(parcela.valor))} · imobiliária ${numberValue(parcela.percentualImobiliaria).toLocaleString("pt-BR")}%`
                                : `${numberValue(parcela.percentual).toLocaleString("pt-BR")}% · ${brl(numberValue(parcela.valor))}`
                            }
                          />
                        ))
                      : (
                          <DetailField
                            label="Recebimento"
                            value="1 parcela · 100%"
                          />
                        )}
                    <DetailField
                      label="ISS"
                      value={brl(numberValue(detail.valorIss))}
                    />
                    <DetailField
                      label="Tributos"
                      value={brl(numberValue(detail.valorTributos))}
                    />
                    <DetailField
                      label="Comissão líquida"
                      value={
                        <span className="font-semibold text-primary">
                          {brl(numberValue(detail.comissaoLiquida))}
                        </span>
                      }
                    />
                    <DetailField
                      label={isSolo ? "Uso pessoal" : "Corretor"}
                      value={brl(numberValue(detail.valorCorretor))}
                    />
                    {!isSolo ? (
                      <DetailField
                        label="Gerente"
                        value={brl(numberValue(detail.valorGerente))}
                      />
                    ) : null}
                    <DetailField
                      label="Caixa"
                      value={brl(numberValue(detail.valorCaixa))}
                    />
                    {!isSolo ? (
                      <DetailField
                        label="Sócios"
                        value={brl(numberValue(detail.valorSocios))}
                      />
                    ) : null}
                  </div>
                </FormSection>

                {numberValue(detail.valorPremiacao) > 0 && (
                  <FormSection title="Premiação">
                    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                      <DetailField
                        label="Valor total"
                        value={brl(numberValue(detail.valorPremiacao))}
                      />
                      <DetailField
                        label={isSolo ? "Uso pessoal" : "Corretor"}
                        value={`${brl(numberValue(detail.valorPremiacaoCorretor))} (${numberValue(detail.percentualPremiacaoCorretor).toLocaleString("pt-BR")}%)`}
                      />
                      <DetailField
                        label={isSolo ? "Tributos" : "Imposto"}
                        value={`${brl(numberValue(detail.valorPremiacaoImposto))} (${numberValue(detail.percentualPremiacaoImposto).toLocaleString("pt-BR")}%)`}
                      />
                      <DetailField
                        label={isSolo ? "Caixa" : "Imobiliária"}
                        value={`${brl(numberValue(detail.valorPremiacaoImobiliaria))} (${numberValue(detail.percentualPremiacaoImobiliaria).toLocaleString("pt-BR")}%)`}
                      />
                      {!isSolo ? (
                        <DetailField
                          label="Gerente"
                          value={`${brl(numberValue(detail.valorPremiacaoGerente))} (${numberValue(detail.percentualPremiacaoGerente).toLocaleString("pt-BR")}%)`}
                        />
                      ) : null}
                      <DetailField
                        label="Valor restante"
                        value={brl(numberValue(detail.valorPremiacaoRestante))}
                      />
                    </div>
                  </FormSection>
                )}
              </>
            )}
          </FormDialogBody>
        )}
      </FormDialogShell>

      <AlertDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir comissão?</AlertDialogTitle>
            <AlertDialogDescription>
              Esta ação removerá a comissão de{" "}
              {relationName(deleteTarget?.cliente)} e não poderá ser desfeita.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={(event) => {
                event.preventDefault();
                void handleDelete();
              }}
              disabled={deleting}
            >
              {deleting && <Loader2 className="mr-2 size-4 animate-spin" />}
              Excluir
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
