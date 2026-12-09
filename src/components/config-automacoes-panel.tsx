import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { notifyAtrasoLiberacaoNav } from "@/lib/atraso-liberacao-nav";
import { ApiError } from "@/lib/api";
import { getSession } from "@/lib/auth";
import {
  fetchFunis,
  FUNIL_TIPO_LABEL,
  FUNIL_TIPOS,
  funilTipoOf,
  updateFunil,
  updateFunilEtapa,
  type Funil,
  type FunilEtapa,
  type FunilTipo,
} from "@/lib/funis-api";
import {
  PRAZO_UNIDADE_OPTIONS,
  type PrazoUnidade,
} from "@/lib/lead-monitoramento";
import { isTenantOperationEnabled } from "@/lib/tenant-modules";
import {
  DEFAULT_CATALOG_COLOR,
  catalogColorSwatchStyle,
} from "@/lib/catalog-colors";
import { cn } from "@/lib/utils";

function errorMessage(err: unknown, fallback: string): string {
  return err instanceof ApiError ? err.message : fallback;
}

function funilTipoVisivel(
  tipo: FunilTipo,
  modules: Record<string, boolean> | null | undefined,
): boolean {
  if (tipo === "comercial") {
    return isTenantOperationEnabled(modules, "comercial");
  }
  if (tipo === "captacao") {
    return isTenantOperationEnabled(modules, "captacao");
  }
  if (tipo === "venda_usados" || tipo === "pos_venda") {
    return isTenantOperationEnabled(modules, "imoveisUsados");
  }
  return true;
}

function sortEtapas(etapas: FunilEtapa[]): FunilEtapa[] {
  return [...etapas].sort(
    (a, b) =>
      a.sortOrder - b.sortOrder || a.label.localeCompare(b.label, "pt-BR"),
  );
}

function foldEtapaNome(value: string | null | undefined): string {
  return (value ?? "")
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .trim()
    .toLowerCase();
}

/** Perdido pelo papel, pelo nome ou pelo identificador da etapa. */
function isEtapaPerdida(
  etapa: Pick<FunilEtapa, "papel" | "label" | "slug">,
): boolean {
  if (etapa.papel === "perdido") return true;
  const nome = foldEtapaNome(etapa.label);
  const id = foldEtapaNome(etapa.slug);
  return /perdid|perda/.test(nome) || /perdid|perda/.test(id);
}

function isEtapaTerminal(etapa: FunilEtapa): boolean {
  return (
    etapa.papel === "venda" ||
    etapa.papel === "captado" ||
    etapa.papel === "concluido" ||
    isEtapaPerdida(etapa)
  );
}

