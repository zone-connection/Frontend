import { createFileRoute, Outlet, useNavigate, useRouterState } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { Building2, Flame, PhoneOff, UserRoundX, UserX, CalendarClock, Plus, Search } from "lucide-react";
import { PageHeader } from "@/components/app-shell";
import { CrmKpi } from "@/components/crm-comercial-kpi";
import { FILTRO_CAMPO, FiltrosPainel } from "@/components/filtros-painel";
import { lostLeadAvatarClass } from "@/components/lost-leads-lux";
import { SkeletonTableRows } from "@/components/skeletons";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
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
import { funnelStageHeaderClass, funnelStageHeaderStyle, STATUS_CHIP_CLASS } from "@/lib/catalog-colors";
import { FILTER_CONTROL, FILTER_NATIVE, FILTER_SEARCH_ICON, TABLE_LUX, TABLE_SHELL } from "@/lib/filter-bar";
import { prioridadeBadgeClass } from "@/lib/crm-types";
import { ApiError } from "@/lib/api";
import {
  createEmpresa,
  fetchCatalogos,
  fetchEmpresas,
  fetchEmpresasResumo,
  fetchResponsaveis,
  POTENCIAL_LABEL,
  type Catalogos,
  type CompanyListItem,
  type EmpresasResumo,
  type Potencial,
  type Responsavel,
} from "@/lib/crm-comercial-api";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_app/crm-comercial/imobiliarias")({
  component: ImobiliariasRoute,
});

function ImobiliariasRoute() {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  if (pathname !== "/crm-comercial/imobiliarias" && pathname !== "/crm-comercial/imobiliarias/") {
    return <Outlet />;
  }
  return <Page />;
}

const emptyForm = {
  nome: "",
  cnpj: "",
  cidade: "",
  estado: "",
  site: "",
  instagram: "",
  qtdCorretores: "",
  sistemaAtual: "",
  sourceId: "",
  potencial: "medio" as Potencial,
  interesse: "medio" as Potencial,
  observacoes: "",
  responsavelId: "",
};

