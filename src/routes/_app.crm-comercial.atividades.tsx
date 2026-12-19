import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import {
  ArrowLeft,
  Building2,
  CalendarCheck,
  CalendarClock,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  CircleAlert,
  Clock3,
  Eye,
  FileText,
  MessageCircle,
  MoreHorizontal,
  Pencil,
  Phone,
  Plus,
  Presentation,
  Save,
  Search,
  Trash2,
  TriangleAlert,
  Type,
  UserRound,
  X,
} from "lucide-react";
import { CrmKpi } from "@/components/crm-comercial-kpi";
import { FILTRO_CAMPO, FiltrosPainel } from "@/components/filtros-painel";
import { lostLeadAvatarClass } from "@/components/lost-leads-lux";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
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
import { Textarea } from "@/components/ui/textarea";
import { FILTER_CONTROL, FILTER_SEARCH_ICON, TABLE_LUX, TABLE_SHELL } from "@/lib/filter-bar";
import { ApiError } from "@/lib/api";
import {
  cancelarAtividade,
  concluirAtividade,
  createAtividade,
  fetchAtividades,
  fetchAtividadesResumo,
  fetchCatalogos,
  fetchEmpresas,
  fetchResponsaveis,
  updateAtividade,
  type Activity,
  type AtividadesResumo,
  type Catalogos,
  type CompanyListItem,
  type Responsavel,
} from "@/lib/crm-comercial-api";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_app/crm-comercial/atividades")({
  component: Page,
});

const PAGE_SIZE = 8;

const selectClass =
  "h-11 w-full rounded-xl border border-slate-200 bg-white pl-4 pr-10 text-sm text-[#16324A] shadow-none dark:border-white/15 dark:bg-[#1c2430] dark:text-[#f8fafc]";

type Vista = "todas" | "pendentes" | "atrasadas" | "concluidas";
type DialogMode = "nova" | "editar" | "reagendar";

type AtividadeFormState = {
  companyId: string;
  typeId: string;
  titulo: string;
  descricao: string;
  data: string;
  horario: string;
  responsavelId: string;
};

function formVazio(): AtividadeFormState {
  return {
    companyId: "",
    typeId: "",
    titulo: "",
    descricao: "",
    data: hojeIso(),
    horario: "10:00",
    responsavelId: "",
  };
}

function formDaAtividade(item: Activity): AtividadeFormState {
  return {
    companyId: item.companyId,
    typeId: item.typeId,
    titulo: item.titulo,
    descricao: item.descricao,
    data: item.data.slice(0, 10),
    horario: item.horario || "",
    responsavelId: item.responsavel?.id ?? "",
  };
}

