import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Building2, Handshake, Phone, Search, Send, Target } from "lucide-react";
import { PageHeader } from "@/components/app-shell";
import { CrmKpi } from "@/components/crm-comercial-kpi";
import { FILTRO_CAMPO, FiltrosPainel } from "@/components/filtros-painel";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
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
import { FILTER_CONTROL, FILTER_SEARCH_ICON, TABLE_LUX, TABLE_SHELL } from "@/lib/filter-bar";
import { ApiError } from "@/lib/api";
import { fetchMeta, saveMeta, type GoalView } from "@/lib/crm-comercial-api";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_app/crm-comercial/metas")({
  component: Page,
});

function currentPeriod() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

const FIELDS = [
  ["prospectadas", "Imobiliárias prospectadas", Building2, "blue"],
  ["primeirosContatos", "Primeiros contatos", Phone, "teal"],
  ["demonstracoes", "Demonstrações realizadas", Handshake, "violet"],
  ["propostas", "Propostas enviadas", Send, "orange"],
  ["convertidos", "Clientes convertidos", Target, "emerald"],
] as const;

function Page() {
  const [periodo, setPeriodo] = useState(currentPeriod);
  const [q, setQ] = useState("");
  const [foco, setFoco] = useState<(typeof FIELDS)[number][0] | "all">("all");
  const [data, setData] = useState<GoalView | null>(null);
  const [error, setError] = useState("");

  async function load(next = periodo) {
    try {
      setData(await fetchMeta(next));
      setError("");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Não foi possível carregar as metas.");
    }
  }

  useEffect(() => {
    void load(periodo);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [periodo]);

  const rows = useMemo(() => {
    const term = q.trim().toLowerCase();
    return FIELDS.filter(([key, label]) => {
      if (foco !== "all" && key !== foco) return false;
      if (!term) return true;
      return label.toLowerCase().includes(term);
    });
  }, [q, foco]);

  async function onSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    try {
      await saveMeta({
        periodo,
        prospectadas: Number(form.get("prospectadas") || 0),
        primeirosContatos: Number(form.get("primeirosContatos") || 0),
        demonstracoes: Number(form.get("demonstracoes") || 0),
        propostas: Number(form.get("propostas") || 0),
        convertidos: Number(form.get("convertidos") || 0),
      });
      toast.success("Metas salvas.");
      await load(periodo);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Não foi possível salvar as metas.");
    }
  }

  return (
    <div>
      <PageHeader
        title="Metas comerciais"
        description="Meta do período comparada com os registros reais."
      />
      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-5">
        {FIELDS.map(([key, label, Icon, tone]) => (
          <CrmKpi
            key={key}
            label={label}
            value={data?.realizado[key] ?? 0}
            icon={Icon}
            tone={tone}
            active={foco === key}
            onClick={() => setFoco(foco === key ? "all" : key)}
          />
        ))}
      </div>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="relative min-w-55 flex-1">
          <Search className={FILTER_SEARCH_ICON} />
          <Input
            placeholder="Buscar meta..."
            className={cn("pl-9", FILTER_CONTROL)}
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>
        <FiltrosPainel
          kicker="Metas"
          description="Escolha o período das metas."
          confirmLabel="Ver metas"
          activeCount={periodo === currentPeriod() ? 0 : 1}
          onClear={() => setPeriodo(currentPeriod())}
        >
          <div className="space-y-1.5">
            <Label className="text-xs font-medium text-[#5C6B76]">Período</Label>
            <Input
              type="month"
              className={FILTER_CONTROL}
              value={periodo}
              onChange={(e) => setPeriodo(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-medium text-[#5C6B76]">Indicador</Label>
            <Select value={foco} onValueChange={(value) => setFoco(value as typeof foco)}>
              <SelectTrigger className={FILTRO_CAMPO}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos</SelectItem>
                {FIELDS.map(([key, label]) => (
                  <SelectItem key={key} value={key}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </FiltrosPainel>
      </div>
      {error ? <p className="mb-3 text-sm text-destructive">{error}</p> : null}
      {data ? (
        <form key={periodo} onSubmit={onSave}>
          {FIELDS.filter(([key]) => !rows.some(([shown]) => shown === key)).map(([key]) => (
            <input key={key} type="hidden" name={key} value={data.meta[key]} />
          ))}
          <div className={TABLE_SHELL}>
            <Table className={TABLE_LUX}>
              <TableHeader>
                <TableRow>
                  <TableHead>Meta</TableHead>
                  <TableHead>Realizado</TableHead>
                  <TableHead>Meta do período</TableHead>
                  <TableHead>Progresso</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={4}>Nenhuma meta neste filtro.</TableCell>
                  </TableRow>
                ) : (
                  rows.map(([key, label]) => {
                    const meta = data.meta[key];
                    const realizado = data.realizado[key];
                    const pct = meta > 0 ? Math.min(100, Math.round((realizado / meta) * 100)) : 0;
                    return (
                      <TableRow key={key}>
                        <TableCell className="font-medium">{label}</TableCell>
                        <TableCell>{realizado}</TableCell>
                        <TableCell>
                          <Input
                            id={key}
                            name={key}
                            type="number"
                            min={0}
                            className={cn("h-8 w-28", FILTER_CONTROL)}
                            defaultValue={meta}
                          />
                        </TableCell>
                        <TableCell className="min-w-40">
                          <div className="flex items-center gap-2">
                            <Progress value={pct} />
                            <span className="w-10 text-right tabular-nums">{pct}%</span>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </div>
          <div className="mt-4 flex justify-end">
            <Button type="submit" className="rounded-full shadow-md shadow-primary/20">
              Salvar metas
            </Button>
          </div>
        </form>
      ) : (
        <p className="text-sm text-muted-foreground">Carregando metas…</p>
      )}
    </div>
  );
}
