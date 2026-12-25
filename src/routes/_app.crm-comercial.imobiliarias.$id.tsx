import { createFileRoute, useNavigate, useRouter } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import {
  ArrowLeft,
  Building2,
  Check,
  ChevronRight,
  Clock,
  Mail,
  MapPin,
  Pencil,
  Phone,
  Trash2,
  UserRound,
  Users,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { FaWhatsapp } from "react-icons/fa";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { FILTER_NATIVE } from "@/lib/filter-bar";
import { UFS_BRASIL } from "@/lib/ufs";
import { ApiError } from "@/lib/api";
import { getWhatsAppUrl } from "@/lib/env";
import { phoneDigits, whatsAppDigits } from "@/lib/phone";
import {
  createAtividade,
  createContato,
  createInteracao,
  createObjecao,
  deleteContato,
  deleteEmpresa,
  fetchCatalogos,
  fetchEmpresa,
  fetchResponsaveis,
  formatDateTime,
  INTERACAO_LABEL,
  moveOportunidade,
  POTENCIAL_LABEL,
  updateContato,
  updateEmpresa,
  type Catalogos,
  type CompanyDetail,
  type Contact,
  type Potencial,
  type Responsavel,
} from "@/lib/crm-comercial-api";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_app/crm-comercial/imobiliarias/$id")({
  component: Page,
});

const TABS = ["Dados", "Contatos", "Atividade", "Histórico", "Objeções"] as const;

