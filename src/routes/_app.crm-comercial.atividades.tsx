import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { CalendarCheck, CalendarClock, CheckCircle2, Plus, Search, TriangleAlert } from "lucide-react";
import { PageHeader } from "@/components/app-shell";
import { CrmKpi } from "@/components/crm-comercial-kpi";
import { FILTRO_CAMPO, FiltrosPainel } from "@/components/filtros-painel";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { TablePager } from "@/components/table-pager";
import { FILTER_CONTROL, FILTER_NATIVE, FILTER_SEARCH_ICON, TABLE_LUX, TABLE_SHELL } from "@/lib/filter-bar";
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

function Page() {
  const [items, setItems] = useState<Activity[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("all");
  const [typeId, setTypeId] = useState("all");
  const [responsavelId, setResponsavelId] = useState("all");
  const [recorte, setRecorte] = useState<"all" | "hoje" | "atrasada">("all");
  const [de, setDe] = useState("");
  const [ate, setAte] = useState("");
  const [resumo, setResumo] = useState<AtividadesResumo | null>(null);
  const [catalogos, setCatalogos] = useState<Catalogos | null>(null);
  const [empresas, setEmpresas] = useState<CompanyListItem[]>([]);
  const [responsaveis, setResponsaveis] = useState<Responsavel[]>([]);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Activity | null>(null);
  const [error, setError] = useState("");
  const pageSize = 20;

  async function load(nextPage = page) {
    try {
      const result = await fetchAtividades({
        q,
        status: recorte === "all" && status !== "all" ? status : undefined,
        typeId: typeId === "all" ? undefined : typeId,
        responsavelId: responsavelId === "all" ? undefined : responsavelId,
        recorte: recorte === "all" ? undefined : recorte,
        de: recorte === "all" ? de || undefined : undefined,
        ate: recorte === "all" ? ate || undefined : undefined,
        page: nextPage,
        pageSize,
      });
      setItems(result.items);
      setTotal(result.total);
      setError("");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Não foi possível carregar as atividades.");
    }
  }

  useEffect(() => {
    void fetchCatalogos().then(setCatalogos).catch(() => undefined);
    void fetchResponsaveis().then(setResponsaveis).catch(() => undefined);
    void fetchAtividadesResumo().then(setResumo).catch(() => undefined);
    void fetchEmpresas({ page: 1, pageSize: 100 }).then((result) => setEmpresas(result.items)).catch(() => undefined);
  }, []);

  useEffect(() => {
    void load(page);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, q, status, typeId, responsavelId, recorte, de, ate]);

  async function onSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const body = {
      companyId: String(data.get("companyId") ?? ""),
      typeId: String(data.get("typeId") ?? ""),
      titulo: String(data.get("titulo") ?? ""),
      descricao: String(data.get("descricao") ?? ""),
      data: String(data.get("data") ?? ""),
      horario: String(data.get("horario") ?? ""),
      responsavelId: String(data.get("responsavelId") ?? "") || null,
    };
    try {
      if (editing) await updateAtividade(editing.id, body);
      else await createAtividade(body);
      toast.success(editing ? "Atividade atualizada." : "Atividade criada.");
      setOpen(false);
      setEditing(null);
      await load(page);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Não foi possível salvar.");
    }
  }

  return (
    <div className="space-y-4">
      <PageHeader
        title="Atividades"
        description="Follow-ups e compromissos da prospecção comercial."
        actions={
          <Button
            type="button"
            className="rounded-full shadow-md shadow-primary/20"
            onClick={() => {
              setEditing(null);
              setOpen(true);
            }}
          >
            <Plus className="mr-1 h-4 w-4" />
            Nova atividade
          </Button>
        }
      />
      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <CrmKpi label="Pendentes" value={resumo?.pendentes ?? 0} icon={CalendarClock} tone="orange" active={status === "pendente" && recorte === "all"} onClick={() => { setRecorte("all"); setStatus(status === "pendente" ? "all" : "pendente"); setPage(1); }} />
        <CrmKpi label="Para hoje" value={resumo?.hoje ?? 0} icon={CalendarCheck} tone="blue" active={recorte === "hoje"} onClick={() => { setStatus("all"); setRecorte(recorte === "hoje" ? "all" : "hoje"); setPage(1); }} />
        <CrmKpi label="Atrasadas" value={resumo?.atrasadas ?? 0} icon={TriangleAlert} tone="red" active={recorte === "atrasada"} onClick={() => { setStatus("all"); setRecorte(recorte === "atrasada" ? "all" : "atrasada"); setPage(1); }} />
        <CrmKpi label="Concluídas" value={resumo?.concluidas ?? 0} icon={CheckCircle2} tone="emerald" active={status === "concluida" && recorte === "all"} onClick={() => { setRecorte("all"); setStatus(status === "concluida" ? "all" : "concluida"); setPage(1); }} />
      </div>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="relative min-w-55 flex-1">
          <Search className={FILTER_SEARCH_ICON} />
          <Input
            placeholder="Buscar por atividade ou imobiliária..."
            className={cn("pl-9", FILTER_CONTROL)}
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setPage(1);
            }}
          />
        </div>
        <FiltrosPainel
          kicker="Atividades"
          description="Escolha o recorte dos follow-ups."
          confirmLabel="Ver atividades"
          activeCount={[status !== "all", typeId !== "all", responsavelId !== "all", Boolean(de), Boolean(ate)].filter(Boolean).length}
          onClear={() => {
            setStatus("all");
            setTypeId("all");
            setResponsavelId("all");
            setDe("");
            setAte("");
            setRecorte("all");
            setPage(1);
          }}
        >
          <div className="space-y-1.5">
            <Label className="text-xs font-medium text-[#5C6B76]">Status</Label>
            <Select value={status} onValueChange={(value) => { setStatus(value); setRecorte("all"); }}>
              <SelectTrigger className={FILTRO_CAMPO}><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos</SelectItem>
                <SelectItem value="pendente">Pendente</SelectItem>
                <SelectItem value="concluida">Concluída</SelectItem>
                <SelectItem value="cancelada">Cancelada</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-medium text-[#5C6B76]">Tipo</Label>
            <Select value={typeId} onValueChange={setTypeId}>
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
            <Select value={responsavelId} onValueChange={setResponsavelId}>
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
              <Input type="date" className={FILTER_CONTROL} value={de} onChange={(e) => setDe(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-[#5C6B76]">Até</Label>
              <Input type="date" className={FILTER_CONTROL} value={ate} onChange={(e) => setAte(e.target.value)} />
            </div>
          </div>
        </FiltrosPainel>
      </div>
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
      <div className={TABLE_SHELL}>
        <Table className={TABLE_LUX}>
          <TableHeader>
            <TableRow>
              <TableHead>Atividade</TableHead>
              <TableHead>Imobiliária</TableHead>
              <TableHead>Tipo</TableHead>
              <TableHead>Quando</TableHead>
              <TableHead>Responsável</TableHead>
              <TableHead>Status</TableHead>
              <TableHead></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7}>Nenhuma atividade neste filtro.</TableCell>
              </TableRow>
            ) : (
              items.map((item) => (
                <TableRow
                  key={item.id}
                  className={cn(item.atrasada && "bg-red-50", item.hoje && !item.atrasada && "bg-amber-50")}
                >
                  <TableCell>{item.titulo}</TableCell>
                  <TableCell>
                    <Link
                      to="/crm-comercial/imobiliarias/$id"
                      params={{ id: item.companyId }}
                      className="text-[#079ED4] hover:underline"
                    >
                      {item.company?.nome ?? "—"}
                    </Link>
                  </TableCell>
                  <TableCell>{item.type?.nome ?? "—"}</TableCell>
                  <TableCell>
                    {item.data.slice(0, 10)} {item.horario}
                    {item.atrasada ? " · atrasada" : item.hoje ? " · hoje" : ""}
                  </TableCell>
                  <TableCell>{item.responsavel?.name ?? "—"}</TableCell>
                  <TableCell>{item.status}</TableCell>
                  <TableCell className="space-x-2">
                    {item.status === "pendente" ? (
                      <>
                        <Button
                          type="button"
                          size="sm"
                          onClick={() =>
                            void concluirAtividade(item.id)
                              .then(() => load(page))
                              .catch((err: unknown) =>
                                toast.error(err instanceof ApiError ? err.message : "Falha ao concluir."),
                              )
                          }
                        >
                          Concluir
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setEditing(item);
                            setOpen(true);
                          }}
                        >
                          Reagendar
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() =>
                            void cancelarAtividade(item.id)
                              .then(() => load(page))
                              .catch((err: unknown) =>
                                toast.error(err instanceof ApiError ? err.message : "Falha ao cancelar."),
                              )
                          }
                        >
                          Cancelar
                        </Button>
                      </>
                    ) : null}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
        <TablePager
          page={page}
          totalPages={Math.max(1, Math.ceil(total / pageSize))}
          total={total}
          onPageChange={setPage}
        />
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editing ? "Reagendar atividade" : "Nova atividade"}</DialogTitle>
          </DialogHeader>
          <form className="space-y-3" onSubmit={onSave}>
            <div>
              <Label>Imobiliária</Label>
              <select name="companyId" className={FILTER_NATIVE} required defaultValue={editing?.companyId ?? ""}>
                <option value="">Selecione</option>
                {empresas.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.nome}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <Label>Tipo</Label>
              <select name="typeId" className={FILTER_NATIVE} required defaultValue={editing?.typeId ?? ""}>
                <option value="">Selecione</option>
                {catalogos?.activityTypes.filter((item) => item.ativo).map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.nome}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <Label>Título</Label>
              <Input name="titulo" required defaultValue={editing?.titulo ?? ""} />
            </div>
            <div>
              <Label>Descrição</Label>
              <Textarea name="descricao" defaultValue={editing?.descricao ?? ""} />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <Label>Data</Label>
                <Input name="data" type="date" required defaultValue={editing?.data.slice(0, 10) ?? ""} />
              </div>
              <div>
                <Label>Horário</Label>
                <Input name="horario" type="time" defaultValue={editing?.horario ?? ""} />
              </div>
            </div>
            <div>
              <Label>Responsável</Label>
              <select name="responsavelId" className={FILTER_NATIVE} defaultValue={editing?.responsavel?.id ?? ""}>
                <option value="">Eu</option>
                {responsaveis.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
              </select>
            </div>
            <Button type="submit">Salvar</Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
