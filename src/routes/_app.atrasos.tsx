import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlarmClockOff,
  CircleCheckBig,
  ListChecks,
  Loader2,
  PauseCircle,
  RefreshCw,
  Search,
  TriangleAlert,
  UserRoundMinus,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/app-shell";
import { CorretoresAtrasosGrid, EquipesReatribuicaoGrid } from "@/components/corretores-atrasos";
import { FinanceKpiCard } from "@/components/finance-kpi-card";
import { SemConexao } from "@/components/sem-conexao";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ApiError } from "@/lib/api";
import { getSession } from "@/lib/auth";
import { fetchEquipes, type Equipe } from "@/lib/equipes-api";
import { fetchCorretoresMonitoramento, fetchIdsLeads } from "@/lib/leads-api";
import { useCatalog } from "@/lib/catalog-store";
import { useLiveLeads } from "@/lib/leads-store";
import {
  etapasDoFunilParaAtraso,
  isStatusAprovadoLead,
  leadSaiDoAtraso,
  slugsSemAtraso,
} from "@/lib/lead-atraso";
import {
  monitoramentoInformaTipo,
  resumoAtrasos,
  somenteLeadsAtrasos,
} from "@/lib/lead-monitoramento";
import type {
  CorretorMonitoramento,
  EquipeReatribuicaoResumo,
} from "@/lib/lead-monitoramento";
import { canViewModule } from "@/lib/permissions";
import {
  FILTER_CONTROL,
  FILTER_SEARCH_ICON,
} from "@/lib/filter-bar";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_app/atrasos")({
  head: () => ({ meta: [{ title: "Atrasos — Zone Connection" }] }),
  component: Page,
});

function recontarAtrasosVisiveis(
  row: CorretorMonitoramento,
  leads: CorretorMonitoramento["leads"],
): CorretorMonitoramento {
  let semMovimentacao = 0;
  let foraDoPrazo = 0;
  let tarefas = 0;
  for (const lead of leads) {
    if (lead.problemas.some((p) => p.tipo === "sem_movimentacao")) {
      semMovimentacao += 1;
    }
    if (lead.problemas.some((p) => p.tipo === "prazo_ultrapassado")) {
      foraDoPrazo += 1;
    }
    tarefas += lead.tarefasAtrasadas?.length ?? 0;
  }
  return {
    ...row,
    leads,
    totalAtrasos: leads.length,
    semMovimentacao,
    foraDoPrazo,
    tarefasAtrasadas: tarefas,
  };
}