function Page() {
  const navigate = useNavigate();
  const [items, setItems] = useState<CompanyListItem[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [q, setQ] = useState("");
  const [potencial, setPotencial] = useState("all");
  const [interesse, setInteresse] = useState("all");
  const [sourceId, setSourceId] = useState("all");
  const [stageId, setStageId] = useState("all");
  const [recorte, setRecorte] = useState<"all" | "semDecisor" | "semProxima" | "naoContatadas" | "semRetorno">("all");
  const [sort, setSort] = useState("potencial");
  const [resumo, setResumo] = useState<EmpresasResumo | null>(null);
  const [catalogos, setCatalogos] = useState<Catalogos | null>(null);
  const [responsaveis, setResponsaveis] = useState<Responsavel[]>([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const pageSize = 20;

  async function load(nextPage = page) {
    setLoading(true);
    try {
      const result = await fetchEmpresas({
        q,
        potencial: potencial === "all" ? undefined : potencial,
        interesse: interesse === "all" ? undefined : interesse,
        sourceId: sourceId === "all" ? undefined : sourceId,
        stageId:
          recorte === "naoContatadas"
            ? catalogos?.stages.find((item) => item.slug === "nao-contatado")?.id
            : stageId === "all"
              ? undefined
              : stageId,
        semDecisor: recorte === "semDecisor" ? "true" : undefined,
        semProxima: recorte === "semProxima" ? "true" : undefined,
        semRetorno: recorte === "semRetorno" ? "true" : undefined,
        sort,
        page: nextPage,
        pageSize,
      });
      setItems(result.items);
      setTotal(result.total);
      setError("");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Não foi possível carregar as imobiliárias.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void fetchCatalogos().then(setCatalogos).catch(() => undefined);
    void fetchResponsaveis().then(setResponsaveis).catch(() => undefined);
    void fetchEmpresasResumo().then(setResumo).catch(() => undefined);
  }, []);

  useEffect(() => {
    void load(page);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, potencial, interesse, sourceId, stageId, recorte, sort, q, catalogos]);

  async function onCreate(event: FormEvent) {
    event.preventDefault();
    try {
      await createEmpresa({
        ...form,
        qtdCorretores: form.qtdCorretores ? Number(form.qtdCorretores) : null,
        sourceId: form.sourceId || null,
        responsavelId: form.responsavelId || null,
      });
      toast.success("Imobiliária cadastrada.");
      setOpen(false);
      setForm(emptyForm);
      setPage(1);
      void fetchEmpresasResumo().then(setResumo).catch(() => undefined);
      await load(1);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Não foi possível cadastrar.");
    }
  }

  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  return (
    <div className="space-y-4">
      <PageHeader
        title="Imobiliárias"
        description="Cadastro das imobiliárias prospectadas pela Zone Connection."
        actions={
          <Button type="button" className="rounded-full shadow-md shadow-primary/20" onClick={() => setOpen(true)}>
            <Plus className="mr-1 h-4 w-4" />
            Nova imobiliária
          </Button>
        }
      />
      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-6">
        <CrmKpi label="Cadastradas" value={resumo?.total ?? 0} icon={Building2} tone="blue" active={recorte === "all" && potencial === "all"} onClick={() => { setRecorte("all"); setPotencial("all"); setPage(1); }} />
        <CrmKpi label="Potencial alto" value={resumo?.potencialAlto ?? 0} icon={Flame} tone="rose" active={potencial === "alto"} onClick={() => { setRecorte("all"); setPotencial(potencial === "alto" ? "all" : "alto"); setPage(1); }} />
        <CrmKpi label="Não contatadas" value={resumo?.naoContatadas ?? 0} icon={PhoneOff} tone="blue-3" active={recorte === "naoContatadas"} onClick={() => { setPotencial("all"); setRecorte(recorte === "naoContatadas" ? "all" : "naoContatadas"); setPage(1); }} />
        <CrmKpi label="Sem decisor" value={resumo?.semDecisor ?? 0} icon={UserRoundX} tone="violet" active={recorte === "semDecisor"} onClick={() => { setPotencial("all"); setRecorte(recorte === "semDecisor" ? "all" : "semDecisor"); setPage(1); }} />
        <CrmKpi label="Sem próxima ação" value={resumo?.semProxima ?? 0} icon={CalendarClock} tone="orange" active={recorte === "semProxima"} onClick={() => { setPotencial("all"); setRecorte(recorte === "semProxima" ? "all" : "semProxima"); setPage(1); }} />
        <CrmKpi label="Sem retorno" value={resumo?.semRetorno ?? 0} icon={UserX} tone="red" active={recorte === "semRetorno"} onClick={() => { setPotencial("all"); setRecorte(recorte === "semRetorno" ? "all" : "semRetorno"); setPage(1); }} />
      </div>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="relative min-w-55 flex-1">
          <Search className={FILTER_SEARCH_ICON} />
          <Input
            placeholder="Buscar por nome, cidade, CNPJ ou sistema..."
            className={cn("pl-9", FILTER_CONTROL)}
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setPage(1);
            }}
          />
        </div>
        <Select value={sort} onValueChange={(value) => { setSort(value); setPage(1); }}>
          <SelectTrigger className={cn("h-9 w-52", FILTER_CONTROL)}>
            <SelectValue placeholder="Ordenar" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="potencial">Potencial</SelectItem>
            <SelectItem value="nome">Nome</SelectItem>
            <SelectItem value="createdAt">Mais recentes</SelectItem>
          </SelectContent>
        </Select>
        <FiltrosPainel
          kicker="Imobiliárias"
          description="Escolha o recorte da prospecção."
          confirmLabel="Ver imobiliárias"
          activeCount={[potencial !== "all", interesse !== "all", sourceId !== "all", stageId !== "all"].filter(Boolean).length}
          onClear={() => {
            setPotencial("all");
            setInteresse("all");
            setSourceId("all");
            setStageId("all");
            setPage(1);
          }}
        >
          <FiltroSelect label="Potencial" value={potencial} onChange={setPotencial} options={[["all", "Todos"], ["alto", "Alto"], ["medio", "Médio"], ["baixo", "Baixo"]]} />
          <FiltroSelect label="Interesse" value={interesse} onChange={setInteresse} options={[["all", "Todos"], ["alto", "Alto"], ["medio", "Médio"], ["baixo", "Baixo"]]} />
          <FiltroSelect label="Origem" value={sourceId} onChange={setSourceId} options={[["all", "Todas"], ...(catalogos?.sources ?? []).map((item) => [item.id, item.nome] as [string, string])]} />
          <FiltroSelect label="Etapa" value={stageId} onChange={(value) => { setStageId(value); setRecorte("all"); }} options={[["all", "Todas"], ...(catalogos?.stages ?? []).map((item) => [item.id, item.nome] as [string, string])]} />
        </FiltrosPainel>
      </div>
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
      <Card className={cn("min-w-0", TABLE_SHELL)}>
        <Table
          containerClassName="overflow-x-auto overflow-y-hidden overscroll-x-contain"
          className={cn("w-full min-w-208 table-fixed", TABLE_LUX)}
        >
          <TableHeader>
            <TableRow>
              <TableHead className="w-[28%]">Imobiliária</TableHead>
              <TableHead className="w-[14%]">Cidade</TableHead>
              <TableHead className="w-[14%]">Sistema</TableHead>
              <TableHead className="w-24">Potencial</TableHead>
              <TableHead className="w-40">Etapa</TableHead>
              <TableHead className="w-36">Decisor</TableHead>
              <TableHead>Próxima ação</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading && items.length === 0 ? (
              <SkeletonTableRows rows={8} cols={7} />
            ) : items.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="h-24 text-center text-sm text-muted-foreground">
                  Nenhuma imobiliária encontrada com esses filtros.
                </TableCell>
              </TableRow>
            ) : (
              items.map((item) => {
                const cidade = [item.cidade, item.estado].filter(Boolean).join("/");
                const proxima = item.proximaAtividade?.titulo || item.oportunidade?.semProximaAcao || "";
                const stage = item.oportunidade?.stage;
                return (
                  <TableRow
                    key={item.id}
                    className="group cursor-pointer hover:bg-muted/40"
                    onClick={() =>
                      void navigate({
                        to: "/crm-comercial/imobiliarias/$id",
                        params: { id: item.id },
                      })
                    }
                  >
                    <TableCell>
                      <div className="flex min-w-0 items-center gap-2">
                        <Avatar className="h-8 w-8">
                          <AvatarFallback
                            className={cn("text-[10px] text-white", lostLeadAvatarClass(item.nome))}
                          >
                            {item.nome
                              .split(" ")
                              .map((part) => part[0])
                              .slice(0, 2)
                              .join("")}
                          </AvatarFallback>
                        </Avatar>
                        <div className="min-w-0">
                          <div className="table-person-name truncate text-sm leading-snug">{item.nome}</div>
                          <div className="truncate text-[10px] text-muted-foreground">
                            {item.cnpj || item.source?.nome || "Sem CNPJ"}
                          </div>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="truncate text-sm">
                      {cidade || <span className="text-muted-foreground">—</span>}
                    </TableCell>
                    <TableCell className="truncate" title={item.sistemaAtual || undefined}>
                      {item.sistemaAtual ? (
                        <span
                          className={cn(
                            "inline-flex max-w-36 items-center rounded-full px-2.5 py-1 text-[11px] font-semibold",
                            sistemaChipClass(item.sistemaAtual),
                          )}
                        >
                          <span className="truncate">{item.sistemaAtual}</span>
                        </span>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <Badge
                        className={cn(
                          prioridadeBadgeClass(potencialPrioridade(item.potencial)),
                          "h-6! w-auto! max-w-36 justify-center rounded-full px-2.5",
                        )}
                      >
                        {POTENCIAL_LABEL[item.potencial]}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {stage ? (
                        <Badge
                          className={cn(
                            funnelStageHeaderClass(stage.cor),
                            "h-6! w-auto! max-w-36 justify-center rounded-full border-transparent px-2.5 text-white shadow-none hover:brightness-110",
                          )}
                          style={funnelStageHeaderStyle(stage.cor)}
                          title={stage.nome}
                        >
                          {stage.nome}
                        </Badge>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant="outline"
                        className={cn(
                          STATUS_CHIP_CLASS,
                          "h-6! w-auto! max-w-40 justify-center rounded-full px-2.5",
                          item.temDecisor
                            ? "border-transparent bg-emerald-100 text-emerald-800 hover:bg-emerald-100"
                            : "border-transparent bg-slate-100 text-slate-600 hover:bg-slate-100",
                        )}
                      >
                        {item.temDecisor ? "Identificado" : "Não identificado"}
                      </Badge>
                    </TableCell>
                    <TableCell className="truncate text-sm" title={proxima || undefined}>
                      {proxima || <span className="text-muted-foreground">—</span>}
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
        <TablePager page={page} totalPages={totalPages} total={total} onPageChange={setPage} />
      </Card>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Nova imobiliária</DialogTitle>
          </DialogHeader>
          <form className="grid gap-3 sm:grid-cols-2" onSubmit={onCreate}>
            <Field label="Nome" value={form.nome} onChange={(nome) => setForm({ ...form, nome })} required />
            <Field label="CNPJ" value={form.cnpj} onChange={(cnpj) => setForm({ ...form, cnpj })} />
            <Field label="Cidade" value={form.cidade} onChange={(cidade) => setForm({ ...form, cidade })} />
            <Field label="Estado" value={form.estado} onChange={(estado) => setForm({ ...form, estado })} />
            <Field label="Site" value={form.site} onChange={(site) => setForm({ ...form, site })} />
            <Field label="Instagram" value={form.instagram} onChange={(instagram) => setForm({ ...form, instagram })} />
            <Field
              label="Corretores"
              value={form.qtdCorretores}
              onChange={(qtdCorretores) => setForm({ ...form, qtdCorretores })}
            />
            <Field
              label="Sistema atual"
              value={form.sistemaAtual}
              onChange={(sistemaAtual) => setForm({ ...form, sistemaAtual })}
            />
            <div>
              <Label>Origem</Label>
              <select
                className={FILTER_NATIVE}
                value={form.sourceId}
                onChange={(e) => setForm({ ...form, sourceId: e.target.value })}
              >
                <option value="">Sem origem</option>
                {catalogos?.sources.filter((item) => item.ativo).map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.nome}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <Label>Responsável</Label>
              <select
                className={FILTER_NATIVE}
                value={form.responsavelId}
                onChange={(e) => setForm({ ...form, responsavelId: e.target.value })}
              >
                <option value="">Eu</option>
                {responsaveis.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <Label>Potencial</Label>
              <select
                className={FILTER_NATIVE}
                value={form.potencial}
                onChange={(e) => setForm({ ...form, potencial: e.target.value as Potencial })}
              >
                <option value="baixo">Baixo</option>
                <option value="medio">Médio</option>
                <option value="alto">Alto</option>
              </select>
            </div>
            <div>
              <Label>Interesse</Label>
              <select
                className={FILTER_NATIVE}
                value={form.interesse}
                onChange={(e) => setForm({ ...form, interesse: e.target.value as Potencial })}
              >
                <option value="baixo">Baixo</option>
                <option value="medio">Médio</option>
                <option value="alto">Alto</option>
              </select>
            </div>
            <div className="sm:col-span-2">
              <Label>Observações</Label>
              <Textarea
                value={form.observacoes}
                onChange={(e) => setForm({ ...form, observacoes: e.target.value })}
              />
            </div>
            <div className="sm:col-span-2 flex justify-end">
              <Button type="submit">Salvar</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

const SISTEMA_CHIP = [
  "bg-[#F04464] text-white",
  "bg-[#12B76A] text-white",
  "bg-[#F79009] text-white",
  "bg-[#2E90FA] text-white",
  "bg-[#875BF7] text-white",
  "bg-[#EE46BC] text-white",
  "bg-[#0E9384] text-white",
  "bg-[#EF6820] text-white",
];

function sistemaChipClass(sistema: string) {
  let n = 0;
  for (const ch of sistema) n = (n + ch.charCodeAt(0)) % SISTEMA_CHIP.length;
  return SISTEMA_CHIP[n];
}

function potencialPrioridade(potencial: Potencial) {
  if (potencial === "alto") return "Alta" as const;
  if (potencial === "medio") return "Média" as const;
  return "Baixa" as const;
}

function FiltroSelect({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: [string, string][];
}) {
  return (
    <div className="space-y-1.5">
      <Label className="text-xs font-medium text-[#5C6B76]">{label}</Label>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger className={FILTRO_CAMPO}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {options.map(([id, nome]) => (
            <SelectItem key={id} value={id}>
              {nome}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  required,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  required?: boolean;
}) {
  return (
    <div>
      <Label>{label}</Label>
      <Input value={value} required={required} onChange={(e) => onChange(e.target.value)} />
    </div>
  );
}
