import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  CalendarDays,
  CalendarOff,
  Check,
  Clock,
  UserCheck,
  UserX,
  ChevronLeft,
  ChevronRight,
  ChevronsUpDown,
  FileDown,
  Info,
  Loader2,
  Plus,
  Settings2,
  TriangleAlert,
  TrendingDown,
  TrendingUp,
  UserRound,
  Users,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { SemConexao } from "@/components/sem-conexao";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { ApiError } from "@/lib/api";
import { getSession } from "@/lib/auth";
import { canViewModule } from "@/lib/permissions";
import {
  createPresencaTipo,
  deletePresencaTipo,
  fetchPresencaMes,
  updatePresencaTipo,
  upsertPresencaLancamento,
  type PresencaCelula,
  type PresencaMes,
  type PresencaNatureza,
  type PresencaTipo,
} from "@/lib/presenca-api";
import {
  applyPresencaFiltros,
  avatarTone,
  labelDiaPicoPresentes,
  labelPresencaFiltros,
  monthRangeLabel,
  picoPresentesMes,
  PRESENCA_FILTRO_NATUREZA,
  PRESENCA_ROLE_LABEL,
  presencaInitials,
  weekdayLabel,
  type PresencaFiltroNatureza,
  type PresencaRankItem,
} from "@/lib/presenca-filter";
import { downloadPresencaPdf } from "@/lib/presenca-pdf";
import { useTenantTheme } from "@/lib/tenant-theme";
import { catalogColorName } from "@/lib/catalog-colors";
import { cn } from "@/lib/utils";
import { FiltroSelectNativo } from "@/components/filtros-painel";
import { BRAND_GRADIENT_BTN, BRAND_GRADIENT_STYLE } from "@/lib/brand-gradient";
import {
  FILTER_BAR_SHELL,
  FILTER_CLEAR_BTN,
  FILTER_VISTA_BTN,
  FILTER_VISTA_BTN_ACTIVE,
  FILTER_VISTA_WRAP,
} from "@/lib/filter-bar";
import { SOFT_BTN, SOFT_BTN_ACTIVE } from "@/lib/soft-btn";

export const Route = createFileRoute("/_app/presenca")({
  head: () => ({ meta: [{ title: "Presença — Zone Connection" }] }),
  component: Page,
});

const NATUREZAS: { id: PresencaNatureza; label: string }[] = [
  { id: "presente", label: "Presença" },
  { id: "meio_periodo", label: "Meio período" },
  { id: "falta", label: "Falta" },
  { id: "falta_justificada", label: "Falta justificada" },
];

const ROLE_OPTS = [
  { id: "corretor", label: "Corretor" },
  { id: "treinee", label: "Trainee" },
  { id: "gerente", label: "Gerente" },
  { id: "admin", label: "Admin" },
  { id: "assistente", label: "Assistente" },
  { id: "analista", label: "Analista" },
  { id: "financeiro", label: "Financeiro" },
];

const MESES = [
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
];

function weekday(iso: string) {
  return weekdayLabel(iso);
}

function tiposParaRole(tipos: PresencaTipo[], role: string) {
  return tipos.filter(
    (t) => t.ativo && (t.roles.length === 0 || t.roles.includes(role)),
  );
}

