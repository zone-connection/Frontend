import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { ApiError } from "@/lib/api";
import {
  disconnectGoogleCalendar,
  fetchGoogleCalendarStatus,
  googleCalendarConnectHref,
  type GoogleCalendarStatus,
} from "@/lib/google-calendar-api";
import {
  completeMetaOAuth,
  disconnectMetaOAuth,
  fetchMetaOAuthAssets,
  fetchMetaLeadForms,
  fetchMetaOAuthStatus,
  metaOAuthConnectHref,
  saveMetaFormDestinos,
  type MetaLeadForm,
  type MetaOAuthAssets,
  type MetaOAuthStatus,
} from "@/lib/meta-oauth-api";
import { fetchEquipes, type Equipe } from "@/lib/equipes-api";
import { isTenantOperationEnabled } from "@/lib/tenant-modules";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { CalendarDays, Loader2, RefreshCw, Share2, Unplug } from "lucide-react";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { getSession } from "@/lib/auth";
import {
  completeOruloOAuth,
  connectOrulo,
  disconnectOrulo,
  fetchOruloStatus,
  startOruloEndUserOAuth,
  syncOrulo,
  type OruloStatus,
} from "@/lib/orulo-api";
import {
  connectGrupoZap,
  disconnectGrupoZap,
  fetchGrupoZapStatus,
  updateGrupoZapDisplayAddress,
  type GrupoZapStatus,
} from "@/lib/grupozap-api";

type Props = {
  selectingMeta?: boolean;
  oruloCallbackCode?: string;
};

export function ConfigConexoesPanel({
  selectingMeta = false,
  oruloCallbackCode,
}: Props) {
  return (
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
      <p className="text-sm text-muted-foreground xl:col-span-2">
        Para um sistema parceiro enviar leads e imóveis, use a{" "}
        <a
          href="/docs/api"
          target="_blank"
          rel="noreferrer"
          className="font-medium text-[#079ED4] underline-offset-2 hover:underline"
        >
          documentação da API
        </a>
        . Ela explica o token e as rotas. O segredo da aplicação não aparece nessa página.
      </p>
      <div className="xl:col-span-2">
        <MetaConexoesCard selectingMeta={selectingMeta} />
      </div>
      <GoogleConexoesCard />
      <OruloConexoesCard callbackCode={oruloCallbackCode} />
      <div className="xl:col-span-2">
        <GrupoZapConexoesCard />
      </div>
    </div>
  );
}

