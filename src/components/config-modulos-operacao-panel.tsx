import { useCallback, useEffect, useState } from "react";
import { useRouter } from "@tanstack/react-router";
import { Briefcase, Building2, ClipboardList, Eye, Home, Key, MessageCircle, UserX, Users } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { ApiError } from "@/lib/api";
import { fetchMe, getSession, patchSessionTenantModules } from "@/lib/auth";
import { useLeads } from "@/lib/leads-store";
import {
  fetchTenantOperationModules,
  updateTenantOperationModules,
  type TenantOperationModules,
} from "@/lib/tenant-company-api";
import { ConfigHideClientesMenuCard } from "@/components/config-hide-clientes-menu-card";
import { ConfigPrevisaoSubordinadosCard } from "@/components/config-previsao-subordinados-card";
import { toast } from "sonner";

const CARDS: Array<{
  key: keyof TenantOperationModules;
  title: string;
  description: string;
  icon: typeof Home;
  locked?: boolean;
}> = [
  {
    key: "comercial",
    title: "Comercial",
    description: "Leads, funil e triagem. Fica sempre no seletor do menu.",
    icon: Building2,
    locked: true,
  },
  {
    key: "captacao",
    title: "Captação de Imóveis",
    description: "Proprietários, imóveis e o funil de captação.",
    icon: Home,
  },
  {
    key: "rh",
    title: "RH",
    description: "Recrutamento, equipe, agenda e modelos de contrato.",
    icon: Briefcase,
  },
];