export function ConfigAutomacoesPanel() {
  const session = getSession();
  const isSolo = session?.tenant?.plano === "solo";
  const canManageCacaLead =
    session?.role === "admin" ||
    session?.role === "super_admin" ||
    (isSolo && session?.role === "corretor");
  const tenantModules = session?.tenant?.modules;
  const tiposVisiveis = useMemo(
    () => FUNIL_TIPOS.filter((tipo) => funilTipoVisivel(tipo, tenantModules)),
    [tenantModules],
  );
  const [tipoFiltro, setTipoFiltro] = useState<FunilTipo>(
    tiposVisiveis[0] ?? "comercial",
  );
  const [funis, setFunis] = useState<Funil[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [painel, setPainel] = useState<
    "inatividade" | "atraso" | "distribuicao" | "prazos"
  >("inatividade");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savingPrazos, setSavingPrazos] = useState(false);

  const [notificarAtraso, setNotificarAtraso] = useState(true);
  const [inatividadeValor, setInatividadeValor] = useState("48");
  const [inatividadeUnidade, setInatividadeUnidade] =
    useState<PrazoUnidade>("horas");
  const [atrasoAtiva, setAtrasoAtiva] = useState(false);
  const [atrasoDestino, setAtrasoDestino] = useState<
    "caca_lead" | "retrabalho"
  >("retrabalho");
  const [atrasoValor, setAtrasoValor] = useState("24");
  const [atrasoUnidade, setAtrasoUnidade] = useState<PrazoUnidade>("horas");
  const [distribuicaoAutoAtiva, setDistribuicaoAutoAtiva] = useState(false);
  const [etapaDraft, setEtapaDraft] = useState<
    Record<
      string,
      { prazo: string; unidade: PrazoUnidade; alerta: string }
    >
  >({});

  const doTipo = useMemo(
    () => funis.filter((f) => funilTipoOf(f) === tipoFiltro),
    [funis, tipoFiltro],
  );
  const selected = doTipo.find((f) => f.id === selectedId) ?? null;
  const etapas = useMemo(
    () => sortEtapas(selected?.etapas.filter((e) => e.active) ?? []),
    [selected],
  );

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const list = await fetchFunis();
      setFunis(list);
      setSelectedId((prev) => {
        const ofTipo = list.filter((f) => funilTipoOf(f) === tipoFiltro);
        if (prev && ofTipo.some((f) => f.id === prev)) return prev;
        return ofTipo.find((f) => f.ativo)?.id ?? ofTipo[0]?.id ?? null;
      });
    } catch (err) {
      toast.error(errorMessage(err, "Não foi possível carregar as automações."));
    } finally {
      setLoading(false);
    }
  }, [tipoFiltro]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (!selected) return;
    setNotificarAtraso(selected.notificarAtraso !== false);
    setInatividadeValor(String(selected.inatividadeValor ?? 48));
    setInatividadeUnidade(selected.inatividadeUnidade ?? "horas");
    setAtrasoAtiva(selected.atrasoLiberacaoAtiva === true);
    setAtrasoDestino(selected.atrasoLiberacaoDestino ?? "retrabalho");
    setAtrasoValor(String(selected.atrasoLiberacaoValor ?? 24));
    setAtrasoUnidade(selected.atrasoLiberacaoUnidade ?? "horas");
    setDistribuicaoAutoAtiva(selected.distribuicaoAutoAtiva === true);
    const next: Record<
      string,
      { prazo: string; unidade: PrazoUnidade; alerta: string }
    > = {};
    for (const etapa of selected.etapas) {
      next[etapa.id] = {
        prazo: etapa.prazoValor ? String(etapa.prazoValor) : "",
        unidade: etapa.prazoUnidade ?? "horas",
        alerta: String(etapa.alertaAntecedenciaPercent ?? 20),
      };
    }
    setEtapaDraft(next);
  }, [
    selected?.id,
    selected?.inatividadeValor,
    selected?.inatividadeUnidade,
    selected?.atrasoLiberacaoAtiva,
    selected?.atrasoLiberacaoDestino,
    selected?.atrasoLiberacaoValor,
    selected?.atrasoLiberacaoUnidade,
    selected?.distribuicaoAutoAtiva,
    selected?.updatedAt,
  ]);

  function applyFunil(updated: Funil) {
    setFunis((current) =>
      current.map((item) => (item.id === updated.id ? updated : item)),
    );
  }

  async function handleToggleNotificarAtraso(checked: boolean) {
    if (!selected) return;
    setNotificarAtraso(checked);
    setSaving(true);
    try {
      const updated = await updateFunil(selected.id, {
        notificarAtraso: checked,
      });
      applyFunil(updated);
      toast.success(
        checked
          ? "Notificação de lead atrasado ativada."
          : "Notificação de lead atrasado desativada.",
      );
    } catch (err) {
      setNotificarAtraso(!checked);
      toast.error(
        errorMessage(err, "Não foi possível atualizar a notificação de atraso."),
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleSaveInatividade() {
    if (!selected) return;
    const valor = Number(inatividadeValor);
    if (!Number.isInteger(valor) || valor < 1) {
      toast.error("Informe um período de inatividade válido.");
      return;
    }
    setSaving(true);
    try {
      const updated = await updateFunil(selected.id, {
        inatividadeValor: valor,
        inatividadeUnidade,
      });
      applyFunil(updated);
      toast.success("Alerta de inatividade atualizado.");
    } catch (err) {
      toast.error(
        errorMessage(err, "Não foi possível salvar o período de inatividade."),
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleSaveAtrasoLiberacao() {
    if (!selected || !canManageCacaLead) return;
    const valor = Number(atrasoValor);
    if (!Number.isInteger(valor) || valor < 0) {
      toast.error("Informe o tempo depois do atraso.");
      return;
    }
    setSaving(true);
    try {
      const updated = await updateFunil(selected.id, {
        atrasoLiberacaoAtiva: atrasoAtiva,
        atrasoLiberacaoDestino: atrasoDestino,
        atrasoLiberacaoValor: valor,
        atrasoLiberacaoUnidade: atrasoUnidade,
      });
      applyFunil(updated);
      notifyAtrasoLiberacaoNav(updated);
      toast.success("Automação de atraso atualizada.");
    } catch (err) {
      toast.error(
        errorMessage(err, "Não foi possível salvar a automação de atraso."),
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleDistribuicaoAuto(next: boolean) {
    if (!selected || !canManageCacaLead || saving) return;
    const previous = distribuicaoAutoAtiva;
    setDistribuicaoAutoAtiva(next);
    setSaving(true);
    try {
      const updated = await updateFunil(selected.id, {
        distribuicaoAutoAtiva: next,
      });
      applyFunil(updated);
      toast.success(
        next
          ? "Distribuição automática ligada."
          : "Distribuição automática desligada.",
      );
    } catch (err) {
      setDistribuicaoAutoAtiva(previous);
      toast.error(
        errorMessage(
          err,
          "Não foi possível alterar a distribuição automática.",
        ),
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleSavePrazos() {
    if (!selected || savingPrazos) return;
    const payloads: Array<{
      etapa: FunilEtapa;
      prazoValor: number | null;
      unidade: PrazoUnidade;
      alertaPercent: number;
    }> = [];
    for (const etapa of etapas) {
      if (isEtapaPerdida(etapa)) {
        payloads.push({
          etapa,
          prazoValor: null,
          unidade: etapa.prazoUnidade ?? "horas",
          alertaPercent: etapa.alertaAntecedenciaPercent ?? 20,
        });
        continue;
      }
      if (isEtapaTerminal(etapa)) continue;
      const draft = etapaDraft[etapa.id];
      if (!draft) continue;
      const prazoRaw = draft.prazo.trim();
      const prazoValor = prazoRaw === "" ? null : Number(prazoRaw);
      if (
        prazoRaw !== "" &&
        (!Number.isInteger(prazoValor) || (prazoValor ?? 0) < 1)
      ) {
        toast.error(
          `Prazo de ${etapa.label} inválido. Use um número ou deixe em branco.`,
        );
        return;
      }
      const alertaPercent = Number(draft.alerta);
      payloads.push({
        etapa,
        prazoValor,
        unidade: draft.unidade,
        alertaPercent:
          Number.isInteger(alertaPercent) && alertaPercent >= 1
            ? alertaPercent
            : 20,
      });
    }
    if (payloads.length === 0) return;
    setSavingPrazos(true);
    try {
      let updated: Funil | null = null;
      for (const item of payloads) {
        try {
          updated = await updateFunilEtapa(selected.id, item.etapa.id, {
            prazoValor: item.prazoValor,
            prazoUnidade: item.unidade,
            alertaAntecedenciaPercent: item.alertaPercent,
          });
        } catch (err) {
          toast.error(
            errorMessage(
              err,
              `Não foi possível salvar o prazo de ${item.etapa.label}.`,
            ),
          );
          return;
        }
      }
      if (updated) applyFunil(updated);
      toast.success("Prazos das etapas atualizados.");
    } finally {
      setSavingPrazos(false);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin" />
        Carregando automações…
      </div>
    );
  }

  const comercial = selected != null && funilTipoOf(selected) === "comercial";
  const paineis = [
    { id: "inatividade" as const, label: "Inatividade" },
    ...(comercial
      ? [
          { id: "atraso" as const, label: "Após atraso" },
          { id: "distribuicao" as const, label: "Distribuição" },
        ]
      : []),
    { id: "prazos" as const, label: "Prazos das etapas" },
  ];
  const painelAtivo = paineis.some((item) => item.id === painel)
    ? painel
    : "inatividade";

  return (
    <div className="space-y-4">
      <Tabs
        value={tipoFiltro}
        onValueChange={(v) => setTipoFiltro(v as FunilTipo)}
      >
        <TabsList className="h-auto flex-wrap justify-start">
          {tiposVisiveis.map((tipo) => (
            <TabsTrigger key={tipo} value={tipo} className="text-xs">
              {FUNIL_TIPO_LABEL[tipo]}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      {doTipo.length > 1 ? (
        <div className="flex flex-wrap gap-2">
          {doTipo.map((funil) => (
            <button
              key={funil.id}
              type="button"
              onClick={() => setSelectedId(funil.id)}
              className={cn(
                "rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                funil.id === selectedId
                  ? "border-primary bg-primary/10 text-foreground"
                  : "border-border text-muted-foreground hover:text-foreground",
              )}
            >
              {funil.name}
              {funil.ativo ? " · ativo" : ""}
            </button>
          ))}
        </div>
      ) : null}

      {!selected ? (
        <Card>
          <CardContent className="py-8 text-center text-sm text-muted-foreground">
            Nenhum funil {FUNIL_TIPO_LABEL[tipoFiltro].toLowerCase()} para
            configurar.{" "}
            <Link
              to="/configuracoes"
              search={{ secao: "operacao", item: "funil" }}
              className="text-primary underline-offset-2 hover:underline"
            >
              Criar funil
            </Link>
          </CardContent>
        </Card>
      ) : (
        <div className="grid items-start gap-4 lg:grid-cols-[13rem_minmax(0,1fr)]">
          <nav className="flex gap-1 overflow-x-auto lg:flex-col">
            {paineis.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setPainel(item.id)}
                className={cn(
                  "rounded-lg px-3 py-2 text-left text-sm whitespace-nowrap",
                  painelAtivo === item.id
                    ? "bg-primary/10 font-medium text-primary"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground",
                )}
              >
                {item.label}
              </button>
            ))}
          </nav>
        <Card>
          <div className={cn("flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between", painelAtivo !== "inatividade" && "hidden")}>
            <div className="min-w-0">
              <div className="flex items-center gap-3">
                <p className="text-sm font-medium">Notificar lead atrasado</p>
                <Switch
                  checked={notificarAtraso}
                  disabled={saving}
                  onCheckedChange={(checked) =>
                    void handleToggleNotificarAtraso(checked)
                  }
                  aria-label="Notificar lead atrasado"
                />
              </div>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {notificarAtraso
                  ? "Sem movimento neste período, o card fica vermelho e o sino avisa."
                  : "Desativado. O lead não entra em atraso e ninguém é notificado."}
              </p>
            </div>
            <div className="flex shrink-0 flex-wrap items-center gap-2">
              <Input
                type="number"
                min={1}
                aria-label="Período de inatividade"
                className="h-9 w-20"
                value={inatividadeValor}
                onChange={(e) => setInatividadeValor(e.target.value)}
              />
              <select
                aria-label="Unidade do período"
                className="h-9 rounded-md border bg-background px-2 text-sm"
                value={inatividadeUnidade}
                onChange={(e) =>
                  setInatividadeUnidade(e.target.value as PrazoUnidade)
                }
              >
                {PRAZO_UNIDADE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={saving}
                onClick={() => void handleSaveInatividade()}
              >
                Salvar
              </Button>
            </div>
          </div>

          {funilTipoOf(selected) === "comercial" ? (
            <div className={cn("space-y-3 p-4", painelAtivo !== "atraso" && "hidden")}>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-medium">Liberação após atraso</p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    Depois do prazo, o lead vai para Caça-lead ou volta ao pool como Retrabalho.
                  </p>
                </div>
                <Switch
                  checked={atrasoAtiva}
                  onCheckedChange={setAtrasoAtiva}
                  disabled={!canManageCacaLead}
                  aria-label="Ativar automação após atraso"
                />
              </div>
                {!canManageCacaLead ? (
                  <p className="text-xs text-muted-foreground">
                    Somente o administrador pode ativar ou desativar o
                    Caça-lead.
                  </p>
                ) : null}
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    disabled={!canManageCacaLead}
                    onClick={() => setAtrasoDestino("caca_lead")}
                    className={cn(
                      "rounded-lg border px-3 py-2 text-left text-xs font-medium transition-colors",
                      atrasoDestino === "caca_lead"
                        ? "border-primary bg-primary/10 text-foreground"
                        : "border-border text-muted-foreground hover:text-foreground",
                      !canManageCacaLead && "cursor-not-allowed opacity-60",
                    )}
                  >
                    Caça-lead
                    <span className="mt-0.5 block font-normal leading-snug">
                      Não tira do funil. A tela lista quem está atrasado.
                    </span>
                  </button>
                  <button
                    type="button"
                    disabled={!canManageCacaLead}
                    onClick={() => setAtrasoDestino("retrabalho")}
                    className={cn(
                      "rounded-lg border px-3 py-2 text-left text-xs font-medium transition-colors",
                      atrasoDestino === "retrabalho"
                        ? "border-primary bg-primary/10 text-foreground"
                        : "border-border text-muted-foreground hover:text-foreground",
                      !canManageCacaLead && "cursor-not-allowed opacity-60",
                    )}
                  >
                    Retrabalho
                    <span className="mt-0.5 block font-normal leading-snug">
                      Fica no funil e em Leads, destacado. A tela Caça-lead some do menu.
                    </span>
                  </button>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Input
                    type="number"
                    min={0}
                    aria-label="Tempo depois do atraso"
                    className="h-9 w-20"
                    value={atrasoValor}
                    disabled={!canManageCacaLead}
                    onChange={(e) => setAtrasoValor(e.target.value)}
                  />
                  <select
                    aria-label="Unidade do tempo após atraso"
                    className="h-9 rounded-md border bg-background px-2 text-sm"
                    value={atrasoUnidade}
                    disabled={!canManageCacaLead}
                    onChange={(e) =>
                      setAtrasoUnidade(e.target.value as PrazoUnidade)
                    }
                  >
                    {PRAZO_UNIDADE_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={saving || !canManageCacaLead}
                    onClick={() => void handleSaveAtrasoLiberacao()}
                  >
                    Salvar
                  </Button>
                </div>
                <p className="text-xs text-muted-foreground">
                  Zero desvincula na hora. O interruptor só vale depois de salvar.
                </p>
            </div>
          ) : null}

          {funilTipoOf(selected) === "comercial" ? (
            <div className={cn("flex items-center justify-between gap-3 p-4", painelAtivo !== "distribuicao" && "hidden")}>
              <div className="min-w-0">
                <p className="text-sm font-medium">Distribuir para quem está online</p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {canManageCacaLead
                    ? "Leads sem corretor vão para quem tem a menor carteira. Vale na hora."
                    : "Somente o administrador pode ligar ou desligar."}
                </p>
              </div>
              <Switch
                checked={distribuicaoAutoAtiva}
                onCheckedChange={(next) =>
                  void handleToggleDistribuicaoAuto(next)
                }
                disabled={!canManageCacaLead || saving}
                aria-label="Ligar ou desligar distribuição automática"
              />
            </div>
          ) : null}

          <div className={cn("space-y-2 p-4", painelAtivo !== "prazos" && "hidden")}>
            <div>
              <p className="text-sm font-medium">Prazos por etapa</p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                A cor é a da coluna no funil. O alerta dispara quando resta o % do prazo. Campo vazio não monitora a etapa.
              </p>
            </div>
              {etapas.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  Este funil ainda não tem etapas ativas.
                </p>
              ) : (
                etapas.map((etapa) => {
                  const draft = etapaDraft[etapa.id];
                  const terminal = isEtapaTerminal(etapa);
                  const color = etapa.color || DEFAULT_CATALOG_COLOR;
                  return (
                    <div
                      key={etapa.id}
                      className="flex flex-col gap-2 rounded-xl border bg-background px-3 py-2 sm:flex-row sm:items-center"
                      style={{ borderLeftWidth: 4, borderLeftColor: color }}
                    >
                      <div className="flex min-w-0 flex-1 items-center gap-2.5">
                        <span
                          className="h-2.5 w-2.5 shrink-0 rounded-full"
                          style={catalogColorSwatchStyle(color)}
                          aria-hidden
                        />
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium">
                            {etapa.label}
                          </p>
                          {terminal ? (
                            <p className="text-[11px] text-muted-foreground">
                              Etapa final — sem monitoramento.
                            </p>
                          ) : null}
                        </div>
                      </div>
                      {terminal ? null : (
                        <div className="flex flex-wrap items-center gap-2">
                          <Input
                            type="number"
                            min={1}
                            placeholder="—"
                            aria-label={`Prazo de ${etapa.label}`}
                            className="h-8 w-16"
                            disabled={savingPrazos}
                            value={draft?.prazo ?? ""}
                            onChange={(e) =>
                              setEtapaDraft((current) => ({
                                ...current,
                                [etapa.id]: {
                                  prazo: e.target.value,
                                  unidade: draft?.unidade ?? "horas",
                                  alerta: draft?.alerta ?? "20",
                                },
                              }))
                            }
                          />
                          <select
                            aria-label={`Unidade de ${etapa.label}`}
                            className="h-8 rounded-md border bg-background px-2 text-xs"
                            disabled={savingPrazos}
                            value={draft?.unidade ?? "horas"}
                            onChange={(e) =>
                              setEtapaDraft((current) => ({
                                ...current,
                                [etapa.id]: {
                                  prazo: draft?.prazo ?? "",
                                  unidade: e.target.value as PrazoUnidade,
                                  alerta: draft?.alerta ?? "20",
                                },
                              }))
                            }
                          >
                            {PRAZO_UNIDADE_OPTIONS.map((opt) => (
                              <option key={opt.value} value={opt.value}>
                                {opt.label}
                              </option>
                            ))}
                          </select>
                          <Input
                            type="number"
                            min={1}
                            max={90}
                            aria-label={`Alerta % de ${etapa.label}`}
                            className="h-8 w-16"
                            disabled={savingPrazos}
                            value={draft?.alerta ?? "20"}
                            onChange={(e) =>
                              setEtapaDraft((current) => ({
                                ...current,
                                [etapa.id]: {
                                  prazo: draft?.prazo ?? "",
                                  unidade: draft?.unidade ?? "horas",
                                  alerta: e.target.value,
                                },
                              }))
                            }
                          />
                          <span className="text-[11px] text-muted-foreground">
                            % alerta
                          </span>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
              {etapas.some((etapa) => !isEtapaTerminal(etapa)) ? (
                <div className="flex justify-end pt-1">
                  <Button
                    type="button"
                    size="sm"
                    loading={savingPrazos}
                    loadingText="Salvando..."
                    onClick={() => void handleSavePrazos()}
                  >
                    Salvar
                  </Button>
                </div>
              ) : null}
              <p className="pt-1 text-xs text-muted-foreground">
                Nomes e ordem das etapas ficam em{" "}
                <Link
                  to="/configuracoes"
                  search={{ secao: "operacao", item: "funil" }}
                  className="text-primary underline-offset-2 hover:underline"
                >
                  Funis
                </Link>
                .
              </p>
          </div>
        </Card>
        </div>
      )}
    </div>
  );
}