function initials(nome: string) {
  return nome
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

function todayStamp() {
  const today = new Date();
  return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
}

function Page() {
  const { id } = Route.useParams();
  const navigate = useNavigate();
  const router = useRouter();
  const [company, setCompany] = useState<CompanyDetail | null>(null);
  const [catalogos, setCatalogos] = useState<Catalogos | null>(null);
  const [error, setError] = useState("");
  const [tab, setTab] = useState<(typeof TABS)[number]>("Dados");
  const [perdaOpen, setPerdaOpen] = useState(false);
  const [lossReasonId, setLossReasonId] = useState("");
  const [lossNote, setLossNote] = useState("");
  const [editOpen, setEditOpen] = useState(false);
  const [excluirOpen, setExcluirOpen] = useState(false);
  const [responsaveis, setResponsaveis] = useState<Responsavel[]>([]);
  const [editForm, setEditForm] = useState({
    nome: "",
    cnpj: "",
    cidade: "",
    estado: "",
    whatsapp: "",
    instagram: "",
    qtdCorretores: "",
    sistemaAtual: "",
    sourceId: "",
    responsavelId: "",
    potencial: "medio" as Potencial,
    interesse: "medio" as Potencial,
    observacoes: "",
  });
  const [contact, setContact] = useState({
    nome: "",
    cargo: "",
    telefone: "",
    whatsapp: "",
    email: "",
    observacoes: "",
    principal: false,
    decisor: false,
  });
  const [editingContact, setEditingContact] = useState<string | null>(null);
  const [interacao, setInteracao] = useState({
    tipo: "primeiro_contato",
    descricao: "",
    ocorreuEm: "",
    contactId: "",
  });
  const [objecao, setObjecao] = useState({ descricao: "", observacoes: "", typeId: "", contactId: "" });

  async function load() {
    try {
      const [detail, cats, people] = await Promise.all([fetchEmpresa(id), fetchCatalogos(), fetchResponsaveis()]);
      setCompany(detail);
      setCatalogos(cats);
      setResponsaveis(people);
      setError("");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Não foi possível abrir a imobiliária.");
    }
  }

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  if (error) return <p className="text-sm text-destructive">{error}</p>;
  if (!company) return <p className="text-sm text-muted-foreground">Carregando…</p>;

  const principal = company.contatos.find((item) => item.principal) ?? company.contatos[0] ?? null;
  const phone = principal?.whatsapp || principal?.telefone || "";
  const stages = (catalogos?.stages ?? []).filter((item) => item.ativo).sort((a, b) => a.ordem - b.ordem);
  const currentIndex = stages.findIndex((item) => item.id === company.oportunidade?.stage.id);
  const nextActivity = company.proximaAtividade;
  const overdue = Boolean(
    nextActivity &&
      nextActivity.status === "pendente" &&
      (nextActivity.atrasada || nextActivity.data.slice(0, 10) < todayStamp()),
  );
  const dueToday = Boolean(nextActivity && nextActivity.status === "pendente" && nextActivity.data.slice(0, 10) === todayStamp());
  const created = company.createdAt ? formatDateTime(company.createdAt) : "—";

  async function saveField(field: string, value: string) {
    const body: Record<string, unknown> = { [field]: value };
    if (field === "qtdCorretores") body.qtdCorretores = value ? Number(value) : null;
    if (field === "sourceId") body.sourceId = value || null;
    await updateEmpresa(id, body);
    toast.success("Cadastro atualizado.");
    await load();
  }

  async function moveTo(stageId: string, reasonId?: string) {
    if (!company?.oportunidade) return;
    const target = catalogos?.stages.find((item) => item.id === stageId);
    if (target?.kind === "perdido" && !reasonId) {
      setPerdaOpen(true);
      setLossReasonId("");
      return;
    }
    try {
      await moveOportunidade(company.oportunidade.id, {
        stageId,
        lossReasonId: target?.kind === "perdido" ? reasonId || null : null,
        lossNote: target?.kind === "perdido" ? lossNote.trim() : "",
        semProximaAcao: company.oportunidade.semProximaAcao,
      });
      toast.success(target?.kind === "perdido" ? `${company.nome} saiu da lista e do funil.` : "Etapa atualizada.");
      setPerdaOpen(false);
      if (target?.kind === "perdido") {
        void navigate({ to: "/crm-comercial/imobiliarias" });
        return;
      }
      await load();
    } catch (err) {
      if (err instanceof ApiError && err.message.includes("próxima atividade")) {
        toast.error(err.message);
        return;
      }
      toast.error(err instanceof ApiError ? err.message : "Não foi possível mover a etapa.");
    }
  }

  function openWhatsApp() {
    const e164 = whatsAppDigits(phone);
    if (!e164) {
      toast.error("Este contato não tem WhatsApp.");
      return;
    }
    window.open(getWhatsAppUrl(undefined, e164), "_blank", "noopener,noreferrer");
  }

  async function saveContact(event: FormEvent) {
    event.preventDefault();
    try {
      if (editingContact) await updateContato(editingContact, contact);
      else await createContato(id, contact);
      toast.success("Contato salvo.");
      setEditingContact(null);
      setContact({
        nome: "",
        cargo: "",
        telefone: "",
        whatsapp: "",
        email: "",
        observacoes: "",
        principal: false,
        decisor: false,
      });
      await load();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Não foi possível salvar o contato.");
    }
  }

  function editContact(item: Contact) {
    setEditingContact(item.id);
    setContact({
      nome: item.nome,
      cargo: item.cargo,
      telefone: item.telefone,
      whatsapp: item.whatsapp,
      email: item.email,
      observacoes: item.observacoes,
      principal: item.principal,
      decisor: item.decisor,
    });
    setTab("Contatos");
  }

  async function saveInteracao(event: FormEvent) {
    event.preventDefault();
    try {
      await createInteracao(id, {
        tipo: interacao.tipo,
        descricao: interacao.descricao,
        ocorreuEm: interacao.ocorreuEm ? new Date(interacao.ocorreuEm).toISOString() : undefined,
        contactId: interacao.contactId || null,
      });
      toast.success("Interação registrada.");
      setInteracao({ tipo: "primeiro_contato", descricao: "", ocorreuEm: "", contactId: "" });
      await load();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Não foi possível registrar.");
    }
  }

  async function saveAtividade(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    try {
      await createAtividade({
        companyId: id,
        typeId: String(data.get("typeId") ?? ""),
        titulo: String(data.get("titulo") ?? ""),
        descricao: String(data.get("descricao") ?? ""),
        data: String(data.get("data") ?? ""),
        horario: String(data.get("horario") ?? ""),
      });
      toast.success("Atividade criada.");
      event.currentTarget.reset();
      await load();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Não foi possível criar a atividade.");
    }
  }

  async function saveObjecao(event: FormEvent) {
    event.preventDefault();
    try {
      await createObjecao(id, {
        descricao: objecao.descricao,
        observacoes: objecao.observacoes,
        typeId: objecao.typeId || null,
        contactId: objecao.contactId || null,
      });
      toast.success("Objeção registrada.");
      setObjecao({ descricao: "", observacoes: "", typeId: "", contactId: "" });
      await load();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Não foi possível registrar a objeção.");
    }
  }

  function abrirEdicao() {
    if (!company) return;
    setEditForm({
      nome: company.nome,
      cnpj: company.cnpj ?? "",
      cidade: company.cidade,
      estado: company.estado,
      whatsapp: company.contatos.find((item) => item.principal)?.whatsapp || company.contatos[0]?.whatsapp || "",
      instagram: company.instagram,
      qtdCorretores: company.qtdCorretores?.toString() ?? "",
      sistemaAtual: company.sistemaAtual,
      sourceId: company.source?.id ?? "",
      responsavelId: company.oportunidade?.responsavel?.id ?? "",
      potencial: company.potencial,
      interesse: company.interesse,
      observacoes: company.observacoes,
    });
    setEditOpen(true);
  }

  async function salvarEdicao(event: FormEvent) {
    event.preventDefault();
    try {
      await updateEmpresa(id, {
        ...editForm,
        qtdCorretores: editForm.qtdCorretores ? Number(editForm.qtdCorretores) : null,
        sourceId: editForm.sourceId || null,
        responsavelId: editForm.responsavelId || null,
      });
      toast.success("Imobiliária atualizada.");
      setEditOpen(false);
      await load();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Não foi possível salvar.");
    }
  }

  async function removeCompany() {
    try {
      await deleteEmpresa(id);
      toast.success("Imobiliária excluída.");
      void navigate({ to: "/crm-comercial/imobiliarias" });
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Não foi possível excluir.");
    }
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-y-auto bg-background [scrollbar-width:thin]">
      <div className="flex items-center justify-between py-3">
        <button
          type="button"
          onClick={() => {
            if (router.history.canGoBack()) router.history.back();
            else void navigate({ to: "/crm-comercial/funil" });
          }}
          className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" /> Voltar
        </button>
        <span className="text-xs text-muted-foreground">Criado em: {created}</span>
      </div>

      <div className="rounded-2xl border border-border bg-card px-5 py-4 text-card-foreground shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex min-w-0 gap-4">
            <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-[#079ED4] text-lg font-semibold text-white">
              {initials(company.nome) || "?"}
            </span>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-semibold tracking-tight text-foreground">{company.nome}</h1>
                <span className="inline-flex items-center gap-1 rounded-full bg-sky-50 px-2 py-1 text-xs font-medium text-sky-700">
                  <Building2 className="h-3.5 w-3.5" />
                  Prospecção comercial
                </span>
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-1 font-medium text-emerald-700">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                  {company.oportunidade?.stage.nome ?? "Sem etapa"}
                </span>
                {company.source?.nome ? (
                  <span className="rounded-full bg-secondary px-2 py-1 text-secondary-foreground">{company.source.nome}</span>
                ) : null}
                <span
                  className={cn(
                    "rounded-full px-2 py-1 font-medium",
                    company.potencial === "alto" && "bg-rose-50 text-rose-700",
                    company.potencial === "medio" && "bg-amber-50 text-amber-800",
                    company.potencial === "baixo" && "bg-sky-50 text-sky-700",
                  )}
                >
                  Potencial {POTENCIAL_LABEL[company.potencial]}
                </span>
              </div>
              <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                {company.source?.nome ? <span>Origem: {company.source.nome}</span> : null}
                <span className="inline-flex items-center gap-1">
                  <UserRound className="h-3.5 w-3.5" />
                  Responsável: {company.oportunidade?.responsavel?.name ?? "—"}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Users className="h-3.5 w-3.5" />
                  Contato: {principal?.nome ?? "—"}
                </span>
              </div>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              disabled={phoneDigits(phone).length < 10}
              onClick={() => {
                window.location.href = `tel:${phoneDigits(phone)}`;
              }}
            >
              <Phone /> Ligar
            </Button>
            <Button
              type="button"
              disabled={phoneDigits(phone).length < 10}
              onClick={openWhatsApp}
              className="bg-[#25D366] hover:bg-[#1ebe5d]"
            >
              <FaWhatsapp /> WhatsApp
            </Button>
            <Button type="button" variant="outline" onClick={abrirEdicao}>
              <Pencil /> Editar
            </Button>
            {company.oportunidade?.stage.kind !== "perdido" ? (
              <Button type="button" variant="destructive" onClick={() => setPerdaOpen(true)}>
                <Trash2 /> Dar perda
              </Button>
            ) : null}
          </div>
        </div>
      </div>

      <div className="mt-3 grid gap-3 xl:grid-cols-[minmax(0,1fr)_280px]">
        <section className="rounded-2xl border border-border bg-card px-5 py-4 text-card-foreground shadow-sm">
          <h2 className="text-sm font-semibold text-foreground">Funil comercial</h2>
          <style>{`
            @keyframes funil-brilho {
              0% { transform: translateX(-120%); }
              100% { transform: translateX(220%); }
            }
            @keyframes funil-pulso {
              0%, 100% { transform: translate(-50%, -50%) scale(1); opacity: 1; }
              50% { transform: translate(-50%, -50%) scale(1.55); opacity: 0.55; }
            }
            @keyframes funil-giro {
              to { transform: rotate(360deg); }
            }
          `}</style>
          <div className="mt-4 flex items-start overflow-x-auto">
            {stages.map((stage, index) => {
              const cor = stage.cor || "#079ED4";
              const proxima = stages[index + 1];
              const state = currentIndex < 0 ? "next" : index < currentIndex ? "done" : index === currentIndex ? "current" : "next";
              const linhaFeita = proxima != null && index < currentIndex;
              return (
                <div key={stage.id} className="flex min-w-0 flex-1 items-start">
                  <button
                    type="button"
                    disabled={state === "current"}
                    title={stage.nome}
                    onClick={() => void moveTo(stage.id)}
                    className={cn(
                      "flex w-[4.75rem] shrink-0 flex-col items-center rounded-xl px-1 py-1",
                      state !== "current" && "cursor-pointer hover:bg-muted/70",
                    )}
                  >
                    <span
                      className={cn(
                        "relative flex h-8 w-8 items-center justify-center overflow-hidden rounded-full border-2 text-xs",
                        state === "next" && "border-border text-muted-foreground",
                      )}
                      style={
                        state === "done"
                          ? { borderColor: cor, backgroundColor: cor, color: "#fff" }
                          : state === "current"
                            ? { borderColor: cor, backgroundColor: "var(--card)", color: cor }
                            : undefined
                      }
                    >
                      {state === "done" ? (
                        <span
                          className="pointer-events-none absolute inset-y-0 w-2/3 bg-linear-to-r from-transparent via-white/75 to-transparent"
                          style={{ animation: "funil-brilho 1.6s linear infinite" }}
                        />
                      ) : null}
                      {state === "current" ? (
                        <span
                          className="pointer-events-none absolute inset-[-2px] rounded-full"
                          style={{
                            background: `conic-gradient(from 0deg, transparent 0%, ${cor} 28%, #fff 42%, transparent 58%)`,
                            animation: "funil-giro 1.2s linear infinite",
                            WebkitMask: "radial-gradient(farthest-side, transparent calc(100% - 3px), #000 calc(100% - 2px))",
                            mask: "radial-gradient(farthest-side, transparent calc(100% - 3px), #000 calc(100% - 2px))",
                          }}
                        />
                      ) : null}
                      <span className="relative z-10 flex items-center justify-center">
                        {state === "done" ? (
                          <Check className="h-4 w-4" />
                        ) : state === "current" ? (
                          <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: cor }} />
                        ) : (
                          <ChevronRight className="h-3.5 w-3.5" />
                        )}
                      </span>
                    </span>
                    <span className="mt-1 h-4" />
                    <span
                      className={cn("max-w-full truncate text-center text-xs", state === "current" && "font-semibold", state === "next" && "text-muted-foreground")}
                      style={state === "next" ? undefined : { color: cor }}
                    >
                      {stage.nome}
                    </span>
                  </button>
                  {proxima ? (
                    <span className="relative mx-1 mt-4 h-1 min-w-3 flex-1 overflow-visible rounded-full bg-border">
                      {linhaFeita ? (
                        <span
                          className="absolute inset-y-0 left-0 overflow-hidden rounded-full"
                          style={{ width: "100%", background: `linear-gradient(90deg, ${cor}, ${proxima.cor || cor})` }}
                        />
                      ) : null}
                    </span>
                  ) : null}
                </div>
              );
            })}
          </div>
        </section>
        <aside
          className={cn(
            "flex items-center gap-3 rounded-2xl border px-4 py-4",
            overdue
              ? "border-rose-200 bg-rose-50 text-rose-900 dark:border-rose-500/30 dark:bg-rose-950/40 dark:text-rose-100"
              : dueToday
                ? "border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-500/30 dark:bg-amber-950/40 dark:text-amber-100"
                : "border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-500/30 dark:bg-emerald-950/40 dark:text-emerald-100",
          )}
        >
          <Clock className="h-5 w-5 shrink-0" />
          <div>
            <p className="text-sm font-semibold">{overdue ? "Atrasado" : dueToday ? "Para hoje" : "Em dia"}</p>
            <p className="text-xs">
              {nextActivity?.titulo || company.oportunidade?.semProximaAcao || "Nenhuma atividade pendente nesta etapa."}
            </p>
            {nextActivity ? (
              <p className="text-xs font-medium">
                {nextActivity.data.slice(0, 10)}
                {nextActivity.horario ? ` ${nextActivity.horario}` : ""}
              </p>
            ) : null}
          </div>
        </aside>
      </div>

      <div className="mt-3 grid gap-2 sm:grid-cols-3 xl:grid-cols-6">
        <Fact icon={Phone} label="Telefone" value={phone || "—"} />
        <Fact icon={Mail} label="E-mail" value={principal?.email || "—"} />
        <Fact icon={Building2} label="Sistema" value={company.sistemaAtual || "—"} editValue={company.sistemaAtual} onSave={(value) => saveField("sistemaAtual", value)} />
        <Fact
          icon={MapPin}
          label="Cidade"
          value={[company.cidade, company.estado].filter(Boolean).join("/") || "—"}
          editValue={company.cidade}
          onSave={(value) => saveField("cidade", value)}
        />
        <Fact icon={Users} label="Origem" value={company.source?.nome || "—"} />
        <Fact icon={Clock} label="Cadastro" value={created} />
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        {TABS.map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => setTab(item)}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm",
              tab === item ? "bg-[#079ED4] font-medium text-white" : "bg-card text-muted-foreground ring-1 ring-border",
            )}
          >
            {item}
          </button>
        ))}
      </div>

      <div className="mb-8 mt-3 grid gap-3 xl:grid-cols-[minmax(0,1fr)_300px]">
        <section className="rounded-2xl border border-border bg-card p-4 text-card-foreground shadow-sm">
          {tab === "Dados" ? (
            <div className="grid gap-3 sm:grid-cols-2">
              <Data label="Nome" value={company.nome} onSave={(value) => saveField("nome", value)} />
              <Data label="CNPJ" value={company.cnpj || "—"} editValue={company.cnpj || ""} onSave={(value) => saveField("cnpj", value)} />
              <Data label="Cidade" value={company.cidade || "—"} editValue={company.cidade} onSave={(value) => saveField("cidade", value)} />
              <Data label="Estado" value={company.estado || "—"} editValue={company.estado} onSave={(value) => saveField("estado", value)} />
              <Data
                label="WhatsApp"
                value={company.contatos.find((item) => item.principal)?.whatsapp || company.contatos[0]?.whatsapp || "—"}
                editValue={company.contatos.find((item) => item.principal)?.whatsapp || company.contatos[0]?.whatsapp || ""}
                onSave={(value) => saveField("whatsapp", value)}
              />
              <Data label="Instagram" value={company.instagram || "—"} editValue={company.instagram} onSave={(value) => saveField("instagram", value)} />
              <Data label="Corretores" value={company.qtdCorretores?.toString() || "—"} editValue={company.qtdCorretores?.toString() || ""} onSave={(value) => saveField("qtdCorretores", value)} />
              <Data label="Sistema atual" value={company.sistemaAtual || "—"} editValue={company.sistemaAtual} onSave={(value) => saveField("sistemaAtual", value)} />
              <Data label="Origem" value={company.source?.nome || "—"} />
              <Data label="Potencial" value={POTENCIAL_LABEL[company.potencial]} />
              <Data label="Interesse" value={POTENCIAL_LABEL[company.interesse]} />
              <Data label="Responsável" value={company.oportunidade?.responsavel?.name || "—"} />
              <Data label="Observações" value={company.observacoes || "—"} editValue={company.observacoes} onSave={(value) => saveField("observacoes", value)} />
            </div>
          ) : null}

          {tab === "Contatos" ? (
            <div className="space-y-4">
              <ul className="space-y-2">
                {company.contatos.length === 0 ? (
                  <li className="text-sm text-muted-foreground">Nenhum contato.</li>
                ) : (
                  company.contatos.map((item) => (
                    <li key={item.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3 py-2 text-sm">
                      <div>
                        <strong>{item.nome}</strong>
                        {item.principal ? " · principal" : ""}
                        {item.decisor ? " · decisor" : ""}
                        <div className="text-muted-foreground">
                          {[item.cargo, item.whatsapp || item.telefone, item.email].filter(Boolean).join(" · ")}
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <Button type="button" size="sm" variant="outline" onClick={() => editContact(item)}>
                          Editar
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() =>
                            void deleteContato(item.id)
                              .then(() => load())
                              .catch((err: unknown) =>
                                toast.error(err instanceof ApiError ? err.message : "Não foi possível remover."),
                              )
                          }
                        >
                          Remover
                        </Button>
                      </div>
                    </li>
                  ))
                )}
              </ul>
              <form className="grid gap-2 sm:grid-cols-2" onSubmit={saveContact}>
                <Input placeholder="Nome" required value={contact.nome} onChange={(e) => setContact({ ...contact, nome: e.target.value })} />
                <Input placeholder="Cargo" value={contact.cargo} onChange={(e) => setContact({ ...contact, cargo: e.target.value })} />
                <Input placeholder="Telefone" value={contact.telefone} onChange={(e) => setContact({ ...contact, telefone: e.target.value })} />
                <Input placeholder="WhatsApp" value={contact.whatsapp} onChange={(e) => setContact({ ...contact, whatsapp: e.target.value })} />
                <Input placeholder="E-mail" value={contact.email} onChange={(e) => setContact({ ...contact, email: e.target.value })} />
                <Input placeholder="Observações" value={contact.observacoes} onChange={(e) => setContact({ ...contact, observacoes: e.target.value })} />
                <label className="flex items-center gap-2 text-sm">
                  <input type="checkbox" checked={contact.principal} onChange={(e) => setContact({ ...contact, principal: e.target.checked })} />
                  Contato principal
                </label>
                <label className="flex items-center gap-2 text-sm">
                  <input type="checkbox" checked={contact.decisor} onChange={(e) => setContact({ ...contact, decisor: e.target.checked })} />
                  Responsável pela decisão
                </label>
                <Button type="submit">{editingContact ? "Salvar contato" : "Adicionar contato"}</Button>
              </form>
            </div>
          ) : null}

          {tab === "Atividade" ? (
            <div className="space-y-4">
              <form className="grid gap-2 sm:grid-cols-2" onSubmit={saveAtividade}>
                <Input name="titulo" required placeholder="Título da atividade" />
                <select name="typeId" className={FILTER_NATIVE} required defaultValue="">
                  <option value="">Tipo</option>
                  {catalogos?.activityTypes.filter((item) => item.ativo).map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.nome}
                    </option>
                  ))}
                </select>
                <Input name="data" type="date" required />
                <Input name="horario" type="time" />
                <div className="sm:col-span-2">
                  <Textarea name="descricao" placeholder="Descrição" />
                </div>
                <Button type="submit">Registrar atividade</Button>
              </form>
              {company.atividades.length === 0 ? (
                <p className="text-sm text-muted-foreground">Nenhuma atividade.</p>
              ) : (
                <ul className="space-y-2 text-sm">
                  {company.atividades.map((item) => (
                    <li key={item.id} className="rounded-xl border px-3 py-2">
                      <strong>{item.titulo}</strong> · {item.status} · {item.data.slice(0, 10)}
                      {item.horario ? ` ${item.horario}` : ""}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ) : null}

          {tab === "Histórico" ? (
            <div className="space-y-4">
              <form className="space-y-2" onSubmit={saveInteracao}>
                <select className={FILTER_NATIVE} value={interacao.tipo} onChange={(e) => setInteracao({ ...interacao, tipo: e.target.value })}>
                  {Object.entries(INTERACAO_LABEL)
                    .filter(([key]) => !["etapa", "atividade", "objecao", "cadastro"].includes(key))
                    .map(([key, label]) => (
                      <option key={key} value={key}>
                        {label}
                      </option>
                    ))}
                </select>
                <Textarea
                  required
                  placeholder="Descrição"
                  value={interacao.descricao}
                  onChange={(e) => setInteracao({ ...interacao, descricao: e.target.value })}
                />
                <Input
                  type="datetime-local"
                  value={interacao.ocorreuEm}
                  onChange={(e) => setInteracao({ ...interacao, ocorreuEm: e.target.value })}
                />
                <select className={FILTER_NATIVE} value={interacao.contactId} onChange={(e) => setInteracao({ ...interacao, contactId: e.target.value })}>
                  <option value="">Contato relacionado</option>
                  {company.contatos.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.nome}
                    </option>
                  ))}
                </select>
                <Button type="submit">Registrar interação</Button>
              </form>
              <ol className="space-y-3">
                {company.interacoes.map((item) => (
                  <li key={item.id} className="border-l-2 border-[#079ED4] pl-3 text-sm">
                    <div className="font-medium">{INTERACAO_LABEL[item.tipo] ?? item.tipo}</div>
                    <div>{item.descricao}</div>
                    <div className="text-xs text-muted-foreground">
                      {formatDateTime(item.ocorreuEm)}
                      {item.autor ? ` · ${item.autor.name}` : ""}
                      {item.contact ? ` · ${item.contact.nome}` : ""}
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          ) : null}

          {tab === "Objeções" ? (
            <div className="space-y-4">
              <form className="space-y-2" onSubmit={saveObjecao}>
                <select className={FILTER_NATIVE} value={objecao.typeId} onChange={(e) => setObjecao({ ...objecao, typeId: e.target.value })}>
                  <option value="">Tipo de objeção</option>
                  {catalogos?.objectionTypes.filter((item) => item.ativo).map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.nome}
                    </option>
                  ))}
                </select>
                <Textarea
                  required
                  placeholder="Descrição"
                  value={objecao.descricao}
                  onChange={(e) => setObjecao({ ...objecao, descricao: e.target.value })}
                />
                <Input
                  placeholder="Observações"
                  value={objecao.observacoes}
                  onChange={(e) => setObjecao({ ...objecao, observacoes: e.target.value })}
                />
                <Button type="submit">Registrar objeção</Button>
              </form>
              <ul className="space-y-2 text-sm">
                {company.objecoes.map((item) => (
                  <li key={item.id}>
                    <strong>{item.type?.nome ?? "Objeção"}</strong>: {item.descricao}
                    <div className="text-xs text-muted-foreground">{formatDateTime(item.createdAt)}</div>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </section>

        <aside className="space-y-3">
          <section className="rounded-2xl border border-border bg-card p-4 text-card-foreground shadow-sm">
            <h2 className="text-sm font-semibold">Ações rápidas</h2>
            <div className="mt-3">
              <p className="mb-1.5 text-xs text-muted-foreground">Avançar etapa</p>
              <select
                className={FILTER_NATIVE}
                value={company.oportunidade?.stage.id ?? ""}
                onChange={(event) => void moveTo(event.target.value)}
              >
                {stages.map((stage) => (
                  <option key={stage.id} value={stage.id}>
                    {stage.nome}
                  </option>
                ))}
              </select>
            </div>
            <ul className="mt-2">
              <QuickAction label="Registrar atividade" onClick={() => setTab("Atividade")} />
              <QuickAction label="Adicionar contato" onClick={() => setTab("Contatos")} />
              <QuickAction label="Registrar interação" onClick={() => setTab("Histórico")} />
              <QuickAction label="Registrar objeção" onClick={() => setTab("Objeções")} />
              <QuickAction label="Editar cadastro" onClick={abrirEdicao} />
              <QuickAction label="Excluir imobiliária" onClick={() => setExcluirOpen(true)} />
            </ul>
          </section>
          <section className="rounded-2xl border border-border bg-card p-4 text-card-foreground shadow-sm">
            <h2 className="text-sm font-semibold">Status do monitoramento</h2>
            <p className={cn("mt-3 inline-flex items-center gap-2 text-sm font-medium", overdue ? "text-rose-700" : dueToday ? "text-amber-700" : "text-emerald-700")}>
              <span className={cn("h-2 w-2 rounded-full", overdue ? "bg-rose-500" : dueToday ? "bg-amber-500" : "bg-emerald-500")} />
              {overdue ? "Atrasado" : dueToday ? "Para hoje" : "Ativo"}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              {nextActivity?.titulo || "A imobiliária está sendo acompanhada nesta etapa."}
            </p>
          </section>
        </aside>
      </div>

      <Dialog open={perdaOpen} onOpenChange={setPerdaOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Motivo da perda</DialogTitle>
          </DialogHeader>
          <div className="space-y-2">
            <Label>Motivo</Label>
            <select className={FILTER_NATIVE} value={lossReasonId} onChange={(e) => setLossReasonId(e.target.value)}>
              <option value="">Selecione</option>
              {catalogos?.lossReasons.filter((item) => item.ativo).map((item) => (
                <option key={item.id} value={item.id}>
                  {item.nome}
                </option>
              ))}
            </select>
            {catalogos?.lossReasons.find((item) => item.id === lossReasonId)?.nome === "Outro motivo" ? (
              <Textarea placeholder="Descreva o motivo" value={lossNote} onChange={(e) => setLossNote(e.target.value)} />
            ) : null}
          </div>
          <Button
            type="button"
            disabled={!lossReasonId}
            onClick={() => {
              const motivo = catalogos?.lossReasons.find((item) => item.id === lossReasonId);
              if (motivo?.nome === "Outro motivo" && !lossNote.trim()) {
                toast.error("Descreva o motivo da perda.");
                return;
              }
              const lost = catalogos?.stages.find((item) => item.kind === "perdido");
              if (lost) void moveTo(lost.id, lossReasonId);
            }}
          >
            Confirmar perda
          </Button>
        </DialogContent>
      </Dialog>

      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Editar imobiliária</DialogTitle>
          </DialogHeader>
          <form className="grid gap-3 sm:grid-cols-2" onSubmit={salvarEdicao}>
            <div>
              <Label>Nome</Label>
              <Input required value={editForm.nome} onChange={(e) => setEditForm({ ...editForm, nome: e.target.value })} />
            </div>
            <div>
              <Label>CNPJ</Label>
              <Input value={editForm.cnpj} onChange={(e) => setEditForm({ ...editForm, cnpj: e.target.value })} />
            </div>
            <div>
              <Label>Cidade</Label>
              <Input value={editForm.cidade} onChange={(e) => setEditForm({ ...editForm, cidade: e.target.value })} />
            </div>
            <div>
              <Label>Estado</Label>
              <select className={FILTER_NATIVE} value={editForm.estado} onChange={(e) => setEditForm({ ...editForm, estado: e.target.value })}>
                <option value="">Selecione</option>
                {UFS_BRASIL.map((uf) => (
                  <option key={uf} value={uf}>{uf}</option>
                ))}
              </select>
            </div>
            <div>
              <Label>WhatsApp</Label>
              <Input value={editForm.whatsapp} onChange={(e) => setEditForm({ ...editForm, whatsapp: e.target.value })} />
            </div>
            <div>
              <Label>Instagram</Label>
              <Input value={editForm.instagram} onChange={(e) => setEditForm({ ...editForm, instagram: e.target.value })} />
            </div>
            <div>
              <Label>Corretores</Label>
              <Input value={editForm.qtdCorretores} onChange={(e) => setEditForm({ ...editForm, qtdCorretores: e.target.value })} />
            </div>
            <div>
              <Label>Sistema atual</Label>
              <Input value={editForm.sistemaAtual} onChange={(e) => setEditForm({ ...editForm, sistemaAtual: e.target.value })} />
            </div>
            <div>
              <Label>Origem</Label>
              <select className={FILTER_NATIVE} value={editForm.sourceId} onChange={(e) => setEditForm({ ...editForm, sourceId: e.target.value })}>
                <option value="">Sem origem</option>
                {catalogos?.sources.filter((item) => item.ativo).map((item) => (
                  <option key={item.id} value={item.id}>{item.nome}</option>
                ))}
              </select>
            </div>
            <div>
              <Label>Responsável</Label>
              <select className={FILTER_NATIVE} value={editForm.responsavelId} onChange={(e) => setEditForm({ ...editForm, responsavelId: e.target.value })}>
                <option value="">Eu</option>
                {responsaveis.map((item) => (
                  <option key={item.id} value={item.id}>{item.name}</option>
                ))}
              </select>
            </div>
            <div>
              <Label>Potencial</Label>
              <select className={FILTER_NATIVE} value={editForm.potencial} onChange={(e) => setEditForm({ ...editForm, potencial: e.target.value as Potencial })}>
                <option value="baixo">Baixo</option>
                <option value="medio">Médio</option>
                <option value="alto">Alto</option>
              </select>
            </div>
            <div>
              <Label>Interesse</Label>
              <select className={FILTER_NATIVE} value={editForm.interesse} onChange={(e) => setEditForm({ ...editForm, interesse: e.target.value as Potencial })}>
                <option value="baixo">Baixo</option>
                <option value="medio">Médio</option>
                <option value="alto">Alto</option>
              </select>
            </div>
            <div className="sm:col-span-2">
              <Label>Observações</Label>
              <Textarea value={editForm.observacoes} onChange={(e) => setEditForm({ ...editForm, observacoes: e.target.value })} />
            </div>
            <div className="sm:col-span-2 flex justify-end">
              <Button type="submit">Salvar</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={excluirOpen} onOpenChange={setExcluirOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Excluir imobiliária?</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            {company.nome} será apagada da lista, do funil e do histórico comercial. Esta ação não pode ser desfeita.
          </p>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setExcluirOpen(false)}>Cancelar</Button>
            <Button type="button" variant="destructive" onClick={() => void removeCompany()}>Excluir</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function QuickAction({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <li>
      <button
        type="button"
        onClick={onClick}
        className="flex w-full items-center gap-2 border-b border-border py-2.5 text-left text-sm text-foreground last:border-0 hover:text-[#05749E]"
      >
        <Building2 className="h-4 w-4 text-[#079ED4]" />
        <span className="flex-1">{label}</span>
        <ChevronRight className="h-4 w-4 text-muted-foreground" />
      </button>
    </li>
  );
}

function Fact({
  icon: Icon,
  label,
  value,
  editValue,
  onSave,
}: {
  icon: LucideIcon;
  label: string;
  value: string;
  editValue?: string;
  onSave?: (next: string) => Promise<void>;
}) {
  return (
    <div className="rounded-2xl border border-border bg-card px-3 py-2.5 text-card-foreground shadow-sm">
      <p className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
        <Icon className="h-3.5 w-3.5 text-[#079ED4]" /> {label}
      </p>
      <InlineValue value={value} editValue={editValue} onSave={onSave} className="mt-1 text-sm font-medium" />
    </div>
  );
}

function Data({
  label,
  value,
  editValue,
  onSave,
}: {
  label: string;
  value: string;
  editValue?: string;
  onSave?: (next: string) => Promise<void>;
}) {
  return (
    <div className="rounded-xl bg-muted/40 px-3 py-2.5">
      <p className="text-[11px] text-muted-foreground">{label}</p>
      <InlineValue value={value} editValue={editValue} onSave={onSave} className="mt-1 text-sm font-medium" />
    </div>
  );
}

function InlineValue({
  value,
  editValue,
  onSave,
  className,
}: {
  value: string;
  editValue?: string;
  onSave?: (next: string) => Promise<void>;
  className?: string;
}) {
  const current = (editValue ?? (value === "—" ? "" : value)).trim();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(current);

  useEffect(() => {
    if (!editing) setDraft(current);
  }, [current, editing]);

  async function commit() {
    const next = draft.trim();
    if (!onSave || next === current) {
      setEditing(false);
      return;
    }
    try {
      await onSave(next);
      setEditing(false);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Não foi possível salvar.");
      setDraft(current);
      setEditing(false);
    }
  }

  if (editing) {
    return (
      <Input
        autoFocus
        value={draft}
        className="mt-1 h-8 text-sm"
        onChange={(event) => setDraft(event.target.value)}
        onBlur={() => void commit()}
        onKeyDown={(event) => {
          if (event.key === "Enter") {
            event.preventDefault();
            void commit();
          }
          if (event.key === "Escape") {
            setDraft(current);
            setEditing(false);
          }
        }}
      />
    );
  }

  return (
    <button
      type="button"
      disabled={!onSave}
      onClick={() => onSave && setEditing(true)}
      className={cn("block w-full truncate text-left text-foreground", onSave && "cursor-text", className)}
    >
      {value}
    </button>
  );
}