export function ConfigModulosOperacaoPanel() {
  const router = useRouter();
  const { refresh: refreshLeads } = useLeads();
  const [ops, setOps] = useState<TenantOperationModules | null>(null);
  const [muralChaves, setMuralChaves] = useState(false);
  const [adminVerClientes, setAdminVerClientes] = useState(false);
  const [gerenteVerLeadsGerais, setGerenteVerLeadsGerais] = useState(false);
  const [gerenteVerLeadsPerdidos, setGerenteVerLeadsPerdidos] = useState(false);
  const [whatsappStaffCanSend, setWhatsappStaffCanSend] = useState(false);
  const [ozapConectado, setOzapConectado] = useState(
    getSession()?.tenant?.hasOzapConnection === true,
  );
  const [fichaAnaliseGuiada, setFichaAnaliseGuiada] = useState(false);
  const [vendaDiretaFunil, setVendaDiretaFunil] = useState(false);
  const [leadsFrios, setLeadsFrios] = useState(false);
  const [loading, setLoading] = useState(true);
  const [savingKey, setSavingKey] = useState<string | null>(null);
  const session = getSession();
  const isAdmin = session?.role === "admin";
  const isSolo = session?.tenant?.plano === "solo";
  const muralOpsAtivas = Boolean(
    ops?.captacao || ops?.imoveisUsados,
  );

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [data, me] = await Promise.all([
        fetchTenantOperationModules(),
        fetchMe().catch(() => null),
      ]);
      setOzapConectado(me?.tenant?.hasOzapConnection === true);
      setOps(data.operations);
      setMuralChaves(data.muralChaves === true);
      setAdminVerClientes(data.adminVerClientesCorretor === true);
      setGerenteVerLeadsGerais(data.gerenteVerLeadsGerais === true);
      setGerenteVerLeadsPerdidos(data.gerenteVerLeadsPerdidos === true);
      setWhatsappStaffCanSend(data.whatsappStaffCanSend === true);
      setFichaAnaliseGuiada(data.fichaAnaliseGuiada === true);
      setVendaDiretaFunil(data.vendaDiretaFunil === true);
      setLeadsFrios(data.leadsFrios === true);
    } catch (err) {
      toast.error(
        err instanceof ApiError
          ? err.message
          : "Não foi possível carregar as operações.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function toggle(key: "captacao" | "imoveisUsados" | "rh") {
    if (!ops || !isAdmin) return;
    const next = !ops[key];
    setSavingKey(key);
    try {
      const data = await updateTenantOperationModules({ [key]: next });
      setOps(data.operations);
      setMuralChaves(data.muralChaves === true);
      patchSessionTenantModules(data.modules);
      await fetchMe();
      await router.invalidate();
      toast.success(
        next
          ? "Operação ativada. Os funis já cadastrados continuam disponíveis."
          : "Operação desativada. Nada foi apagado — o funil permanece no cadastro.",
      );
    } catch (err) {
      toast.error(
        err instanceof ApiError
          ? err.message
          : "Não foi possível atualizar a operação.",
      );
    } finally {
      setSavingKey(null);
    }
  }

  async function toggleMuralChaves(checked: boolean) {
    if (!isAdmin) return;
    if (checked && !muralOpsAtivas) {
      toast.error(
        "Ative Captação para usar o Mural de Chaves.",
      );
      return;
    }
    setMuralChaves(checked);
    setSavingKey("muralChaves");
    try {
      const data = await updateTenantOperationModules({
        muralChavesOptIn: checked,
      });
      setOps(data.operations);
      setMuralChaves(data.muralChaves === true);
      patchSessionTenantModules(data.modules);
      await fetchMe();
      await router.invalidate();
      toast.success(
        checked
          ? "Mural de Chaves ativado. Ele aparece em Gestão."
          : "Mural de Chaves oculto. As chaves cadastradas continuam salvas.",
      );
    } catch (err) {
      setMuralChaves(!checked);
      toast.error(
        err instanceof ApiError
          ? err.message
          : "Não foi possível atualizar o Mural de Chaves.",
      );
    } finally {
      setSavingKey(null);
    }
  }

  async function toggleFichaAnaliseGuiada(checked: boolean) {
    if (!isAdmin) return;
    setFichaAnaliseGuiada(checked);
    if (checked) setVendaDiretaFunil(false);
    setSavingKey("fichaAnaliseGuiada");
    try {
      const data = await updateTenantOperationModules({
        fichaAnaliseGuiada: checked,
      });
      setFichaAnaliseGuiada(data.fichaAnaliseGuiada === true);
      setVendaDiretaFunil(data.vendaDiretaFunil === true);
      patchSessionTenantModules(data.modules);
      await fetchMe();
      toast.success(
        checked
          ? "Ao levar um lead para análise, a ficha de documentação passa a ser obrigatória."
          : "A análise volta ao jeito de hoje, sem exigir a ficha na hora.",
      );
    } catch (err) {
      setFichaAnaliseGuiada(!checked);
      if (checked) setVendaDiretaFunil(vendaDiretaFunil);
      toast.error(
        err instanceof ApiError
          ? err.message
          : "Não foi possível atualizar a ficha da análise.",
      );
    } finally {
      setSavingKey(null);
    }
  }

  async function toggleWhatsappStaffCanSend(checked: boolean) {
    if (!isAdmin) return;
    setWhatsappStaffCanSend(checked);
    setSavingKey("whatsappStaffCanSend");
    try {
      const data = await updateTenantOperationModules({
        whatsappStaffCanSend: checked,
      });
      setOps(data.operations);
      setWhatsappStaffCanSend(data.whatsappStaffCanSend === true);
      patchSessionTenantModules(data.modules);
      await fetchMe();
      await router.invalidate();
      toast.success(
        checked
          ? "Corretores e demais perfis abaixo de gerente podem enviar no WhatsApp."
          : "Somente admin e gerente enviam no WhatsApp.",
      );
    } catch (err) {
      setWhatsappStaffCanSend(!checked);
      toast.error(
        err instanceof ApiError
          ? err.message
          : "Não foi possível atualizar o envio no WhatsApp.",
      );
    } finally {
      setSavingKey(null);
    }
  }

  async function toggleGerenteVerLeadsGerais(checked: boolean) {
    if (!isAdmin) return;
    setGerenteVerLeadsGerais(checked);
    setSavingKey("gerenteVerLeadsGerais");
    try {
      const data = await updateTenantOperationModules({
        gerenteVerLeadsGerais: checked,
      });
      setOps(data.operations);
      setGerenteVerLeadsGerais(data.gerenteVerLeadsGerais === true);
      patchSessionTenantModules(data.modules);
      await fetchMe();
      await refreshLeads({ silent: true });
      await router.invalidate();
      toast.success(
        checked
          ? "Gerentes passam a ver os leads das outras equipes e os leads gerais."
          : "Gerentes voltam a ver só a própria equipe, sem o pool geral.",
      );
    } catch (err) {
      setGerenteVerLeadsGerais(!checked);
      toast.error(
        err instanceof ApiError
          ? err.message
          : "Não foi possível atualizar a visibilidade dos gerentes.",
      );
    } finally {
      setSavingKey(null);
    }
  }

  async function toggleGerenteVerLeadsPerdidos(checked: boolean) {
    if (!isAdmin) return;
    setGerenteVerLeadsPerdidos(checked);
    setSavingKey("gerenteVerLeadsPerdidos");
    try {
      const data = await updateTenantOperationModules({
        gerenteVerLeadsPerdidos: checked,
      });
      setOps(data.operations);
      setGerenteVerLeadsPerdidos(data.gerenteVerLeadsPerdidos === true);
      patchSessionTenantModules(data.modules);
      await fetchMe();
      await router.invalidate();
      toast.success(
        checked
          ? "Gerentes passam a ter acesso total aos leads perdidos."
          : "Leads perdidos voltam a ficar só com o administrador.",
      );
    } catch (err) {
      setGerenteVerLeadsPerdidos(!checked);
      toast.error(
        err instanceof ApiError
          ? err.message
          : "Não foi possível atualizar o acesso dos gerentes aos leads perdidos.",
      );
    } finally {
      setSavingKey(null);
    }
  }

  async function toggleAdminVerClientes(checked: boolean) {
    if (!isAdmin) return;
    setAdminVerClientes(checked);
    setSavingKey("adminVerClientesCorretor");
    try {
      const data = await updateTenantOperationModules({
        adminVerClientesCorretor: checked,
      });
      setOps(data.operations);
      setAdminVerClientes(data.adminVerClientesCorretor === true);
      patchSessionTenantModules(data.modules);
      await fetchMe();
      await refreshLeads({ silent: true });
      await router.invalidate();
      toast.success(
        checked
          ? "Você passa a ver os clientes dos corretores na lista, no Funil geral e no Funil de Clientes."
          : "A lista e os funis voltam a mostrar só a sua carteira de clientes.",
      );
    } catch (err) {
      setAdminVerClientes(!checked);
      toast.error(
        err instanceof ApiError
          ? err.message
          : "Não foi possível atualizar a visibilidade dos clientes.",
      );
    } finally {
      setSavingKey(null);
    }
  }

  async function toggleLeadsFrios(checked: boolean) {
    if (!isAdmin) return;
    setLeadsFrios(checked);
    setSavingKey("leadsFrios");
    try {
      const data = await updateTenantOperationModules({ leadsFrios: checked });
      setLeadsFrios(data.leadsFrios === true);
      patchSessionTenantModules(data.modules);
      await fetchMe();
      await router.invalidate();
      toast.success(
        checked
          ? "Leads frios ativado. A base aparece no menu."
          : "Leads frios desativado. A base sai do menu.",
      );
    } catch (err) {
      setLeadsFrios(!checked);
      toast.error(
        err instanceof ApiError
          ? err.message
          : "Não foi possível atualizar os leads frios.",
      );
    } finally {
      setSavingKey(null);
    }
  }

  async function toggleVendaDiretaFunil(checked: boolean) {
    if (!isAdmin) return;
    setVendaDiretaFunil(checked);
    if (checked) setFichaAnaliseGuiada(false);
    setSavingKey("vendaDiretaFunil");
    try {
      const data = await updateTenantOperationModules({
        vendaDiretaFunil: checked,
      });
      setVendaDiretaFunil(data.vendaDiretaFunil === true);
      setFichaAnaliseGuiada(data.fichaAnaliseGuiada === true);
      patchSessionTenantModules(data.modules);
      await fetchMe();
      toast.success(
        checked
          ? "O funil passa a registrar análise, aprovação e venda sem a ficha de documentação."
          : "A venda pelo funil volta a depender da ficha, quando ela estiver ativa.",
      );
    } catch (err) {
      setVendaDiretaFunil(!checked);
      if (checked) setFichaAnaliseGuiada(fichaAnaliseGuiada);
      toast.error(
        err instanceof ApiError
          ? err.message
          : "Não foi possível atualizar a venda pelo funil.",
      );
    } finally {
      setSavingKey(null);
    }
  }

  return (
    <div className="space-y-8">
      <ConfigPrevisaoSubordinadosCard />
      <section className="space-y-3">
        <div>
          <h2 className="text-sm font-semibold">Operações</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            O que aparece no seletor do menu. Desativar só esconde o acesso;
            funis e dados continuam salvos.
          </p>
        </div>
      {loading && (
        <p className="text-sm text-muted-foreground">Carregando…</p>
      )}
      <div className="grid gap-3 md:grid-cols-2">
        {CARDS.map((card) => {
          const Icon = card.icon;
          const on = ops ? ops[card.key] : card.key === "comercial" || card.key === "rh";
          return (
            <Card key={card.key}>
              <CardHeader className="flex-row items-start gap-3 space-y-0">
                <div className="rounded-lg border bg-muted/40 p-2">
                  <Icon className="h-5 w-5 text-brand-accent" />
                </div>
                <div className="min-w-0 flex-1">
                  <CardTitle className="text-base">{card.title}</CardTitle>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {card.description}
                  </p>
                </div>
              </CardHeader>
              <CardContent className="flex items-center justify-between gap-3">
                <Badge variant={on ? "default" : "secondary"}>
                  {on ? "Ativado" : "Desativado"}
                </Badge>
                {card.locked ? (
                  <span className="text-xs text-muted-foreground">
                    Sempre ativo no CRM
                  </span>
                ) : (
                  <div className="flex items-center gap-2">
                    <Switch
                      checked={on}
                      disabled={!ops || !isAdmin || savingKey === card.key}
                      onCheckedChange={() =>
                        void toggle(
                          card.key as "captacao" | "imoveisUsados" | "rh",
                        )
                      }
                    />
                    <Button
                      type="button"
                      size="sm"
                      variant={on ? "outline" : "default"}
                      disabled={!ops || !isAdmin || savingKey === card.key}
                      onClick={() =>
                        void toggle(
                          card.key as "captacao" | "imoveisUsados" | "rh",
                        )
                      }
                    >
                      {on ? "Desativar" : "Ativar"}
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          );
        })}
        <Card>
          <CardHeader className="flex-row items-start gap-3 space-y-0">
            <div className="rounded-lg border bg-muted/40 p-2">
              <Key className="h-5 w-5 text-brand-accent" />
            </div>
            <div className="min-w-0 flex-1">
              <CardTitle className="text-base">Mural de Chaves</CardTitle>
              <p className="mt-1 text-sm text-muted-foreground">
                Quem está com cada chave. Só aparece em Gestão com Captação ligada.
              </p>
            </div>
          </CardHeader>
          <CardContent className="flex items-center justify-between gap-3">
            <Badge
              variant={muralChaves && muralOpsAtivas ? "default" : "secondary"}
            >
              {muralChaves && muralOpsAtivas ? "Ativado" : "Desativado"}
            </Badge>
            <div className="flex items-center gap-2">
              <Switch
                checked={muralChaves && muralOpsAtivas}
                disabled={!isAdmin || !muralOpsAtivas || savingKey === "muralChaves"}
                onCheckedChange={(checked) => void toggleMuralChaves(checked)}
                aria-label="Ativar Mural de Chaves"
              />
              <Button
                type="button"
                size="sm"
                variant={muralChaves && muralOpsAtivas ? "outline" : "default"}
                disabled={!isAdmin || !muralOpsAtivas || savingKey === "muralChaves"}
                onClick={() => void toggleMuralChaves(!(muralChaves && muralOpsAtivas))}
              >
                {muralChaves ? "Desativar" : "Ativar"}
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
      </section>

      <section className="space-y-3">
        <div>
          <h2 className="text-sm font-semibold">Preferências</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Ajustes da operação que não criam um item novo no seletor do menu.
          </p>
        </div>
        <div className="grid gap-3 md:grid-cols-2">
        {!isSolo ? <ConfigHideClientesMenuCard /> : null}
        {isAdmin && !isSolo ? (
          <Card>
            <CardHeader className="flex-row items-start gap-3 space-y-0">
              <div className="rounded-lg border bg-muted/40 p-2">
                <Eye className="h-5 w-5 text-brand-accent" />
              </div>
              <div className="min-w-0 flex-1">
                <CardTitle className="text-base">
                  Ver clientes dos corretores
                </CardTitle>
                <p className="mt-1 text-sm text-muted-foreground">
                  Quando ativo, o administrador vê a própria carteira e a dos
                  corretores em Clientes, no Funil de Clientes e também no Funil
                  geral. Os cards de cliente ficam identificados.
                </p>
              </div>
            </CardHeader>
            <CardContent className="flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-medium">Mostrar carteiras</p>
                <p className="text-xs text-muted-foreground">
                  Só o admin do tenant. Corretores continuam vendo só os
                  próprios clientes, e o Funil geral dos demais usuários não
                  mistura carteira de cliente.
                </p>
              </div>
              <Switch
                checked={adminVerClientes}
                disabled={savingKey === "adminVerClientesCorretor"}
                onCheckedChange={(checked) =>
                  void toggleAdminVerClientes(checked)
                }
                aria-label="Ver clientes dos corretores"
              />
            </CardContent>
          </Card>
        ) : null}
        {isAdmin && ozapConectado ? (
          <Card>
            <CardHeader className="flex-row items-start gap-3 space-y-0">
              <div className="rounded-lg border bg-muted/40 p-2">
                <MessageCircle className="h-5 w-5 text-brand-accent" />
              </div>
              <div className="min-w-0 flex-1">
                <CardTitle className="text-base">
                  Envio no WhatsApp
                </CardTitle>
                <p className="mt-1 text-sm text-muted-foreground">
                  Libera corretor, trainee e demais perfis abaixo de gerente
                  para escrever no inbox e na ficha do lead. Admin e gerente
                  já enviam.
                </p>
              </div>
            </CardHeader>
            <CardContent className="flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-medium">Equipe pode enviar</p>
                <p className="text-xs text-muted-foreground">
                  Há pelo menos uma instância OZap nesta imobiliária.
                </p>
              </div>
              <Switch
                checked={whatsappStaffCanSend}
                disabled={savingKey === "whatsappStaffCanSend"}
                onCheckedChange={(checked) =>
                  void toggleWhatsappStaffCanSend(checked)
                }
                aria-label="Liberar envio no WhatsApp para a equipe"
              />
            </CardContent>
          </Card>
        ) : null}
        {isAdmin && !isSolo ? (
          <Card>
            <CardHeader className="flex-row items-start gap-3 space-y-0">
              <div className="rounded-lg border bg-muted/40 p-2">
                <Users className="h-5 w-5 text-brand-accent" />
              </div>
              <div className="min-w-0 flex-1">
                <CardTitle className="text-base">
                  Gerentes veem os novos leads
                </CardTitle>
                <p className="mt-1 text-sm text-muted-foreground">
                  Quando ativo, o gerente também vê os leads que ainda não
                  foram para nenhuma equipe. Desligado, ele fica só na própria
                  equipe. Leads de outras equipes continuam ocultos.
                </p>
              </div>
            </CardHeader>
            <CardContent className="flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-medium">Mostrar novos leads ao gerente</p>
                <p className="text-xs text-muted-foreground">
                  Só o admin controla. Corretores continuam vendo apenas a
                  própria carteira.
                </p>
              </div>
              <Switch
                checked={gerenteVerLeadsGerais}
                disabled={savingKey === "gerenteVerLeadsGerais"}
                onCheckedChange={(checked) =>
                  void toggleGerenteVerLeadsGerais(checked)
                }
                aria-label="Gerentes veem os novos leads sem equipe"
              />
            </CardContent>
          </Card>
        ) : null}
        {isAdmin && !isSolo ? (
          <Card>
            <CardHeader className="flex-row items-start gap-3 space-y-0">
              <div className="rounded-lg border bg-muted/40 p-2">
                <UserX className="h-5 w-5 text-brand-accent" />
              </div>
              <div className="min-w-0 flex-1">
                <CardTitle className="text-base">
                  Gerentes acessam leads perdidos
                </CardTitle>
                <p className="mt-1 text-sm text-muted-foreground">
                  Quando ativo, o gerente vê todos os leads perdidos da
                  imobiliária, abre a ficha, restaura e exclui. Desligado, essa
                  tela fica só com o administrador.
                </p>
              </div>
            </CardHeader>
            <CardContent className="flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-medium">Liberar leads perdidos ao gerente</p>
                <p className="text-xs text-muted-foreground">
                  Nasce desligado. Só o admin controla. Corretores continuam
                  sem essa tela.
                </p>
              </div>
              <Switch
                checked={gerenteVerLeadsPerdidos}
                disabled={savingKey === "gerenteVerLeadsPerdidos"}
                onCheckedChange={(checked) =>
                  void toggleGerenteVerLeadsPerdidos(checked)
                }
                aria-label="Liberar acesso total dos gerentes aos leads perdidos"
              />
            </CardContent>
          </Card>
        ) : null}
        {isAdmin ? (
          <Card>
            <CardHeader className="flex-row items-start gap-3 space-y-0">
              <div className="rounded-lg border bg-muted/40 p-2">
                <ClipboardList className="h-5 w-5 text-brand-accent" />
              </div>
              <div className="min-w-0 flex-1">
                <CardTitle className="text-base">
                  Ficha ao entrar na análise
                </CardTitle>
                <p className="mt-1 text-sm text-muted-foreground">
                  Quando ativo, levar um lead para análise pede construtora e
                  empreendimento e abre a ficha de documentação. Aprovado,
                  reprovado e venda atualizam essa mesma ficha. Desligado, a
                  análise continua do jeito de hoje.
                </p>
              </div>
            </CardHeader>
            <CardContent className="flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-medium">Exigir a ficha na análise</p>
                <p className="text-xs text-muted-foreground">
                  Cada pessoa edita só a ficha que ela mesma abriu.
                </p>
              </div>
              <Switch
                checked={fichaAnaliseGuiada && !vendaDiretaFunil}
                disabled={savingKey === "fichaAnaliseGuiada"}
                onCheckedChange={(checked) => void toggleFichaAnaliseGuiada(checked)}
                aria-label="Exigir ficha de documentação na análise"
              />
            </CardContent>
          </Card>
        ) : null}
        {isAdmin ? (
          <Card>
            <CardHeader className="flex-row items-start gap-3 space-y-0">
              <div className="rounded-lg border bg-muted/40 p-2">
                <ClipboardList className="h-5 w-5 text-brand-accent" />
              </div>
              <div className="min-w-0 flex-1">
                <CardTitle className="text-base">Leads frios</CardTitle>
                <p className="mt-1 text-sm text-muted-foreground">
                  Base compartilhada para subir planilha. O corretor puxa os
                  leads para a própria carteira. Desligado, o menu some e a
                  base não abre.
                </p>
              </div>
            </CardHeader>
            <CardContent className="flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-medium">Ativar leads frios</p>
                <p className="text-xs text-muted-foreground">
                  Nasce desligado. Só aparece depois que o administrador liga.
                </p>
              </div>
              <Switch
                checked={leadsFrios}
                disabled={savingKey === "leadsFrios"}
                onCheckedChange={(checked) => void toggleLeadsFrios(checked)}
                aria-label="Ativar base de leads frios"
              />
            </CardContent>
          </Card>
        ) : null}
        {isAdmin ? (
          <Card>
            <CardHeader className="flex-row items-start gap-3 space-y-0">
              <div className="rounded-lg border bg-muted/40 p-2">
                <ClipboardList className="h-5 w-5 text-brand-accent" />
              </div>
              <div className="min-w-0 flex-1">
                <CardTitle className="text-base">
                  Venda direto pelo funil
                </CardTitle>
                <p className="mt-1 text-sm text-muted-foreground">
                  Quando ativo, a ficha de documentação deixa de ser obrigatória.
                  Análise pede o empreendimento, aprovado só muda a etapa e a
                  venda pede VGV, data e empreendimento. A venda aparece no
                  módulo de Vendas. Ligar esta opção desliga a ficha na análise.
                </p>
              </div>
            </CardHeader>
            <CardContent className="flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-medium">Registrar venda sem ficha</p>
                <p className="text-xs text-muted-foreground">
                  A proposta continua opcional e pode ser pulada até a venda.
                </p>
              </div>
              <Switch
                checked={vendaDiretaFunil && !fichaAnaliseGuiada}
                disabled={savingKey === "vendaDiretaFunil"}
                onCheckedChange={(checked) => void toggleVendaDiretaFunil(checked)}
                aria-label="Registrar venda pelo funil sem ficha de documentação"
              />
            </CardContent>
          </Card>
        ) : null}
        </div>
      </section>
    </div>
  );
}