function MetaConexoesCard({ selectingMeta }: { selectingMeta: boolean }) {
  const navigate = useNavigate();
  const [status, setStatus] = useState<MetaOAuthStatus | null>(null);
  const [assets, setAssets] = useState<MetaOAuthAssets | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [pageId, setPageId] = useState("");
  const [adAccountId, setAdAccountId] = useState("");
  const [manageOpen, setManageOpen] = useState(false);
  const [forms, setForms] = useState<MetaLeadForm[]>([]);
  const [formsLoading, setFormsLoading] = useState(false);
  const [formsError, setFormsError] = useState("");
  const [savingFormId, setSavingFormId] = useState<string | null>(null);
  const [equipes, setEquipes] = useState<Equipe[]>([]);
  const [formBusca, setFormBusca] = useState("");
  const rhAtivo = isTenantOperationEnabled(getSession()?.tenant?.modules, "rh");

  useEffect(() => {
    let cancelled = false;
    void fetchMetaOAuthStatus()
      .then((next) => {
        if (!cancelled) setStatus(next);
      })
      .catch(() => {
        if (!cancelled) setStatus(null);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!selectingMeta) return;
    let cancelled = false;
    setBusy(true);
    void fetchMetaOAuthAssets()
      .then((next) => {
        if (cancelled) return;
        setAssets(next);
        setPageId(next.pages[0]?.id ?? "");
        setAdAccountId(next.adAccounts[0]?.id ?? "");
      })
      .catch((err) => {
        toast.error(
          err instanceof ApiError
            ? err.message
            : "Não foi possível listar as Páginas do Facebook.",
        );
      })
      .finally(() => {
        if (!cancelled) setBusy(false);
      });
    return () => {
      cancelled = true;
    };
  }, [selectingMeta]);

  useEffect(() => {
    if (!status?.connected) {
      setForms([]);
      setFormsError("");
      return;
    }
    let cancelled = false;
    setFormsLoading(true);
    void Promise.all([fetchMetaLeadForms(), fetchEquipes().catch(() => [])])
      .then(([next, equipesAtivas]) => {
        if (!cancelled) {
          setForms(
            next.map((form) => ({
              ...form,
              equipeId: form.equipeId ?? null,
              equipeNome: form.equipeNome ?? null,
            })),
          );
          setEquipes(equipesAtivas.filter((equipe) => equipe.status === "ativo"));
          setFormsError("");
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setForms([]);
          setFormsError(
            err instanceof ApiError
              ? err.message
              : "Não foi possível listar os formulários da Página.",
          );
        }
      })
      .finally(() => {
        if (!cancelled) setFormsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [status?.connected, status?.pageId]);

  async function alterarDestino(form: MetaLeadForm, valor: string) {
    const destino: MetaLeadForm["destino"] = valor.startsWith("equipe:")
      ? "equipe"
      : valor === "rh"
        ? "rh"
        : "comercial";
    const equipeId = destino === "equipe" ? valor.slice("equipe:".length) : null;
    const equipeNome =
      equipes.find((equipe) => equipe.id === equipeId)?.name ?? null;
    const next = forms.map((item) =>
      item.id === form.id
        ? { ...item, destino, equipeId, equipeNome }
        : item,
    );
    setForms(next);
    setSavingFormId(form.id);
    try {
      const saved = await saveMetaFormDestinos(
        next.map((item) => ({
          formId: item.id,
          formName: item.name,
          destino: item.destino,
          ...(item.destino === "equipe" && item.equipeId
            ? { equipeId: item.equipeId }
            : {}),
        })),
      );
      setForms(saved);
    } catch (err) {
      setForms(forms);
      toast.error(
        err instanceof ApiError
          ? err.message
          : "Não foi possível salvar o destino do formulário.",
      );
    } finally {
      setSavingFormId(null);
    }
  }

  const clearMetaQuery = useCallback(() => {
    void navigate({
      to: "/configuracoes",
      search: { secao: "conta", item: "conexoes" },
      replace: true,
    });
  }, [navigate]);

  async function handleComplete() {
    if (!pageId) {
      toast.error("Selecione uma Página do Facebook.");
      return;
    }
    setBusy(true);
    try {
      const next = await completeMetaOAuth({
        pageId,
        ...(adAccountId ? { adAccountId } : {}),
      });
      setStatus(next);
      setAssets(null);
      toast.success("Facebook conectado. Os leads das campanhas entram no CRM.");
      clearMetaQuery();
    } catch (err) {
      toast.error(
        err instanceof ApiError
          ? err.message
          : "Não foi possível concluir a conexão.",
      );
    } finally {
      setBusy(false);
    }
  }

  const handleDisconnect = useCallback(
    async (thenConnect = false) => {
      setBusy(true);
      try {
        await disconnectMetaOAuth();
        setStatus({
          configured: true,
          connected: false,
          pageName: null,
          pageId: null,
          adAccountName: null,
        });
        setManageOpen(false);
        if (thenConnect) {
          window.location.assign(metaOAuthConnectHref());
          return;
        }
        toast.success("Facebook desconectado.");
      } catch (err) {
        toast.error(
          err instanceof ApiError
            ? err.message
            : "Não foi possível desconectar o Facebook.",
        );
      } finally {
        setBusy(false);
      }
    },
    [],
  );

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Facebook e Instagram</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="text-sm text-muted-foreground">
          Receba no CRM quem preenche o formulário de cadastro (Lead Ads) da
          Página. As campanhas continuam no Gerenciador de Anúncios da Meta.
          Não é preciso token, webhook nem ID de Página.
        </p>
        <ol className="list-decimal space-y-1.5 pl-4 text-sm text-muted-foreground">
          <li>
            Use o Facebook de quem <strong className="font-medium text-foreground">administra a Página</strong> dos anúncios.
          </li>
          <li>
            Clique em Conectar Facebook e, na Meta, <strong className="font-medium text-foreground">marque todas as Páginas</strong> das campanhas.
          </li>
          <li>
            No CRM, escolha essa Página. A conta de anúncios pode ficar em{" "}
            <strong className="font-medium text-foreground">Nenhuma</strong> — o lead entra pela Página.
          </li>
          <li>
            Conclua e confira em Leads → Chegaram. Só chega lead de{" "}
            <strong className="font-medium text-foreground">formulário de cadastro</strong>, não de clique para WhatsApp.
            Formulário de recrutamento pode ser marcado como RH depois da conexão.
          </li>
        </ol>

        {loading ? (
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" />
            Verificando conexão…
          </div>
        ) : selectingMeta ? (
          <div className="space-y-4">
            <p className="text-sm">
              Escolha a Página dos anúncios. A conta de anúncios é opcional: se
              a lista vier vazia, deixe Nenhuma e conclua mesmo assim.
            </p>
            {assets && assets.pages.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                Nenhuma Página chegou neste login. Clique em Conectar de novo
                e, na Meta, marque a Página dos anúncios pelo nome.
              </p>
            ) : null}
            {assets ? (
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="meta-page">Página</Label>
                  <select
                    id="meta-page"
                    className="flex h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                    value={pageId}
                    onChange={(e) => setPageId(e.target.value)}
                    disabled={assets.pages.length === 0}
                  >
                    {assets.pages.length === 0 ? (
                      <option value="">Nenhuma página encontrada</option>
                    ) : null}
                    {assets.pages.map((page) => (
                      <option key={page.id} value={page.id}>
                        {page.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="meta-ad">Conta de anúncios</Label>
                  <select
                    id="meta-ad"
                    className="flex h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                    value={adAccountId}
                    onChange={(e) => setAdAccountId(e.target.value)}
                  >
                    <option value="">Nenhuma</option>
                    {assets.adAccounts.map((account) => (
                      <option key={account.id} value={account.id}>
                        {account.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            ) : null}
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                disabled={busy || !pageId}
                onClick={() => void handleComplete()}
              >
                {busy ? (
                  <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
                ) : null}
                Concluir conexão
              </Button>
              {assets && assets.pages.length === 0 ? (
                <Button
                  type="button"
                  variant="outline"
                  disabled={busy}
                  onClick={() => window.location.assign(metaOAuthConnectHref())}
                >
                  Conectar de novo
                </Button>
              ) : null}
              <Button
                type="button"
                variant="outline"
                disabled={busy}
                onClick={clearMetaQuery}
              >
                Cancelar
              </Button>
            </div>
          </div>
        ) : status?.connected ? (
          <div className="space-y-3">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <p className="text-sm font-medium text-emerald-700 dark:text-emerald-400">
                  Conectado
                </p>
                <p className="truncate text-sm text-muted-foreground">
                  {status?.pageName ?? "Página do Facebook"}
                  {status?.adAccountName ? ` · ${status.adAccountName}` : ""}
                </p>
              </div>
              <Button
                type="button"
                variant="outline"
                disabled={busy}
                onClick={() => setManageOpen((open) => !open)}
              >
                Gerenciar conexão
              </Button>
            </div>
            <div className="space-y-3 rounded-xl border p-3">
              <div>
                <p className="text-sm font-medium">Destino dos formulários</p>
                <p className="text-sm text-muted-foreground">
                  Escolha se cada formulário de campanha entra no RH, no pool de
                  uma equipe ou na fila de leads.
                </p>
              </div>
              {formsLoading ? (
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Carregando formulários…
                </div>
              ) : formsError ? (
                <p className="text-sm text-destructive">{formsError}</p>
              ) : forms.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  Nenhum formulário de cadastro encontrado nesta Página.
                </p>
              ) : (
                <div className="space-y-3">
                  <Input
                    value={formBusca}
                    onChange={(event) => setFormBusca(event.target.value)}
                    placeholder="Buscar formulário"
                  />
                  <MetaFormDestinoGrupos
                    forms={forms}
                    equipes={equipes}
                    rhAtivo={rhAtivo}
                    busca={formBusca}
                    savingFormId={savingFormId}
                    onDestino={(form, valor) => void alterarDestino(form, valor)}
                  />
                </div>
              )}
            </div>
            {manageOpen ? (
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  variant="outline"
                  disabled={busy}
                  onClick={() => void handleDisconnect(true)}
                >
                  <RefreshCw className="mr-1.5 h-4 w-4" />
                  Reconectar
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className="text-destructive hover:text-destructive"
                  disabled={busy}
                  onClick={() => void handleDisconnect(false)}
                >
                  <Unplug className="mr-1.5 h-4 w-4" />
                  Desconectar
                </Button>
              </div>
            ) : null}
          </div>
        ) : (
          <div className="space-y-3">
            <p className="text-sm text-muted-foreground">
              Abra o CRM em www.zoneconnection.com.br, use a conta admin da
              Página e autorize o Facebook.
            </p>
            <Button
              type="button"
              disabled={busy}
              onClick={() => {
                window.location.assign(metaOAuthConnectHref());
              }}
            >
              <Share2 className="mr-1.5 h-4 w-4" />
              Conectar Facebook
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function destinoValor(form: MetaLeadForm) {
  if (form.destino === "rh") return "rh";
  if (form.destino === "equipe" && form.equipeId) return `equipe:${form.equipeId}`;
  return "comercial";
}

function MetaFormDestinoGrupos({
  forms,
  equipes,
  rhAtivo,
  busca,
  savingFormId,
  onDestino,
}: {
  forms: MetaLeadForm[];
  equipes: Equipe[];
  rhAtivo: boolean;
  busca: string;
  savingFormId: string | null;
  onDestino: (form: MetaLeadForm, valor: string) => void;
}) {
  const termo = busca.trim().toLowerCase();
  const visiveis = termo
    ? forms.filter((form) => form.name.toLowerCase().includes(termo))
    : forms;
  const grupos = [
    ...(rhAtivo
      ? [
          {
            id: "rh",
            titulo: "RH",
            descricao: "Entram no Recrutamento, sem passar pela fila.",
            forms: visiveis.filter((form) => form.destino === "rh"),
          },
        ]
      : []),
    ...equipes.map((equipe) => ({
      id: equipe.id,
      titulo: equipe.name,
      descricao: "Entram no pool desta equipe.",
      forms: visiveis.filter(
        (form) => form.destino === "equipe" && form.equipeId === equipe.id,
      ),
    })),
    ...visiveis
      .filter(
        (form) =>
          form.destino === "equipe" &&
          form.equipeId &&
          !equipes.some((equipe) => equipe.id === form.equipeId),
      )
      .reduce<Array<{ id: string; titulo: string; descricao: string; forms: MetaLeadForm[] }>>(
        (acc, form) => {
          const id = form.equipeId as string;
          const atual = acc.find((grupo) => grupo.id === id);
          if (atual) atual.forms.push(form);
          else {
            acc.push({
              id,
              titulo: form.equipeNome || "Equipe",
              descricao: "Entram no pool desta equipe.",
              forms: [form],
            });
          }
          return acc;
        },
        [],
      ),
    {
      id: "comercial",
      titulo: "Fila de leads",
      descricao: "Seguem a distribuição atual de leads.",
      forms: visiveis.filter((form) => form.destino === "comercial"),
    },
  ];

  if (visiveis.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        Nenhum formulário com esse nome.
      </p>
    );
  }

  return (
    <div className="space-y-3">
      {grupos.map((grupo) => (
        <section key={grupo.id} className="space-y-2">
          <div className="flex items-baseline justify-between gap-2">
            <div>
              <p className="text-sm font-medium">{grupo.titulo}</p>
              <p className="text-xs text-muted-foreground">{grupo.descricao}</p>
            </div>
            <span className="text-xs text-muted-foreground">
              {grupo.forms.length}
            </span>
          </div>
          {grupo.forms.length === 0 ? (
            <p className="rounded-lg border border-dashed px-3 py-2 text-xs text-muted-foreground">
              Nenhum formulário neste destino.
            </p>
          ) : (
            <ul className="space-y-2">
              {grupo.forms.map((form) => (
                <li
                  key={form.id}
                  className="flex flex-col gap-2 rounded-lg border px-3 py-2 sm:flex-row sm:items-center sm:justify-between"
                >
                  <p className="min-w-0 truncate text-sm font-medium">{form.name}</p>
                  <Select
                    value={destinoValor(form)}
                    disabled={savingFormId === form.id}
                    onValueChange={(valor) => onDestino(form, valor)}
                  >
                    <SelectTrigger className="h-8 w-full sm:w-52">
                      <SelectValue placeholder="Destino" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="comercial">Fila de leads</SelectItem>
                      {rhAtivo ? <SelectItem value="rh">RH</SelectItem> : null}
                      {equipes.map((equipe) => (
                        <SelectItem key={equipe.id} value={`equipe:${equipe.id}`}>
                          {equipe.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </li>
              ))}
            </ul>
          )}
        </section>
      ))}
    </div>
  );
}

function GoogleConexoesCard() {
  const [status, setStatus] = useState<GoogleCalendarStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void fetchGoogleCalendarStatus()
      .then((next) => {
        if (!cancelled) setStatus(next);
      })
      .catch(() => {
        if (!cancelled) setStatus(null);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const handleDisconnect = useCallback(async (thenConnect = false) => {
    setBusy(true);
    try {
      await disconnectGoogleCalendar();
      setStatus({
        configured: true,
        connected: false,
        googleEmail: null,
      });
      if (thenConnect) {
        window.location.assign(googleCalendarConnectHref());
        return;
      }
      toast.success(
        "Google Agenda desconectada. Os eventos já criados no Google permanecem lá.",
      );
    } catch (err) {
      toast.error(
        err instanceof ApiError
          ? err.message
          : "Não foi possível desconectar o Google.",
      );
    } finally {
      setBusy(false);
    }
  }, []);

  return (
    <Card>
      <CardHeader className="flex-row flex-wrap items-center gap-2 space-y-0">
        <CardTitle className="text-base">Google Agenda</CardTitle>
        <Badge variant="secondary" className="text-[10px]">
          Em desenvolvimento
        </Badge>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="text-sm text-muted-foreground">
          Compromissos do CRM vão para o seu Google Agenda. Os eventos que
          você criou só no Google aparecem na sua agenda do sistema. Gerente
          e admin veem os compromissos do CRM, e não a sua agenda pessoal.
        </p>

        {loading ? (
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" />
            Verificando conexão…
          </div>
        ) : !status?.configured ? (
          <p className="text-sm text-muted-foreground">
            A integração Google Agenda não está disponível neste ambiente.
          </p>
        ) : status.connected ? (
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <p className="text-sm font-medium">Conectado</p>
              <p className="truncate text-sm text-muted-foreground">
                {status.googleEmail ?? "Google Agenda"}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="outline"
                disabled={busy}
                onClick={() => void handleDisconnect(true)}
              >
                <RefreshCw className="mr-1.5 h-4 w-4" />
                Trocar conta
              </Button>
              <Button
                type="button"
                variant="outline"
                className="text-destructive hover:text-destructive"
                disabled={busy}
                onClick={() => void handleDisconnect(false)}
              >
                <Unplug className="mr-1.5 h-4 w-4" />
                Desconectar
              </Button>
            </div>
          </div>
        ) : (
          <Button
            type="button"
            disabled={busy}
            onClick={() => {
              window.location.assign(googleCalendarConnectHref());
            }}
          >
            <CalendarDays className="mr-1.5 h-4 w-4" />
            Conectar Google Agenda
          </Button>
        )}
      </CardContent>
    </Card>
  );
}

function OruloConexoesCard({ callbackCode }: { callbackCode?: string }) {
  const user = getSession();
  const isAdmin = user?.role === "admin" || user?.role === "super_admin";
  const [status, setStatus] = useState<OruloStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [clientId, setClientId] = useState("");
  const [clientSecret, setClientSecret] = useState("");

  useEffect(() => {
    let cancelled = false;
    void fetchOruloStatus()
      .then((next) => {
        if (!cancelled) setStatus(next);
      })
      .catch(() => {
        if (!cancelled) setStatus(null);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!callbackCode) return;
    let cancelled = false;
    setBusy(true);
    void completeOruloOAuth(callbackCode)
      .then(() => {
        if (!cancelled) toast.success("Órulo autorizada para dados comerciais.");
      })
      .catch((err) => {
        toast.error(
          err instanceof ApiError
            ? err.message
            : "Não foi possível concluir a autorização Órulo.",
        );
      })
      .finally(() => {
        if (!cancelled) setBusy(false);
      });
    return () => {
      cancelled = true;
    };
  }, [callbackCode]);

  async function handleConnect(e: React.FormEvent) {
    e.preventDefault();
    if (!clientId.trim() || !clientSecret.trim()) {
      toast.error("Informe Client ID e Secret da Órulo.");
      return;
    }
    setBusy(true);
    try {
      await connectOrulo({
        clientId: clientId.trim(),
        clientSecret: clientSecret.trim(),
      });
      const next = await fetchOruloStatus();
      setStatus(next);
      setClientSecret("");
      toast.success("Órulo conectada. A sincronização do catálogo começou.");
    } catch (err) {
      toast.error(
        err instanceof ApiError
          ? err.message
          : "Não foi possível conectar a Órulo.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Órulo — catálogo de imóveis</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="text-sm text-muted-foreground">
          Importa empreendimentos do catálogo da Órulo, atualiza via webhook e
          envia os links de publicação. Comissão, contatos comerciais e arquivos
          de venda só abrem em tempo real depois que cada corretor autoriza
          (oruloEndUserAuth) — esses dados não ficam gravados no CRM.
        </p>

        {loading ? (
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" />
            Verificando conexão…
          </div>
        ) : status?.connected ? (
          <div className="space-y-3">
            <p className="text-sm">
              Conectada · Client ID {status.connection?.clientId}
              {status.connection?.syncing ? " · sincronizando…" : ""}
            </p>
            <p className="text-sm text-muted-foreground">
              {(status.buildingCount ?? 0) === 0
                ? "Nenhum empreendimento importado ainda. Depois da sync, eles aparecem em Catálogo → Imóveis."
                : `${status.buildingCount} empreendimento(s) da Órulo no catálogo.`}
              {status.connection?.lastFullSyncAt
                ? ` Última sync: ${new Date(status.connection.lastFullSyncAt).toLocaleString("pt-BR")}.`
                : ""}
            </p>
            {status.connection?.lastError ? (
              <p className="text-sm text-destructive">
                {status.connection.lastError}
              </p>
            ) : null}
            {status.webhookUrl ? (
              <p className="text-xs text-muted-foreground">
                URL de webhook para o time da Órulo:{" "}
                <code className="rounded bg-muted px-1">{status.webhookUrl}</code>
              </p>
            ) : null}
            {status.oauthRedirectUri ? (
              <p className="text-xs text-muted-foreground">
                Informe esta redirect URI ao time de integrações da Órulo
                (HTTPS em produção):{" "}
                <code className="rounded bg-muted px-1">
                  {status.oauthRedirectUri}
                </code>
                {status.endUserAuthorized
                  ? " · Você já autorizou os dados comerciais neste usuário."
                  : " · Você ainda não autorizou os dados comerciais neste usuário."}
              </p>
            ) : null}
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="outline"
                disabled={busy}
                onClick={() => {
                  setBusy(true);
                  void syncOrulo()
                    .then(async () => {
                      toast.success("Sincronização iniciada. Aguarde alguns segundos.");
                      for (let i = 0; i < 20; i += 1) {
                        await new Promise((r) => setTimeout(r, 2000));
                        const next = await fetchOruloStatus();
                        setStatus(next);
                        if (!next.connection?.syncing) {
                          if (next.connection?.lastError) {
                            toast.error(next.connection.lastError);
                          } else if ((next.buildingCount ?? 0) > 0) {
                            toast.success(
                              `${next.buildingCount} empreendimento(s) importados. Abra Catálogo → Imóveis.`,
                            );
                          } else {
                            toast.message(
                              "Sync terminou sem empreendimentos. Esse Client ID pode não ter distribuição na Órulo.",
                            );
                          }
                          break;
                        }
                      }
                    })
                    .catch((err) =>
                      toast.error(
                        err instanceof ApiError
                          ? err.message
                          : "Falha ao sincronizar.",
                      ),
                    )
                    .finally(() => setBusy(false));
                }}
              >
                <RefreshCw className="mr-1.5 h-4 w-4" />
                Sincronizar agora
              </Button>
              <Button
                type="button"
                variant="outline"
                disabled={busy}
                onClick={() => {
                  void startOruloEndUserOAuth("/configuracoes?secao=conta&item=conexoes")
                    .catch((err) =>
                      toast.error(
                        err instanceof ApiError
                          ? err.message
                          : "Falha ao abrir autorização.",
                      ),
                    );
                }}
              >
                {status.endUserAuthorized
                  ? "Reautorizar dados comerciais"
                  : "Autorizar corretor (dados comerciais)"}
              </Button>
              {isAdmin ? (
                <Button
                  type="button"
                  variant="outline"
                  className="text-destructive hover:text-destructive"
                  disabled={busy}
                  onClick={() => {
                    setBusy(true);
                    void disconnectOrulo()
                      .then(() => {
                        setStatus({
                          connected: false,
                          connection: null,
                          webhookUrl: status.webhookUrl,
                          oauthRedirectUri: status.oauthRedirectUri,
                          buildingCount: 0,
                          endUserAuthorized: false,
                        });
                        toast.success("Órulo desconectada.");
                      })
                      .catch((err) =>
                        toast.error(
                          err instanceof ApiError
                            ? err.message
                            : "Não foi possível desconectar.",
                        ),
                      )
                      .finally(() => setBusy(false));
                  }}
                >
                  <Unplug className="mr-1.5 h-4 w-4" />
                  Desconectar
                </Button>
              ) : null}
            </div>
          </div>
        ) : isAdmin ? (
          <form className="grid gap-3 sm:grid-cols-2" onSubmit={(e) => void handleConnect(e)}>
            <div className="space-y-1.5">
              <Label htmlFor="orulo-client">Client ID</Label>
              <Input
                id="orulo-client"
                value={clientId}
                onChange={(e) => setClientId(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="orulo-secret">Client Secret</Label>
              <Input
                id="orulo-secret"
                type="password"
                value={clientSecret}
                onChange={(e) => setClientSecret(e.target.value)}
              />
            </div>
            <div className="sm:col-span-2">
              <Button type="submit" disabled={busy}>
                {busy ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : null}
                Conectar Órulo
              </Button>
            </div>
          </form>
        ) : (
          <p className="text-sm text-muted-foreground">
            Peça ao administrador para cadastrar as credenciais da Órulo.
          </p>
        )}
      </CardContent>
    </Card>
  );
}

const DISPLAY_ADDRESS_OPTIONS = [
  { value: "Neighborhood", label: "Só o bairro" },
  { value: "Street", label: "Rua, sem número" },
  { value: "All", label: "Endereço completo" },
] as const;

function GrupoZapConexoesCard() {
  const user = getSession();
  const isAdmin = user?.role === "admin" || user?.role === "super_admin";
  const [status, setStatus] = useState<GrupoZapStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void fetchGrupoZapStatus()
      .then((next) => {
        if (!cancelled) setStatus(next);
      })
      .catch(() => {
        if (!cancelled) setStatus(null);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  async function copy(value: string) {
    try {
      await navigator.clipboard.writeText(value);
      toast.success("Endereço copiado.");
    } catch {
      toast.error("Não foi possível copiar.");
    }
  }

  async function handleConnect() {
    setBusy(true);
    try {
      const next = await connectGrupoZap();
      setStatus(next);
      toast.success("Grupo OLX conectado. Cadastre as URLs no Canal Pro.");
    } catch (err) {
      toast.error(
        err instanceof ApiError
          ? err.message
          : "Não foi possível conectar o Grupo OLX.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function handleDisconnect() {
    setBusy(true);
    try {
      const next = await disconnectGrupoZap();
      setStatus(next);
      toast.success("Grupo OLX desconectado.");
    } catch (err) {
      toast.error(
        err instanceof ApiError
          ? err.message
          : "Não foi possível desconectar o Grupo OLX.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function handleDisplay(value: GrupoZapStatus["displayAddress"]) {
    setBusy(true);
    try {
      const next = await updateGrupoZapDisplayAddress(value);
      setStatus(next);
    } catch (err) {
      toast.error(
        err instanceof ApiError
          ? err.message
          : "Não foi possível salvar a exibição do endereço.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-3 space-y-0">
        <CardTitle className="text-base">OLX, ZAP e Viva Real</CardTitle>
        {status?.connected ? (
          <Badge>Conectado</Badge>
        ) : (
          <Badge variant="secondary">Desconectado</Badge>
        )}
      </CardHeader>
      <CardContent className="space-y-4 text-sm">
        <p className="text-muted-foreground">
          Publica os imóveis disponíveis para venda no Canal Pro e recebe os
          contatos no funil. A chave de segurança vem do Grupo OLX na
          homologação (<code>GRUPOZAP_SECRET_KEY</code>).
        </p>
        {loading ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : status?.connected ? (
          <div className="space-y-3">
            {!status.secretConfigured ? (
              <p className="text-amber-700">
                A SECRET_KEY ainda não está no servidor. Os webhooks respondem
                indisponível até ela ser configurada.
              </p>
            ) : null}
            <UrlRow label="Feed de anúncios (XML)" value={status.feedUrl} onCopy={copy} />
            <UrlRow label="Webhook de leads" value={status.leadUrl} onCopy={copy} />
            <UrlRow label="Webhook do relatório" value={status.reportUrl} onCopy={copy} />
            <p className="text-muted-foreground">
              {status.publishableCount} imóvel(is) pronto(s) para o XML. O
              portal exige CEP, preço, área, banheiros quando o tipo pede, e no
              mínimo 5 fotos JPG.
            </p>
            {isAdmin ? (
              <div className="space-y-1.5">
                <Label htmlFor="grupozap-address">O que o portal mostra do endereço</Label>
                <select
                  id="grupozap-address"
                  className="flex h-9 w-full rounded-full border border-input bg-transparent px-3 text-sm"
                  value={status.displayAddress}
                  disabled={busy}
                  onChange={(event) =>
                    void handleDisplay(
                      event.target.value as GrupoZapStatus["displayAddress"],
                    )
                  }
                >
                  {DISPLAY_ADDRESS_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>
            ) : null}
            {status.blocked.length > 0 ? (
              <ul className="space-y-1 text-muted-foreground">
                {status.blocked.slice(0, 8).map((item) => (
                  <li key={item.imovelId}>
                    <span className="text-foreground">{item.titulo}</span>
                    {": "}
                    {item.reasons[0]}
                  </li>
                ))}
              </ul>
            ) : null}
            {status.issues.length > 0 ? (
              <ul className="space-y-1 text-muted-foreground">
                {status.issues.slice(0, 8).map((issue) => (
                  <li key={`${issue.imovelId}-${issue.message}`}>
                    {issue.level === "error" ? "Erro" : "Aviso"} no anúncio:{" "}
                    {issue.message}
                  </li>
                ))}
              </ul>
            ) : null}
            {isAdmin ? (
              <Button
                type="button"
                variant="outline"
                disabled={busy}
                onClick={() => void handleDisconnect()}
              >
                {busy ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : null}
                Desconectar
              </Button>
            ) : null}
          </div>
        ) : isAdmin ? (
          <Button type="button" disabled={busy} onClick={() => void handleConnect()}>
            {busy ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : null}
            Conectar Grupo OLX
          </Button>
        ) : (
          <p className="text-muted-foreground">
            Peça ao administrador para conectar o Grupo OLX.
          </p>
        )}
      </CardContent>
    </Card>
  );
}

function UrlRow({
  label,
  value,
  onCopy,
}: {
  label: string;
  value: string | null;
  onCopy: (value: string) => void;
}) {
  return (
    <div className="space-y-1">
      <p className="font-medium">{label}</p>
      {value ? (
        <div className="flex items-center gap-2">
          <code className="flex-1 truncate rounded bg-muted px-2 py-1 text-xs">
            {value}
          </code>
          <Button type="button" variant="outline" size="sm" onClick={() => onCopy(value)}>
            Copiar
          </Button>
        </div>
      ) : (
        <p className="text-muted-foreground">
          Defina BACKEND_PUBLIC_URL na API para montar o endereço público.
        </p>
      )}
    </div>
  );
}
