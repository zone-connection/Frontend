import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { Building2, Flame, PhoneOff, UserRoundX, UserX, CalendarClock, Plus, Search } from "lucide-react";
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
  component: Page,
});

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
      <div className={TABLE_SHELL}>
        <Table className={TABLE_LUX}>
          <TableHeader>
            <TableRow>
              <TableHead>Imobiliária</TableHead>
              <TableHead>Cidade</TableHead>
              <TableHead>Sistema</TableHead>
              <TableHead>Potencial</TableHead>
              <TableHead>Etapa</TableHead>
              <TableHead>Decisor</TableHead>
              <TableHead>Próxima ação</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={7}>Carregando…</TableCell>
              </TableRow>
            ) : items.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7}>Nenhuma imobiliária cadastrada.</TableCell>
              </TableRow>
            ) : (
              items.map((item) => (
                <TableRow key={item.id}>
                  <TableCell>
                    <Link
                      to="/crm-comercial/imobiliarias/$id"
                      params={{ id: item.id }}
                      className="font-medium text-[#079ED4] hover:underline"
                    >
                      {item.nome}
                    </Link>
                  </TableCell>
                  <TableCell>
                    {[item.cidade, item.estado].filter(Boolean).join("/") || "—"}
                  </TableCell>
                  <TableCell>{item.sistemaAtual || "—"}</TableCell>
                  <TableCell>{POTENCIAL_LABEL[item.potencial]}</TableCell>
                  <TableCell>{item.oportunidade?.stage.nome ?? "—"}</TableCell>
                  <TableCell>{item.temDecisor ? "Identificado" : "Não identificado"}</TableCell>
                  <TableCell>
                    {item.proximaAtividade
                      ? item.proximaAtividade.titulo
                      : item.oportunidade?.semProximaAcao || "—"}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
        <TablePager page={page} totalPages={totalPages} total={total} onPageChange={setPage} />
      </div>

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