function fmt2(n: number) {
  return n.toLocaleString("pt-BR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function signedDelta(n: number) {
  if (Math.abs(n) < 0.005) return "0";
  return `${n > 0 ? "+" : ""}${n.toLocaleString("pt-BR", {
    maximumFractionDigits: 2,
  })}`;
}

function deltaClass(n: number, invert = false) {
  if (Math.abs(n) < 0.005) return "text-muted-foreground";
  const good = invert ? n < 0 : n > 0;
  return good ? "text-emerald-600" : "text-rose-600";
}

function Page() {
  const user = getSession();
  const { tenant, logoUrl, brandName } = useTenantTheme();
  const canView = canViewModule(user, "presenca");
  const now = new Date();
  const [ano, setAno] = useState(now.getFullYear());
  const [mes, setMes] = useState(now.getMonth() + 1);
  const [data, setData] = useState<PresencaMes | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState<string | null>(null);
  const [offline, setOffline] = useState(false);
  const [tiposOpen, setTiposOpen] = useState(false);
  const [userIds, setUserIds] = useState<string[]>([]);
  const [equipeFiltro, setEquipeFiltro] = useState("todas");
  const [naturezaFiltro, setNaturezaFiltro] =
    useState<PresencaFiltroNatureza>("todos");
  const [userPickerOpen, setUserPickerOpen] = useState(false);

  const load = useCallback(async () => {
    if (!canView) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const mesData = await fetchPresencaMes(ano, mes);
      setData({
        ...mesData,
        comparativoUsuarios: mesData.comparativoUsuarios ?? [],
      });
      setOffline(false);
    } catch (err) {
      if (err instanceof ApiError && err.status === 0) setOffline(true);
      else toast.error(err instanceof Error ? err.message : "Falha ao carregar");
    } finally {
      setLoading(false);
    }
  }, [ano, mes, canView]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (!data) return;
    const valid = new Set(data.usuarios.map((u) => u.userId));
    setUserIds((prev) => {
      const next = prev.filter((id) => valid.has(id));
      return next.length === prev.length ? prev : next;
    });
  }, [data]);

  const shift = (delta: number) => {
    const d = new Date(ano, mes - 1 + delta, 1);
    setAno(d.getFullYear());
    setMes(d.getMonth() + 1);
  };

  const onPickTipo = async (
    userId: string,
    day: string,
    tipoId: string | null,
  ) => {
    if (!data?.podeEditar) return;
    const key = `${userId}|${day}`;
    setSaving(key);
    try {
      await upsertPresencaLancamento({ userId, data: day, tipoId });
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Não foi possível salvar");
    } finally {
      setSaving(null);
    }
  };

  const equipes = useMemo(() => {
    const names = new Set<string>();
    for (const usuario of data?.usuarios ?? []) {
      if (usuario.equipe) names.add(usuario.equipe);
    }
    return [...names].sort((a, b) => a.localeCompare(b, "pt-BR"));
  }, [data]);

  const view = useMemo(
    () =>
      data
        ? applyPresencaFiltros(
            data,
            userIds,
            naturezaFiltro,
            equipeFiltro === "todas" ? [] : [equipeFiltro],
          )
        : null,
    [data, userIds, naturezaFiltro, equipeFiltro],
  );

  const rankings = useMemo(() => {
    const usuarios = view?.usuarios ?? [];
    const tipos = (view?.tipos ?? []).filter((tipo) => tipo.ativo);
    const usos = new Map<string, number>();
    for (const usuario of usuarios) {
      for (const cell of Object.values(usuario.dias)) {
        if (!cell?.tipoId) continue;
        usos.set(cell.tipoId, (usos.get(cell.tipoId) ?? 0) + 1);
      }
    }
    const porUso = [...usos.entries()]
      .sort((a, b) => b[1] - a[1])
      .map(([id]) => tipos.find((tipo) => tipo.id === id))
      .filter((tipo): tipo is PresencaTipo => Boolean(tipo));
    const escolhidos = (porUso.length > 0 ? porUso : tipos).slice(0, 3);
    return escolhidos.map((tipo) => ({
      tipo,
      items: usuarios
        .map((usuario) => ({
          userId: usuario.userId,
          nome: usuario.nome,
          valor: Object.values(usuario.dias).filter(
            (cell) => cell?.tipoId === tipo.id,
          ).length,
        }))
        .filter((pessoa) => pessoa.valor > 0)
        .sort(
          (a, b) => b.valor - a.valor || a.nome.localeCompare(b.nome, "pt-BR"),
        )
        .slice(0, 4),
    }));
  }, [view]);

  const filtroLabel = data
    ? labelPresencaFiltros(data, userIds, naturezaFiltro)
    : "Equipe completa";

  const toggleUser = (id: string) => {
    setUserIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  const exportPdf = () => {
    if (!view) return;
    void downloadPresencaPdf(view, {
      logoUrl,
      companyName: brandName || tenant?.name,
      primaryColor: tenant?.primaryColor,
      filtroLabel,
    }).catch((err) =>
      toast.error(
        err instanceof Error ? err.message : "Não foi possível gerar o PDF.",
      ),
    );
  };

  const pico = picoPresentesMes(view?.resumo.porDia ?? []);

  const totalFaltas = (view?.comparativoUsuarios ?? []).reduce(
    (s, c) => s + c.atual.faltas,
    0,
  );
  const totalFaltasAnt = (view?.comparativoUsuarios ?? []).reduce(
    (s, c) => s + c.anterior.faltas,
    0,
  );

  if (!canView) {
    return (
      <div className="p-6 text-sm text-muted-foreground">
        Você não tem acesso a Presença.
      </div>
    );
  }

  if (offline) return <SemConexao onRetry={() => void load()} />;

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-primary">
            Relatório de frequência
          </p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-foreground">
            {MESES[mes - 1]} {ano}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Acompanhe a frequência da sua equipe de forma prática e organizada.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" variant="outline" size="icon" className={SOFT_BTN} onClick={() => shift(-1)}>
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <div className="flex h-9 items-center gap-2 rounded-lg border border-[#E2E8EC] bg-white px-3 text-[13px] font-medium text-[#0B3148] dark:border-white/15 dark:bg-[#1c2430] dark:text-[#f8fafc]">
            <CalendarDays className="h-4 w-4 text-[#079ED4]" />
            {view ? monthRangeLabel(view.dias) : "Período"}
          </div>
          <Button type="button" variant="outline" size="icon" className={SOFT_BTN} onClick={() => shift(1)}>
            <ChevronRight className="h-4 w-4" />
          </Button>
          <Button
            type="button"
            className={BRAND_GRADIENT_BTN}
            style={BRAND_GRADIENT_STYLE}
            onClick={exportPdf}
            disabled={!view}
          >
            <FileDown className="mr-1.5 h-4 w-4" />
            Gerar relatório
          </Button>
          {data?.podeTipos ? (
            <Button type="button" variant="outline" className={SOFT_BTN} onClick={() => setTiposOpen(true)}>
              <Settings2 className="mr-1.5 h-4 w-4" />
              Tipos
            </Button>
          ) : null}
        </div>
      </div>

      <div className={FILTER_BAR_SHELL}>
        <Popover open={userPickerOpen} onOpenChange={setUserPickerOpen}>
          <PopoverTrigger asChild>
            <Button
              type="button"
              variant="outline"
              role="combobox"
              className={cn(
                "min-w-[180px] justify-between",
                userIds.length > 0 ? SOFT_BTN_ACTIVE : SOFT_BTN,
              )}
            >
              <span className="flex min-w-0 items-center gap-2">
                <UserRound className="size-3.5 shrink-0 text-primary" />
                <span className="truncate">
                  {userIds.length === 0
                    ? "Todas as pessoas"
                    : userIds.length === 1
                      ? (data?.usuarios.find((u) => u.userId === userIds[0])
                          ?.nome ?? "1 pessoa")
                      : `${userIds.length} pessoas`}
                </span>
              </span>
              <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-72 p-0" align="start">
            <Command>
              <CommandInput placeholder="Pesquisar pessoa…" />
              <CommandList className="max-h-72">
                <CommandEmpty>Nenhuma pessoa encontrada.</CommandEmpty>
                <CommandGroup>
                  <CommandItem
                    value="todas as pessoas"
                    onSelect={() => setUserIds([])}
                  >
                    <Check
                      className={cn(
                        "mr-2 h-4 w-4",
                        userIds.length === 0 ? "opacity-100" : "opacity-0",
                      )}
                    />
                    Todas as pessoas
                  </CommandItem>
                  {(data?.usuarios ?? [])
                    .filter((u) =>
                      equipeFiltro === "todas"
                        ? true
                        : equipeFiltro === ""
                          ? !u.equipe
                          : u.equipe === equipeFiltro,
                    )
                    .map((u) => (
                    <CommandItem
                      key={u.userId}
                      value={`${u.nome} ${u.userId}`}
                      onSelect={() => toggleUser(u.userId)}
                    >
                      <Check
                        className={cn(
                          "mr-2 h-4 w-4",
                          userIds.includes(u.userId)
                            ? "opacity-100"
                            : "opacity-0",
                        )}
                      />
                      <span className="min-w-0 truncate">{u.nome}</span>
                      <span className="ml-auto text-[10px] text-muted-foreground">
                        {u.equipe ?? u.role}
                      </span>
                    </CommandItem>
                  ))}
                </CommandGroup>
              </CommandList>
            </Command>
          </PopoverContent>
        </Popover>
        <FiltroSelectNativo
          aria-label="Equipe"
          value={equipeFiltro}
          onChange={(e) => setEquipeFiltro(e.target.value)}
        >
          <option value="todas">Todas as equipes</option>
          {equipes.map((nome) => (
            <option key={nome} value={nome}>
              {nome}
            </option>
          ))}
          {(data?.usuarios ?? []).some((usuario) => !usuario.equipe) ? (
            <option value="">Sem equipe</option>
          ) : null}
        </FiltroSelectNativo>
        <div className={FILTER_VISTA_WRAP}>
          {PRESENCA_FILTRO_NATUREZA.map((opt) => (
            <Button
              key={opt.id}
              type="button"
              size="sm"
              variant="ghost"
              className={cn(
                FILTER_VISTA_BTN,
                naturezaFiltro === opt.id && FILTER_VISTA_BTN_ACTIVE,
              )}
              onClick={() => setNaturezaFiltro(opt.id)}
            >
              {opt.label}
            </Button>
          ))}
        </div>
        {userIds.length > 0 || naturezaFiltro !== "todos" || equipeFiltro !== "todas" ? (
          <Button
            type="button"
            size="sm"
            variant="ghost"
            className={FILTER_CLEAR_BTN}
            onClick={() => {
              setUserIds([]);
              setNaturezaFiltro("todos");
              setEquipeFiltro("todas");
            }}
          >
            <X className="mr-1 h-3 w-3" />
            Limpar filtros
          </Button>
        ) : null}
      </div>
      {userIds.length > 0 ? (
        <div className="flex flex-wrap gap-1.5">
          {userIds.map((id) => {
            const u = data?.usuarios.find((x) => x.userId === id);
            if (!u) return null;
            return (
              <Badge
                key={id}
                variant="secondary"
                className="cursor-pointer gap-1 font-normal"
                onClick={() => toggleUser(id)}
              >
                {u.nome}
                <X className="h-3 w-3" />
              </Badge>
            );
          })}
        </div>
      ) : null}

      {view ? (
        <div className="grid gap-3 md:grid-cols-3">
          {rankings.map(({ tipo, items }) => (
            <RankCard
              key={tipo.id}
              title={tipo.nome}
              hint={`${tipo.sigla} · dias com este marcador`}
              items={items}
              empty={`Ninguém com ${tipo.nome.toLowerCase()} neste período.`}
              tone={
                tipo.natureza === "falta" || tipo.natureza === "falta_justificada"
                  ? "rose"
                  : tipo.natureza === "meio_periodo"
                    ? "amber"
                    : "emerald"
              }
              icon={
                tipo.natureza === "falta" || tipo.natureza === "falta_justificada"
                  ? UserX
                  : tipo.natureza === "meio_periodo"
                    ? Clock
                    : UserCheck
              }
            />
          ))}
        </div>
      ) : null}

      {loading && !data ? (
        <div className="flex justify-center py-16">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      ) : view ? (
        <>
          <Card className="overflow-hidden rounded-3xl border bg-card p-0 shadow-sm">
            <div className="overflow-auto">
              <table className="min-w-max text-xs">
                <thead>
                  <tr>
                    <th className="sticky left-0 z-10 bg-card px-4 py-3 text-left text-[11px] font-semibold text-muted-foreground min-w-[220px]">
                      Colaborador
                    </th>
                    <th className="px-3 py-3 text-left text-[11px] font-semibold text-muted-foreground min-w-[88px]">
                      Função
                    </th>
                    {view.dias.map((d) => (
                      <th key={d} className="px-1 py-3 text-center w-8">
                        <div className="text-[9px] font-medium text-muted-foreground">
                          {weekday(d)}
                        </div>
                        <div className="text-[11px] font-semibold text-muted-foreground">
                          {String(Number(d.slice(8))).padStart(2, "0")}
                        </div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {view.usuarios.length === 0 ? (
                    <tr>
                      <td
                        className="px-4 py-10 text-center text-muted-foreground"
                        colSpan={view.dias.length + 2}
                      >
                        Nenhuma pessoa neste recorte. Ajuste os filtros.
                      </td>
                    </tr>
                  ) : (
                    view.usuarios.map((u) => (
                      <tr key={u.userId} className="border-t border-border">
                        <td className="sticky left-0 z-10 bg-card px-4 py-2.5">
                          <div className="flex items-center gap-2.5">
                            <span
                              className="flex size-8 shrink-0 items-center justify-center rounded-full text-[10px] font-bold text-white"
                              style={{ backgroundColor: avatarTone(u.userId) }}
                            >
                              {presencaInitials(u.nome) || "?"}
                            </span>
                            <div className="min-w-0">
                              <div className="truncate font-semibold text-foreground">
                                {u.nome}
                              </div>
                              {u.equipe ? (
                                <div className="truncate text-[10px] text-primary">
                                  {u.equipe}
                                </div>
                              ) : null}
                            </div>
                          </div>
                        </td>
                        <td className="px-3 py-2.5 text-muted-foreground">
                          {PRESENCA_ROLE_LABEL[u.role] ?? u.role}
                        </td>
                        {view.dias.map((d) => {
                          const cell = u.dias[d];
                          const busy = saving === `${u.userId}|${d}`;
                          return (
                            <td key={d} className="p-0.5">
                              <PresencaDiaBotao
                                cell={cell}
                                tipos={tiposParaRole(view.tipos, u.role)}
                                podeEditar={view.podeEditar}
                                busy={busy}
                                onPick={(tipoId) =>
                                  void onPickTipo(u.userId, d, tipoId)
                                }
                              />
                            </td>
                          );
                        })}
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-4 py-3">
              <div className="flex flex-wrap items-center gap-3 text-[11px] text-muted-foreground">
                {view.tipos
                  .filter((t) => t.ativo)
                  .map((t) => (
                  <span key={t.id} className="inline-flex items-center gap-1.5">
                    <span
                      className="text-[10px] font-bold"
                      style={{ color: t.cor }}
                    >
                      {t.sigla}
                    </span>
                    {t.nome}
                  </span>
                ))}
              </div>
              <div className="text-[11px] text-muted-foreground">
                Média de presentes/dia:{" "}
                <span className="font-semibold text-foreground">
                  {fmt2(view.resumo.mediaVieram)}
                </span>
                {"  ·  "}
                Equivalente:{" "}
                <span className="font-semibold text-foreground">
                  {fmt2(view.resumo.mediaEquivalente)}
                </span>
                {"  ·  "}
                vs mês ant.:{" "}
                <span className="font-semibold text-foreground">
                  {fmt2(view.resumoAnterior.mediaVieram)}
                </span>
              </div>
            </div>
          </Card>

          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <ReportKpi
              icon={Users}
              label="Média de presentes/dia"
              value={fmt2(view.resumo.mediaVieram)}
              delta={view.resumo.mediaVieram - view.resumoAnterior.mediaVieram}
              tone="emerald"
            />
            <ReportKpi
              icon={CalendarDays}
              label="Dia com mais presentes"
              value={
                pico
                  ? labelDiaPicoPresentes(pico.data)
                  : "—"
              }
              hint={
                pico
                  ? `${pico.vieram} ${pico.vieram === 1 ? "pessoa" : "pessoas"} (presente e meio período)`
                  : "Nenhuma presença no mês"
              }
              tone="blue"
            />
            <ReportKpi
              icon={CalendarOff}
              label="Mês anterior"
              value={fmt2(view.resumoAnterior.mediaVieram)}
              hint="média de presentes no recorte"
              tone="violet"
            />
            <ReportKpi
              icon={TriangleAlert}
              label="Faltas no mês"
              value={String(totalFaltas)}
              delta={totalFaltas - totalFaltasAnt}
              invert
              tone="rose"
            />
          </div>

          <Card className="overflow-hidden rounded-3xl border bg-card p-0 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-3">
              <div>
                <div className="text-sm font-semibold text-foreground">
                  Comparativo com {MESES[view.resumoAnterior.mes - 1]}{" "}
                  {view.resumoAnterior.ano}
                </div>
                <p className="text-xs text-muted-foreground">
                  {filtroLabel}. Os totais usam o mesmo grupo de pessoas nos dois
                  meses.
                </p>
              </div>
            </div>
            <div className="overflow-auto">
            <table className="w-full min-w-[720px] text-xs">
              <thead>
                <tr className="border-b border-border text-muted-foreground">
                  <th className="px-4 py-2 text-left">Pessoa</th>
                  <th className="px-2 py-2 text-right">Vieram</th>
                  <th className="px-2 py-2 text-right">Mês ant.</th>
                  <th className="px-2 py-2 text-right">Δ</th>
                  <th className="px-2 py-2 text-right">Equiv.</th>
                  <th className="px-2 py-2 text-right">Mês ant.</th>
                  <th className="px-2 py-2 text-right">Δ</th>
                  <th className="px-2 py-2 text-right">Faltas</th>
                  <th className="px-2 py-2 text-right">Mês ant.</th>
                  <th className="px-2 py-2 text-right">Δ</th>
                  <th className="px-2 py-2 text-right">Just.</th>
                  <th className="px-2 py-2 text-right">Mês ant.</th>
                </tr>
              </thead>
              <tbody>
                {view.comparativoUsuarios.length === 0 ? (
                  <tr>
                    <td
                      colSpan={12}
                      className="px-3 py-6 text-center text-muted-foreground"
                    >
                      Sem dados para comparar neste recorte.
                    </td>
                  </tr>
                ) : (
                  view.comparativoUsuarios.map((c) => {
                    const dPres = c.atual.presentes - c.anterior.presentes;
                    const dEq = c.atual.equivalente - c.anterior.equivalente;
                    const dFalta = c.atual.faltas - c.anterior.faltas;
                    return (
                      <tr key={c.userId} className="border-b">
                        <td className="px-3 py-2">
                          <div className="font-medium">{c.nome}</div>
                          <div className="text-[10px] text-muted-foreground">
                            {c.equipe ?? c.role}
                          </div>
                        </td>
                        <td className="px-2 py-2 text-right font-medium">
                          {c.atual.presentes}
                        </td>
                        <td className="px-2 py-2 text-right text-muted-foreground">
                          {c.anterior.presentes}
                        </td>
                        <td
                          className={cn(
                            "px-2 py-2 text-right font-medium",
                            deltaClass(dPres),
                          )}
                        >
                          {signedDelta(dPres)}
                        </td>
                        <td className="px-2 py-2 text-right">
                          {c.atual.equivalente}
                        </td>
                        <td className="px-2 py-2 text-right text-muted-foreground">
                          {c.anterior.equivalente}
                        </td>
                        <td
                          className={cn(
                            "px-2 py-2 text-right font-medium",
                            deltaClass(dEq),
                          )}
                        >
                          {signedDelta(dEq)}
                        </td>
                        <td className="px-2 py-2 text-right">{c.atual.faltas}</td>
                        <td className="px-2 py-2 text-right text-muted-foreground">
                          {c.anterior.faltas}
                        </td>
                        <td
                          className={cn(
                            "px-2 py-2 text-right font-medium",
                            deltaClass(dFalta, true),
                          )}
                        >
                          {signedDelta(dFalta)}
                        </td>
                        <td className="px-2 py-2 text-right">
                          {c.atual.justificadas}
                        </td>
                        <td className="px-2 py-2 text-right text-muted-foreground">
                          {c.anterior.justificadas}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
            </div>
          </Card>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border bg-card px-4 py-3">
            <div className="flex items-start gap-3">
              <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
                <Info className="h-3.5 w-3.5" />
              </span>
              <div>
                <div className="text-sm font-semibold text-foreground">Observações</div>
                <p className="text-xs text-muted-foreground">
                  Os dados de frequência são atualizados diariamente e podem sofrer
                  pequenas variações conforme o fechamento do ponto.
                  {view.podeEditar
                    ? " Clique na célula e escolha o tipo. Use Limpar para apagar o lançamento."
                    : ""}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <span className="h-px w-8 bg-primary" />
              Gestão eficiente, melhores resultados.
            </div>
          </div>
        </>
      ) : null}

      <TiposDialog
        open={tiposOpen}
        onOpenChange={setTiposOpen}
        tipos={data?.tipos ?? []}
        onSaved={() => void load()}
      />
    </div>
  );
}

const RANK_TONE = {
  emerald: {
    card: "border-emerald-200/80 bg-gradient-to-b from-emerald-50 to-emerald-50/30 dark:border-emerald-500/30 dark:from-[#123528] dark:to-[#141a22]",
    icon: "bg-emerald-600 text-white shadow-sm shadow-emerald-600/25",
    fill: "bg-emerald-200/70 dark:bg-emerald-500/25",
    pill: "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-200",
    rankOn: "bg-emerald-600 text-white",
    rankOff: "bg-white text-emerald-700 ring-1 ring-emerald-200 dark:bg-[#1c2430] dark:text-emerald-200 dark:ring-emerald-500/30",
  },
  rose: {
    card: "border-rose-200/80 bg-gradient-to-b from-rose-50 to-rose-50/30 dark:border-rose-500/30 dark:from-[#3a1822] dark:to-[#141a22]",
    icon: "bg-rose-600 text-white shadow-sm shadow-rose-600/25",
    fill: "bg-rose-200/70 dark:bg-rose-500/25",
    pill: "bg-rose-100 text-rose-800 dark:bg-rose-500/15 dark:text-rose-200",
    rankOn: "bg-rose-600 text-white",
    rankOff: "bg-white text-rose-700 ring-1 ring-rose-200 dark:bg-[#1c2430] dark:text-rose-200 dark:ring-rose-500/30",
  },
  amber: {
    card: "border-amber-200/80 bg-gradient-to-b from-amber-50 to-amber-50/30 dark:border-amber-500/30 dark:from-[#3a2a14] dark:to-[#141a22]",
    icon: "bg-amber-500 text-white shadow-sm shadow-amber-500/25",
    fill: "bg-amber-200/80 dark:bg-amber-500/25",
    pill: "bg-amber-100 text-amber-900 dark:bg-amber-500/15 dark:text-amber-100",
    rankOn: "bg-amber-500 text-white",
    rankOff: "bg-white text-amber-800 ring-1 ring-amber-200 dark:bg-[#1c2430] dark:text-amber-100 dark:ring-amber-500/30",
  },
} as const;

function RankCard({
  title,
  hint,
  items,
  empty,
  tone,
  icon: Icon,
}: {
  title: string;
  hint: string;
  items: PresencaRankItem[];
  empty: string;
  tone: keyof typeof RANK_TONE;
  icon: typeof UserCheck;
}) {
  const style = RANK_TONE[tone];
  const max = items.reduce((top, item) => Math.max(top, item.valor), 1);
  return (
    <Card className={cn("flex h-full flex-col rounded-3xl p-0", style.card)}>
      <div className="flex items-center gap-3 px-4 pt-4">
        <span
          className={cn(
            "flex size-9 shrink-0 items-center justify-center rounded-2xl",
            style.icon,
          )}
        >
          <Icon className="size-4" />
        </span>
        <div className="min-w-0">
          <div className="text-sm font-semibold leading-tight text-foreground">
            {title}
          </div>
          <p className="mt-0.5 text-[11px] text-muted-foreground">{hint}</p>
        </div>
      </div>
      {items.length === 0 ? (
        <p className="mx-3 mb-3 mt-3 rounded-2xl border border-dashed border-black/10 px-3 py-6 text-center text-xs text-muted-foreground">
          {empty}
        </p>
      ) : (
        <ol className="mt-3 flex flex-1 flex-col gap-1.5 px-3 pb-3">
          {items.map((item, index) => {
            const share = Math.max(12, Math.round((item.valor / max) * 100));
            return (
              <li
                key={item.userId}
                className="relative overflow-hidden rounded-2xl bg-white/80 ring-1 ring-black/[0.04] dark:bg-[#1c2430] dark:ring-white/10"
              >
                <span
                  className={cn("absolute inset-y-0 left-0", style.fill)}
                  style={{ width: `${share}%` }}
                />
                <div className="relative flex items-center gap-2.5 px-2.5 py-2">
                  <span
                    className={cn(
                      "flex size-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold",
                      index === 0 ? style.rankOn : style.rankOff,
                    )}
                  >
                    {index + 1}
                  </span>
                  <span
                    className="flex size-7 shrink-0 items-center justify-center rounded-full text-[10px] font-bold text-white"
                    style={{ backgroundColor: avatarTone(item.userId) }}
                  >
                    {presencaInitials(item.nome) || "?"}
                  </span>
                  <span className="min-w-0 flex-1 truncate text-sm font-medium text-foreground">
                    {item.nome}
                  </span>
                  <span
                    className={cn(
                      "shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold tabular-nums",
                      style.pill,
                    )}
                  >
                    {item.valor} {item.valor === 1 ? "dia" : "dias"}
                  </span>
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </Card>
  );
}

function ReportKpi({
  icon: Icon,
  label,
  value,
  delta,
  hint,
  invert = false,
  tone,
}: {
  icon: typeof Users;
  label: string;
  value: string;
  delta?: number;
  hint?: string;
  invert?: boolean;
  tone: "emerald" | "blue" | "violet" | "rose";
}) {
  const wash = {
    emerald: "bg-success/15",
    blue: "bg-primary/15",
    violet: "bg-info/15",
    rose: "bg-destructive/15",
  }[tone];
  const iconBg = {
    emerald: "bg-success",
    blue: "bg-primary",
    violet: "bg-info",
    rose: "bg-destructive",
  }[tone];
  const good =
    delta == null || Math.abs(delta) < 0.005
      ? null
      : invert
        ? delta < 0
        : delta > 0;
  return (
    <div className={cn("flex items-center gap-3 rounded-3xl px-4 py-4", wash)}>
      <span
        className={cn(
          "flex size-12 shrink-0 items-center justify-center rounded-full text-white shadow-sm",
          iconBg,
        )}
      >
        <Icon className="h-5 w-5" />
      </span>
      <div className="min-w-0">
        <div className="text-xs font-medium text-muted-foreground">{label}</div>
        <div className="text-2xl font-bold tracking-tight text-foreground">
          {value}
        </div>
        {hint ? (
          <div className="text-[11px] text-muted-foreground">{hint}</div>
        ) : delta != null ? (
          <div
            className={cn(
              "flex items-center gap-0.5 text-[11px] font-medium",
              good == null
                ? "text-muted-foreground"
                : good
                  ? "text-success"
                  : "text-destructive",
            )}
          >
            {delta > 0 ? (
              <TrendingUp className="h-3 w-3" />
            ) : delta < 0 ? (
              <TrendingDown className="h-3 w-3" />
            ) : null}
            {signedDelta(delta)} vs. mês anterior
          </div>
        ) : null}
      </div>
    </div>
  );
}

function PresencaDiaBotao({
  cell,
  tipos,
  podeEditar,
  busy,
  onPick,
}: {
  cell: PresencaCelula | null | undefined;
  tipos: PresencaTipo[];
  podeEditar: boolean;
  busy: boolean;
  onPick: (tipoId: string | null) => void;
}) {
  const [open, setOpen] = useState(false);

  const marca = (
    <button
      type="button"
      disabled={!podeEditar || busy}
      title={
        podeEditar
          ? "Clique para escolher o tipo"
          : cell?.nome ?? "Sem lançamento"
      }
      className={cn(
        "flex h-8 w-8 items-center justify-center rounded-md text-[10px] font-semibold",
        podeEditar && "hover:bg-muted/60",
      )}
      style={
        cell ? { backgroundColor: `${cell.cor}22`, color: cell.cor } : undefined
      }
    >
      {busy ? (
        "…"
      ) : cell ? (
        cell.sigla
      ) : (
        <span className="size-2 rounded-full border border-border" />
      )}
    </button>
  );

  if (!podeEditar) return marca;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>{marca}</PopoverTrigger>
      <PopoverContent className="w-52 p-1" align="center" side="bottom">
        {tipos.length === 0 ? (
          <p className="px-2 py-1.5 text-xs text-muted-foreground">
            Nenhum tipo para esta função.
          </p>
        ) : (
          tipos.map((tipo) => (
            <button
              key={tipo.id}
              type="button"
              disabled={busy}
              onClick={() => {
                setOpen(false);
                onPick(tipo.id);
              }}
              className={cn(
                "flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-left text-xs hover:bg-muted",
                cell?.tipoId === tipo.id && "bg-muted",
              )}
            >
              <span
                className="flex h-6 w-6 shrink-0 items-center justify-center rounded text-[10px] font-semibold"
                style={{ backgroundColor: `${tipo.cor}22`, color: tipo.cor }}
              >
                {tipo.sigla}
              </span>
              <span className="min-w-0 truncate">{tipo.nome}</span>
            </button>
          ))
        )}
        <button
          type="button"
          disabled={busy || !cell}
          onClick={() => {
            setOpen(false);
            onPick(null);
          }}
          className="mt-0.5 w-full rounded-sm px-2 py-1.5 text-left text-xs text-muted-foreground hover:bg-muted disabled:opacity-40"
        >
          Limpar
        </button>
      </PopoverContent>
    </Popover>
  );
}

function TiposDialog({
  open,
  onOpenChange,
  tipos,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  tipos: PresencaTipo[];
  onSaved: () => void;
}) {
  const [nome, setNome] = useState("");
  const [sigla, setSigla] = useState("");
  const [natureza, setNatureza] = useState<PresencaNatureza>("presente");
  const [cor, setCor] = useState("#059669");
  const [roles, setRoles] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  const submit = async () => {
    if (!nome.trim() || !sigla.trim()) {
      toast.error("Informe nome e sigla.");
      return;
    }
    setSaving(true);
    try {
      await createPresencaTipo({
        nome: nome.trim(),
        sigla: sigla.trim(),
        natureza,
        cor,
        roles,
      });
      setNome("");
      setSigla("");
      setRoles([]);
      toast.success("Tipo criado. Vale para as funções marcadas (vazio = todas).");
      onSaved();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Falha ao criar");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Tipos de presença e falta</DialogTitle>
        </DialogHeader>
        <p className="text-sm text-muted-foreground">
          O administrador define os tipos para todas as funções do tenant. Deixe as
          funções em branco para aplicar a todos.
        </p>
        <div className="space-y-3">
          {tipos.map((t) => (
            <div
              key={t.id}
              className="flex items-center justify-between gap-2 rounded border px-3 py-2"
            >
              <div>
                <span className="font-medium" style={{ color: t.cor }}>
                  {t.sigla}
                </span>{" "}
                {t.nome}{" "}
                <span className="text-xs text-muted-foreground">
                  ({NATUREZAS.find((n) => n.id === t.natureza)?.label}
                  {t.roles.length ? ` · ${t.roles.join(", ")}` : " · todas as funções"})
                </span>
              </div>
              <div className="flex gap-1">
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() =>
                    void updatePresencaTipo(t.id, { ativo: !t.ativo }).then(onSaved)
                  }
                >
                  {t.ativo ? "Desativar" : "Ativar"}
                </Button>
                {!t.padrao ? (
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() =>
                      void deletePresencaTipo(t.id)
                        .then(onSaved)
                        .catch((e) =>
                          toast.error(e instanceof Error ? e.message : "Erro"),
                        )
                    }
                  >
                    Excluir
                  </Button>
                ) : null}
              </div>
            </div>
          ))}
        </div>
        <div className="grid gap-2 border-t pt-3">
          <div className="flex items-center gap-2 text-sm font-medium">
            <Plus className="h-4 w-4" /> Novo tipo
          </div>
          <Input placeholder="Nome" value={nome} onChange={(e) => setNome(e.target.value)} />
          <Input
            placeholder="Sigla (ex.: P)"
            value={sigla}
            maxLength={8}
            onChange={(e) => setSigla(e.target.value)}
          />
          <select
            className="h-9 rounded-md border bg-background px-2 text-sm"
            value={natureza}
            onChange={(e) => setNatureza(e.target.value as PresencaNatureza)}
          >
            {NATUREZAS.map((n) => (
              <option key={n.id} value={n.id}>
                {n.label}
              </option>
            ))}
          </select>
          <Label className="text-xs">Cor</Label>
          <input
            type="color"
            value={cor}
            title={catalogColorName(cor)}
            aria-label={`Cor atual: ${catalogColorName(cor)}`}
            onChange={(e) => setCor(e.target.value)}
          />
          <div className="flex flex-wrap gap-2">
            {ROLE_OPTS.map((r) => (
              <label key={r.id} className="flex items-center gap-1 text-xs">
                <input
                  type="checkbox"
                  checked={roles.includes(r.id)}
                  onChange={(e) =>
                    setRoles((prev) =>
                      e.target.checked
                        ? [...prev, r.id]
                        : prev.filter((x) => x !== r.id),
                    )
                  }
                />
                {r.label}
              </label>
            ))}
          </div>
        </div>
        <DialogFooter>
          <Button onClick={() => void submit()} disabled={saving}>
            {saving ? "Salvando…" : "Adicionar tipo"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