function Page() {
  const navigate = useNavigate();
  const [items, setItems] = useState<Activity[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [q, setQ] = useState("");
  const [vista, setVista] = useState<Vista>("todas");
  const [somenteHoje, setSomenteHoje] = useState(false);
  const [typeId, setTypeId] = useState("all");
  const [responsavelId, setResponsavelId] = useState("all");
  const [de, setDe] = useState("");
  const [ate, setAte] = useState("");
  const [resumo, setResumo] = useState<AtividadesResumo | null>(null);
  const [catalogos, setCatalogos] = useState<Catalogos | null>(null);
  const [empresas, setEmpresas] = useState<CompanyListItem[]>([]);
  const [responsaveis, setResponsaveis] = useState<Responsavel[]>([]);
  const [formAberto, setFormAberto] = useState(false);
  const [editing, setEditing] = useState<Activity | null>(null);
  const [dialogMode, setDialogMode] = useState<DialogMode>("nova");
  const [form, setForm] = useState<AtividadeFormState>(formVazio);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const filtro = useMemo(() => {
    if (vista === "pendentes") return { status: "pendente" as const };
    if (vista === "atrasadas") return { recorte: "atrasada" as const };
    if (vista === "concluidas") return { status: "concluida" as const };
    return {};
  }, [vista]);

  async function load(nextPage = page) {
    setLoading(true);
    try {
      const result = await fetchAtividades({
        q,
        status: somenteHoje ? undefined : filtro.status,
        typeId: typeId === "all" ? undefined : typeId,
        responsavelId: responsavelId === "all" ? undefined : responsavelId,
        recorte: somenteHoje ? "hoje" : filtro.recorte,
        de: somenteHoje ? undefined : de || undefined,
        ate: somenteHoje ? undefined : ate || undefined,
        page: nextPage,
        pageSize: PAGE_SIZE,
      });
      setItems(result.items);
      setTotal(result.total);
      setError("");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Não foi possível carregar as atividades.");
    } finally {
      setLoading(false);
    }
  }

  async function refreshResumo() {
    try {
      setResumo(await fetchAtividadesResumo());
    } catch {
      setResumo(null);
    }
  }

  useEffect(() => {
    void fetchCatalogos().then(setCatalogos).catch(() => undefined);
    void fetchResponsaveis().then(setResponsaveis).catch(() => undefined);
    void fetchEmpresas({ page: 1, pageSize: 100 }).then((result) => setEmpresas(result.items)).catch(() => undefined);
    void refreshResumo();
  }, []);

  useEffect(() => {
    void load(page);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, q, vista, somenteHoje, typeId, responsavelId, de, ate]);

  function openDialog(mode: DialogMode, item: Activity | null = null) {
    setDialogMode(mode);
    setEditing(item);
    setForm(item ? formDaAtividade(item) : formVazio());
    setFormAberto(true);
  }

  function fecharForm() {
    setFormAberto(false);
    setEditing(null);
  }

  async function onSave() {
    if (!form.companyId || !form.typeId || form.titulo.trim().length < 2 || !form.data) {
      toast.error("Preencha imobiliária, tipo, título e data.");
      return;
    }
    const body = {
      companyId: form.companyId,
      typeId: form.typeId,
      titulo: form.titulo.trim(),
      descricao: form.descricao.trim(),
      data: form.data,
      horario: form.horario,
      responsavelId: form.responsavelId || null,
    };
    try {
      if (editing) await updateAtividade(editing.id, body);
      else await createAtividade(body);
      toast.success(editing ? "Atividade atualizada." : "Atividade criada.");
      fecharForm();
      await Promise.all([load(page), refreshResumo()]);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Não foi possível salvar.");
    }
  }

  async function runAction(action: () => Promise<unknown>, ok: string, fail: string) {
    try {
      await action();
      toast.success(ok);
      await Promise.all([load(page), refreshResumo()]);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : fail);
    }
  }

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const from = total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
  const to = Math.min(page * PAGE_SIZE, total);

  if (formAberto) {
    return (
      <AtividadeForm
        mode={dialogMode}
        form={form}
        empresas={empresas}
        tipos={catalogos?.activityTypes.filter((item) => item.ativo) ?? []}
        responsaveis={responsaveis}
        onChange={setForm}
        onBack={fecharForm}
        onSave={() => void onSave()}
      />
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-3">
          <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-[#E8F4FC] text-[#079ED4]">
            <CalendarDays className="size-6" />
          </span>
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-[#0B3148]">Atividades</h1>
            <p className="mt-1 text-sm text-[#6B7C88]">
              Acompanhe seus compromissos e próximos contatos comerciais.
            </p>
          </div>
        </div>
        <Button
          type="button"
          className="h-10 rounded-xl bg-[#079ED4] px-4 text-white shadow-none hover:bg-[#0689B8]"
          onClick={() => openDialog("nova")}
        >
          <Plus className="mr-1 h-4 w-4" />
          Nova atividade
        </Button>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <CrmKpi
          label="Pendentes"
          value={resumo?.pendentes ?? 0}
          icon={Clock3}
          tone="orange"
          active={vista === "pendentes" && !somenteHoje}
          onClick={() => {
            setSomenteHoje(false);
            setVista(vista === "pendentes" && !somenteHoje ? "todas" : "pendentes");
            setPage(1);
          }}
        />
        <CrmKpi
          label="Para hoje"
          value={resumo?.hoje ?? 0}
          icon={CalendarCheck}
          tone="blue"
          active={somenteHoje}
          onClick={() => {
            setVista("todas");
            setSomenteHoje(!somenteHoje);
            setPage(1);
          }}
        />
        <CrmKpi
          label="Atrasadas"
          value={resumo?.atrasadas ?? 0}
          icon={TriangleAlert}
          tone="red"
          active={vista === "atrasadas"}
          onClick={() => {
            setSomenteHoje(false);
            setVista(vista === "atrasadas" ? "todas" : "atrasadas");
            setPage(1);
          }}
        />
        <CrmKpi
          label="Concluídas"
          value={resumo?.concluidas ?? 0}
          icon={CheckCircle2}
          tone="emerald"
          active={vista === "concluidas"}
          onClick={() => {
            setSomenteHoje(false);
            setVista(vista === "concluidas" ? "todas" : "concluidas");
            setPage(1);
          }}
        />
      </div>

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <div className="relative min-w-0 flex-1">
          <Search className={FILTER_SEARCH_ICON} />
          <Input
            placeholder="Buscar atividade, imobiliária ou contato..."
            className={cn("h-11 rounded-xl pl-9", FILTER_CONTROL)}
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setPage(1);
            }}
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <FiltrosPainel
            kicker="Atividades"
            description="Escolha o recorte dos follow-ups."
            confirmLabel="Ver atividades"
            activeCount={[typeId !== "all", responsavelId !== "all", Boolean(de), Boolean(ate)].filter(Boolean).length}
            onClear={() => {
              setTypeId("all");
              setResponsavelId("all");
              setDe("");
              setAte("");
              setSomenteHoje(false);
              setPage(1);
            }}
          >
            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-[#5C6B76]">Tipo</Label>
              <Select value={typeId} onValueChange={(value) => { setTypeId(value); setPage(1); }}>
                <SelectTrigger className={FILTRO_CAMPO}><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos</SelectItem>
                  {catalogos?.activityTypes.map((item) => (
                    <SelectItem key={item.id} value={item.id}>{item.nome}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-[#5C6B76]">Responsável</Label>
              <Select value={responsavelId} onValueChange={(value) => { setResponsavelId(value); setPage(1); }}>
                <SelectTrigger className={FILTRO_CAMPO}><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos</SelectItem>
                  {responsaveis.map((item) => (
                    <SelectItem key={item.id} value={item.id}>{item.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-[#5C6B76]">De</Label>
                <Input type="date" className={FILTER_CONTROL} value={de} onChange={(e) => { setDe(e.target.value); setPage(1); }} />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-[#5C6B76]">Até</Label>
                <Input type="date" className={FILTER_CONTROL} value={ate} onChange={(e) => { setAte(e.target.value); setPage(1); }} />
              </div>
            </div>
          </FiltrosPainel>
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                ["todas", "Todas"],
                ["pendentes", "Pendentes"],
                ["atrasadas", "Atrasadas"],
                ["concluidas", "Concluídas"],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => {
                  setVista(id);
                  setSomenteHoje(false);
                  setPage(1);
                }}
                className={cn(
                  "h-9 rounded-full px-3.5 text-[13px] font-medium transition",
                  vista === id && !somenteHoje
                    ? "bg-[#079ED4] text-white"
                    : "bg-[#F4F7F8] text-[#5C6B76] hover:bg-[#E8EEF1] hover:text-[#0B3148]",
                )}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {error ? <p className="text-sm text-destructive">{error}</p> : null}

      <div className={TABLE_SHELL}>
        <Table className={cn(TABLE_LUX, "[&_td]:py-3")}>
          <TableHeader>
            <TableRow>
              <TableHead>Atividade</TableHead>
              <TableHead>Imobiliária</TableHead>
              <TableHead>Tipo</TableHead>
              <TableHead>Data e horário</TableHead>
              <TableHead>Responsável</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Ações</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading && items.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="h-24 text-center text-sm text-muted-foreground">
                  Carregando atividades...
                </TableCell>
              </TableRow>
            ) : items.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="h-24 text-center text-sm text-muted-foreground">
                  Nenhuma atividade neste filtro.
                </TableCell>
              </TableRow>
            ) : (
              items.map((item) => {
                const tipo = tipoVisual(item.type?.nome ?? "");
                const TipoIcon = tipo.icon;
                return (
                  <TableRow key={item.id} className="hover:bg-[#F8FBFC]">
                    <TableCell>
                      <div className="flex min-w-0 items-stretch gap-3">
                        <span className={cn("w-1 shrink-0 rounded-full", barraClass(item))} />
                        <div className="min-w-0">
                          <div className="truncate text-sm font-semibold text-[#0B3148]">{item.titulo}</div>
                          <div className="truncate text-xs text-[#8B98A3]">
                            {item.descricao || item.contact?.nome || "Sem descrição"}
                          </div>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Link
                        to="/crm-comercial/imobiliarias/$id"
                        params={{ id: item.companyId }}
                        className="inline-flex min-w-0 items-center gap-1.5 text-sm font-medium text-[#079ED4] hover:underline"
                      >
                        <Building2 className="size-3.5 shrink-0" />
                        <span className="truncate">{item.company?.nome ?? "—"}</span>
                      </Link>
                    </TableCell>
                    <TableCell>
                      <span className={cn("inline-flex items-center gap-1 rounded-full px-2 py-1 text-xs font-medium", tipo.className)}>
                        <TipoIcon className="size-3.5" />
                        {item.type?.nome ?? "—"}
                      </span>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-start gap-1.5 text-sm text-[#0B3148]">
                        <CalendarDays className="mt-0.5 size-3.5 shrink-0 text-[#8B98A3]" />
                        <div>
                          <div>{formatQuando(item)}</div>
                          {item.atrasada ? (
                            <div className="mt-0.5 flex items-center gap-1 text-xs font-medium text-[#E11D48]">
                              <Clock3 className="size-3" />
                              Atrasada
                            </div>
                          ) : null}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      {item.responsavel?.name ? (
                        <div className="flex items-center gap-2">
                          <Avatar className="h-7 w-7">
                            <AvatarFallback className={cn("text-[10px] text-white", lostLeadAvatarClass(item.responsavel.name))}>
                              {iniciais(item.responsavel.name)}
                            </AvatarFallback>
                          </Avatar>
                          <span className="truncate text-sm text-[#0B3148]">{item.responsavel.name}</span>
                        </div>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <StatusBadge item={item} />
                    </TableCell>
                    <TableCell className="text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button type="button" variant="ghost" size="icon" className="h-8 w-8 rounded-lg text-[#5C6B76]">
                            <MoreHorizontal className="size-4" />
                            <span className="sr-only">Ações da atividade</span>
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-52">
                          {item.status === "pendente" ? (
                            <DropdownMenuItem onClick={() => void runAction(() => concluirAtividade(item.id), "Atividade concluída.", "Falha ao concluir.")}>
                              <Check className="text-emerald-600" />
                              Concluir atividade
                            </DropdownMenuItem>
                          ) : null}
                          {item.status === "pendente" ? (
                            <DropdownMenuItem onClick={() => openDialog("reagendar", item)}>
                              <CalendarClock className="text-[#079ED4]" />
                              Reagendar
                            </DropdownMenuItem>
                          ) : null}
                          <DropdownMenuItem onClick={() => openDialog("editar", item)}>
                            <Pencil className="text-[#079ED4]" />
                            Editar
                          </DropdownMenuItem>
                          {item.status === "pendente" ? (
                            <DropdownMenuItem
                              className="text-rose-600 focus:text-rose-600"
                              onClick={() => void runAction(() => cancelarAtividade(item.id), "Atividade cancelada.", "Falha ao cancelar.")}
                            >
                              <Trash2 />
                              Cancelar
                            </DropdownMenuItem>
                          ) : null}
                          <DropdownMenuSeparator />
                          <DropdownMenuItem
                            onClick={() =>
                              void navigate({
                                to: "/crm-comercial/imobiliarias/$id",
                                params: { id: item.companyId },
                              })
                            }
                          >
                            <Eye className="text-[#5C6B76]" />
                            Visualizar imobiliária
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
        <div className="flex flex-col gap-2 border-t border-black/5 px-4 py-3 text-sm text-[#6B7C88] sm:flex-row sm:items-center sm:justify-between">
          <span>
            {total === 0
              ? "Nenhuma atividade"
              : `Mostrando ${from}-${to} de ${total} atividade${total === 1 ? "" : "s"}`}
          </span>
          <div className="flex items-center gap-1">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-8 w-8 rounded-lg"
              disabled={page <= 1}
              onClick={() => setPage((current) => Math.max(1, current - 1))}
            >
              <ChevronLeft className="size-4" />
            </Button>
            {paginasVisiveis(page, totalPages).map((numero) => (
              <button
                key={numero}
                type="button"
                onClick={() => setPage(numero)}
                className={cn(
                  "grid h-8 min-w-8 place-items-center rounded-lg px-2 text-sm font-medium",
                  numero === page ? "bg-[#079ED4] text-white" : "text-[#5C6B76] hover:bg-[#F4F7F8]",
                )}
              >
                {numero}
              </button>
            ))}
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-8 w-8 rounded-lg"
              disabled={page >= totalPages}
              onClick={() => setPage((current) => Math.min(totalPages, current + 1))}
            >
              <ChevronRight className="size-4" />
            </Button>
          </div>
        </div>
      </div>

    </div>
  );
}

function AtividadeForm({
  mode,
  form,
  empresas,
  tipos,
  responsaveis,
  onChange,
  onBack,
  onSave,
}: {
  mode: DialogMode;
  form: AtividadeFormState;
  empresas: CompanyListItem[];
  tipos: Catalogos["activityTypes"];
  responsaveis: Responsavel[];
  onChange: (form: AtividadeFormState) => void;
  onBack: () => void;
  onSave: () => void;
}) {
  const titulo =
    mode === "reagendar" ? "Reagendar atividade" : mode === "editar" ? "Editar atividade" : "Criar atividade";
  const descricao =
    mode === "reagendar"
      ? "Atualize a data e o horário deste compromisso comercial."
      : mode === "editar"
        ? "Ajuste os dados da atividade e mantenha o follow-up em dia."
        : "Agende um novo compromisso comercial e mantenha a prospecção organizada.";

  return (
    <div className="w-full space-y-5">
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <span className="grid h-11 w-11 place-items-center rounded-2xl bg-primary/10 text-primary">
            <CalendarDays className="h-5 w-5" />
          </span>
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">{titulo}</h1>
            <p className="text-sm text-muted-foreground">{descricao}</p>
          </div>
        </div>
        <Button type="button" variant="ghost" onClick={onBack}>
          <ArrowLeft className="h-4 w-4" />
          Voltar
        </Button>
      </div>

      <div className="space-y-6 rounded-3xl border border-primary/10 bg-gradient-to-br from-card to-primary/[0.03] p-6 shadow-sm">
        <Section icon={CalendarDays} title="Tipo de atividade" hint="Escolha qual é o tipo de atividade.">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {tipos.map((tipo) => {
              const visual = tipoVisual(tipo.nome);
              const Icon = visual.icon;
              const selected = form.typeId === tipo.id;
              return (
                <button
                  key={tipo.id}
                  type="button"
                  onClick={() => onChange({ ...form, typeId: tipo.id })}
                  className={cn(
                    "flex min-h-14 items-center gap-2.5 rounded-2xl border px-3 py-2.5 text-left transition",
                    selected
                      ? "border-primary bg-background shadow-sm"
                      : cn(visual.className, "border-transparent hover:brightness-[0.98]"),
                  )}
                >
                  <span className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-full shadow-sm", visual.well)}>
                    <Icon className="h-4 w-4" />
                  </span>
                  <span className="min-w-0 flex-1 text-sm font-semibold leading-tight">{tipo.nome}</span>
                  {selected ? (
                    <span className="grid h-5 w-5 place-items-center rounded-full bg-primary text-primary-foreground">
                      <Check className="h-3 w-3" />
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>
        </Section>

        <Section icon={Building2} title="Imobiliária" hint="Escolha a imobiliária deste compromisso.">
          <select
            className={selectClass}
            value={form.companyId}
            onChange={(event) => onChange({ ...form, companyId: event.target.value })}
          >
            <option value="">Selecione</option>
            {empresas.map((item) => (
              <option key={item.id} value={item.id}>
                {item.nome}
              </option>
            ))}
          </select>
        </Section>

        <Section icon={Type} title="Título" hint="Descreva rapidamente a atividade.">
          <Input
            className={selectClass}
            placeholder="Ex: Retornar ligação, demonstração com a equipe..."
            value={form.titulo}
            onChange={(event) => onChange({ ...form, titulo: event.target.value })}
          />
        </Section>

        <div className="grid gap-x-6 gap-y-8 sm:grid-cols-2">
          <Section icon={CalendarDays} title="Data">
            <Input
              className={selectClass}
              type="date"
              value={form.data}
              onChange={(event) => onChange({ ...form, data: event.target.value })}
            />
          </Section>
          <Section icon={Clock3} title="Horário">
            <Input
              className={selectClass}
              type="time"
              value={form.horario}
              onChange={(event) => onChange({ ...form, horario: event.target.value })}
            />
          </Section>
        </div>

        <Section icon={UserRound} title="Responsável">
          <select
            className={selectClass}
            value={form.responsavelId}
            onChange={(event) => onChange({ ...form, responsavelId: event.target.value })}
          >
            <option value="">Eu</option>
            {responsaveis.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>
        </Section>

        <Section icon={FileText} title="Descrição">
          <div className="relative">
            <Textarea
              className="min-h-28 rounded-xl"
              maxLength={500}
              placeholder="Adicione mais detalhes sobre a atividade..."
              value={form.descricao}
              onChange={(event) => onChange({ ...form, descricao: event.target.value.slice(0, 500) })}
            />
            <span className="absolute bottom-2 right-3 text-xs text-muted-foreground">{form.descricao.length}/500</span>
          </div>
        </Section>

        <div className="flex items-center justify-between gap-3 border-t pt-4">
          <Button type="button" variant="outline" onClick={onBack}>
            <X className="h-4 w-4" />
            Cancelar
          </Button>
          <Button type="button" onClick={onSave}>
            <Save className="h-4 w-4" />
            Salvar
          </Button>
        </div>
      </div>
    </div>
  );
}

function Section({
  icon: Icon,
  title,
  hint,
  children,
}: {
  icon: typeof CalendarDays;
  title: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <section className="space-y-2">
      <div className="flex items-center gap-2 text-sm font-medium">
        <Icon className="h-4 w-4 text-muted-foreground" />
        {title}
      </div>
      {hint ? <p className="text-xs text-muted-foreground">{hint}</p> : null}
      {children}
    </section>
  );
}

function StatusBadge({ item }: { item: Activity }) {
  if (item.atrasada) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-[#FFE8EC] px-2.5 py-1 text-xs font-medium text-[#E11D48]">
        <TriangleAlert className="size-3.5" />
        Atrasada
      </span>
    );
  }
  if (item.status === "concluida") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-[#E7F8EF] px-2.5 py-1 text-xs font-medium text-[#079455]">
        <CheckCircle2 className="size-3.5" />
        Concluída
      </span>
    );
  }
  if (item.status === "cancelada") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-[#F4F7F8] px-2.5 py-1 text-xs font-medium text-[#5C6B76]">
        <CircleAlert className="size-3.5" />
        Cancelada
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-[#FFF6E5] px-2.5 py-1 text-xs font-medium text-[#C47B00]">
      <Clock3 className="size-3.5" />
      Pendente
    </span>
  );
}

function tipoVisual(nome: string) {
  const key = nome
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
  if (key.includes("whats")) return { icon: MessageCircle, className: "bg-[#E7F8EF] text-[#079455]", well: "bg-[#12B76A] text-white" };
  if (key.includes("liga")) return { icon: Phone, className: "bg-[#E8F4FC] text-[#079ED4]", well: "bg-[#079ED4] text-white" };
  if (key.includes("demo")) return { icon: Presentation, className: "bg-[#E7F8EF] text-[#079455]", well: "bg-[#12B76A] text-white" };
  if (key.includes("follow")) return { icon: MessageCircle, className: "bg-[#F3EEFF] text-[#7C3AED]", well: "bg-[#7C3AED] text-white" };
  if (key.includes("propost")) return { icon: FileText, className: "bg-[#E8F4FC] text-[#2563EB]", well: "bg-[#2563EB] text-white" };
  if (key.includes("reun")) return { icon: CalendarDays, className: "bg-[#FFF4E5] text-[#C47B00]", well: "bg-[#F59E0B] text-white" };
  return { icon: CalendarClock, className: "bg-[#F4F7F8] text-[#5C6B76]", well: "bg-[#64748B] text-white" };
}

function barraClass(item: Activity) {
  if (item.status === "concluida") return "bg-[#12B76A]";
  if (item.status === "cancelada") return "bg-[#CBD5E1]";
  if (item.atrasada) return "bg-[#F43F5E]";
  if (item.hoje) return "bg-[#F59E0B]";
  return "bg-[#079ED4]";
}

function formatQuando(item: Activity) {
  const date = item.data.slice(0, 10);
  const hora = item.horario || "";
  const label = date === hojeIso() ? "Hoje" : formatDiaMes(date);
  return hora ? `${label}, ${hora}` : label;
}

function formatDiaMes(value: string) {
  const [, month, day] = value.split("-");
  if (!month || !day) return value;
  return `${day}/${month}`;
}

function hojeIso() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}

function iniciais(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .map((part) => part[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

function paginasVisiveis(page: number, totalPages: number) {
  const start = Math.max(1, Math.min(page - 2, totalPages - 4));
  const end = Math.min(totalPages, start + 4);
  return Array.from({ length: end - start + 1 }, (_, index) => start + index);
}