function Page() {
  const user = getSession();
  const canView = canViewModule(user, "atrasos");
  const isGerente = user?.role === "gerente";
  const isPlatformAdmin = user?.role === "super_admin";
  const { funnelStages } = useCatalog();
  const { leads: leadsCatalogo } = useLiveLeads();
  const [rows, setRows] = useState<CorretorMonitoramento[]>([]);
  const [equipes, setEquipes] = useState<EquipeReatribuicaoResumo[]>([]);
  const [equipesCadastro, setEquipesCadastro] = useState<Equipe[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [busca, setBusca] = useState("");
  const [filterEquipeId, setFilterEquipeId] = useState("__all__");
  const [filterCorretorId, setFilterCorretorId] = useState("__all__");
  const isAdmin = user?.role === "admin" || user?.role === "analista";
  const showEquipeFiltro = isAdmin && !isPlatformAdmin;

  const load = useCallback(
    async (opts?: { silent?: boolean }) => {
      if (!canView) {
        setLoading(false);
        return;
      }
      if (opts?.silent) setRefreshing(true);
      else setLoading(true);
      try {
        const [data, equipesData] = await Promise.all([
          fetchCorretoresMonitoramento(),
          isPlatformAdmin ? Promise.resolve([] as Equipe[]) : fetchEquipes(),
        ]);
        let corretores = data.corretores ?? [];
        if (!isPlatformAdmin) {
          const idsLeads = monitoramentoInformaTipo(corretores)
            ? undefined
            : await fetchIdsLeads("lead");
          corretores = somenteLeadsAtrasos(corretores, idsLeads);
        }
        setRows(corretores);
        setEquipes(data.equipes ?? []);
        setEquipesCadastro(equipesData);
      } catch (err) {
        toast.error(
          err instanceof ApiError
            ? err.message
            : "Não foi possível carregar os atrasos.",
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [canView, isPlatformAdmin],
  );

  useEffect(() => {
    void load();
  }, [load]);

  const idsPorEquipe = useMemo(() => {
    const map = new Map<string, Set<string>>();
    for (const equipe of equipesCadastro) {
      map.set(
        equipe.id,
        new Set([equipe.gerenteId, ...equipe.membros.map((m) => m.id)]),
      );
    }
    return map;
  }, [equipesCadastro]);

  function corretorDaEquipe(row: CorretorMonitoramento, equipeId: string) {
    if (equipeId === "__all__") return true;
    if (row.equipeId === equipeId) return true;
    return idsPorEquipe.get(equipeId)?.has(row.id) ?? false;
  }

  const etapasAtraso = useMemo(
    () =>
      etapasDoFunilParaAtraso(
        funnelStages.map((stage) => ({
          slug: stage.id,
          label: stage.name,
          papel: stage.papel,
          sortOrder: stage.sortOrder,
        })),
      ),
    [funnelStages],
  );
  const stagesSemAtraso = useMemo(
    () => new Set(slugsSemAtraso(etapasAtraso)),
    [etapasAtraso],
  );
  const idsForaDoAtraso = useMemo(() => {
    const ids = new Set<string>();
    for (const lead of leadsCatalogo) {
      if (
        leadSaiDoAtraso({
          stage: lead.stage,
          etapas: etapasAtraso,
          aprovado: isStatusAprovadoLead(
            lead.documentacaoStatus1,
            lead.analise?.status,
          ),
          temAgendamento: (lead.agendamentos?.length ?? 0) > 0,
        })
      ) {
        ids.add(lead.id);
      }
    }
    return ids;
  }, [leadsCatalogo, etapasAtraso]);

  const rowsSemIsentos = useMemo(() => {
    if (etapasAtraso.length === 0) return rows;
    const filtrados: CorretorMonitoramento[] = [];
    for (const row of rows) {
      const leads = row.leads.filter(
        (lead) =>
          !stagesSemAtraso.has(lead.stage) && !idsForaDoAtraso.has(lead.id),
      );
      if (leads.length === 0 && (row.leadsPerdidosReatribuicao ?? 0) === 0) {
        continue;
      }
      filtrados.push(
        leads.length === row.leads.length
          ? row
          : recontarAtrasosVisiveis(row, leads),
      );
    }
    return filtrados;
  }, [rows, etapasAtraso, stagesSemAtraso, idsForaDoAtraso]);

  const corretoresDaEquipe = useMemo(
    () => rowsSemIsentos.filter((row) => corretorDaEquipe(row, filterEquipeId)),
    [rowsSemIsentos, filterEquipeId, idsPorEquipe],
  );

  /** A busca acha o corretor pelo nome dele ou pelo nome de um lead atrasado. */
  const filtrados = useMemo(() => {
    const termo = busca.trim().toLowerCase();
    return corretoresDaEquipe.filter((row) => {
      if (filterCorretorId !== "__all__" && row.id !== filterCorretorId) {
        return false;
      }
      if (!termo) return true;
      return (
        row.name.toLowerCase().includes(termo) ||
        row.leads.some((lead) => lead.nome.toLowerCase().includes(termo))
      );
    });
  }, [corretoresDaEquipe, filterCorretorId, busca]);

  const equipesFiltradas = useMemo(() => {
    if (filterCorretorId !== "__all__") return [];
    const termo = busca.trim().toLowerCase();
    return equipes.filter((equipe) => {
      if (filterEquipeId !== "__all__" && equipe.id !== filterEquipeId) {
        return false;
      }
      if (!termo) return true;
      return equipe.name.toLowerCase().includes(termo);
    });
  }, [equipes, busca, filterEquipeId, filterCorretorId]);

  const resumo = useMemo(
    () => resumoAtrasos(filtrados, equipesFiltradas),
    [filtrados, equipesFiltradas],
  );
  const corretoresComAtraso = useMemo(
    () =>
      filtrados.filter(
        (row) =>
          row.totalAtrasos > 0 || (row.leadsPerdidosReatribuicao ?? 0) > 0,
      ).length,
    [filtrados],
  );

  if (!canView) {
    return (
      <div>
        <PageHeader
          title="Atrasos"
          description="Leads sem lembrete, sem histórico e sem avanço de etapa."
        />
        <SemConexao
          title="Acesso restrito"
          description="Peça ao administrador para liberar o módulo Atrasos nas permissões do seu usuário."
        />
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        title="Atrasos"
        description={
          isGerente
            ? "Leads da sua equipe sem lembrete, sem histórico e sem avanço de etapa."
            : isPlatformAdmin
              ? "Empresas com leads sem lembrete, sem histórico e sem avanço de etapa."
            : "Leads sem lembrete, sem histórico e sem avanço de etapa, por corretor."
        }
        actions={
          <div className="flex flex-wrap items-end justify-end gap-2">
            {showEquipeFiltro ? (
              <Select
                value={filterEquipeId}
                onValueChange={(v) => {
                  setFilterEquipeId(v);
                  setFilterCorretorId("__all__");
                }}
              >
                <SelectTrigger
                  className={cn("h-9 w-44 bg-background", FILTER_CONTROL)}
                >
                  <SelectValue placeholder="Equipe" />
                </SelectTrigger>
                <SelectContent className="max-h-72">
                  <SelectItem value="__all__">Todas as equipes</SelectItem>
                  {equipesCadastro.map((equipe) => (
                    <SelectItem key={equipe.id} value={equipe.id}>
                      {equipe.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            ) : null}
            {!isPlatformAdmin ? (
              <Select
                value={filterCorretorId}
                onValueChange={setFilterCorretorId}
              >
                <SelectTrigger
                  className={cn("h-9 w-48 bg-background", FILTER_CONTROL)}
                >
                  <SelectValue placeholder="Corretor" />
                </SelectTrigger>
                <SelectContent className="max-h-72">
                  <SelectItem value="__all__">Todos os corretores</SelectItem>
                  {[...corretoresDaEquipe]
                    .sort((a, b) => a.name.localeCompare(b.name))
                    .map((row) => (
                      <SelectItem key={row.id} value={row.id}>
                        {row.name}
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
            ) : null}
            <div className="relative max-w-xs min-w-50 flex-1">
              <Search className={FILTER_SEARCH_ICON} />
              <Input
                placeholder={
                  isPlatformAdmin
                    ? "Buscar empresa..."
                    : "Buscar corretor ou lead..."
                }
                className={cn("h-9 bg-background pl-9", FILTER_CONTROL)}
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
              />
            </div>
            <Button
              variant="outline"
              size="sm"
              className="h-9"
              onClick={() => void load({ silent: true })}
              disabled={refreshing}
            >
              <RefreshCw
                className={`mr-1.5 h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`}
              />
              Atualizar
            </Button>
          </div>
        }
      />

      <section className="grid grid-cols-2 gap-3 xl:grid-cols-3">
        <FinanceKpiCard
          variant="dash"
          label="Leads em atraso"
          value={resumo.leads}
          icon={TriangleAlert}
          tone="rose"
          format="number"
        />
        <FinanceKpiCard
          label="Sem movimentação"
          value={resumo.semMovimentacao}
          icon={PauseCircle}
          tone="orange"
          format="number"
        />
        <FinanceKpiCard
          label="Fora do prazo da etapa"
          value={resumo.foraDoPrazo}
          icon={AlarmClockOff}
          tone="red"
          format="number"
        />
        <FinanceKpiCard
          label="Follow-ups atrasados"
          value={resumo.tarefas}
          icon={ListChecks}
          tone="violet"
          format="number"
        />
        <FinanceKpiCard
          label="Perdidos na reatribuição (corretores)"
          value={resumo.perdidosCorretores}
          icon={UserRoundMinus}
          tone="blue"
          format="number"
        />
        <FinanceKpiCard
          label="Perdidos na reatribuição (equipes)"
          value={resumo.perdidosEquipes}
          icon={Users}
          tone="teal"
          format="number"
        />
      </section>

      <p className="mt-3 text-xs text-muted-foreground">
        {isPlatformAdmin
          ? "Clique na empresa para abrir o funil."
          : `${corretoresComAtraso} corretor${corretoresComAtraso === 1 ? "" : "es"} com pendências · clique no lead para abrir o funil.`}
      </p>

      {loading ? (
        <div className="flex items-center justify-center gap-2 py-16 text-muted-foreground">
          <Loader2 className="h-5 w-5 animate-spin" />
          Carregando atrasos…
        </div>
      ) : rows.length === 0 && equipes.length === 0 ? (
        <Card className="mt-4 flex flex-col items-center gap-2 px-6 py-14 text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
            <CircleCheckBig className="h-6 w-6" />
          </span>
          <p className="text-sm font-semibold">Nenhum atraso no momento</p>
          <p className="max-w-md text-xs text-muted-foreground">
            Todos os leads estão dentro do prazo da etapa, com movimentação
            recente e sem tarefa vencida.
          </p>
        </Card>
      ) : filtrados.length === 0 && equipesFiltradas.length === 0 ? (
        <Card className="mt-4 px-6 py-12 text-center text-sm text-muted-foreground">
          Nenhum corretor, equipe ou lead encontrado para “{busca.trim()}”.
        </Card>
      ) : (
        <>
          {filtrados.length > 0 ? (
            <CorretoresAtrasosGrid
              rows={filtrados}
              leadsVisiveis={5}
              className="mt-4 mb-6 xl:grid-cols-2 2xl:grid-cols-3"
            />
          ) : null}
          {equipesFiltradas.length > 0 ? (
            <section className="mb-6">
              <h2 className="mb-2 text-sm font-semibold">
                Equipes — leads perdidos na reatribuição
              </h2>
              <EquipesReatribuicaoGrid equipes={equipesFiltradas} />
            </section>
          ) : null}
        </>
      )}
    </div>
  );
}
