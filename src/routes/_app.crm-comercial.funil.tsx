import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import {
  AlertTriangle,
  Building2,
  CalendarClock,
  CircleUser,
  ClipboardList,
  Clock,
  MoreHorizontal,
  Pencil,
  Phone,
  Trash2,
  User,
} from "lucide-react";
import { FaWhatsapp } from "react-icons/fa";
import { PageHeader } from "@/components/app-shell";
import { AtividadeForm, atividadeFormVazio, type AtividadeFormState } from "@/components/crm-comercial-atividade-form";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { FunilColumnShell } from "@/components/funil-column-shell";
import { FILTER_NATIVE } from "@/lib/filter-bar";
import { ApiError } from "@/lib/api";
import {
  createAtividade,
  deleteEmpresa,
  fetchCatalogos,
  fetchFunil,
  fetchResponsaveis,
  formatDate,
  moveOportunidade,
  POTENCIAL_LABEL,
  type Catalogos,
  type Funil,
  type Responsavel,
} from "@/lib/crm-comercial-api";
import { getWhatsAppUrl } from "@/lib/env";
import { phoneDigits, whatsAppDigits } from "@/lib/phone";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_app/crm-comercial/funil")({
  component: Page,
});

function activityOverdue(activity: Funil["stages"][number]["cards"][number]["proximaAtividade"]) {
  if (!activity || activity.status !== "pendente") return false;
  if (activity.atrasada) return true;
  const today = new Date();
  const stamp = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
  return activity.data.slice(0, 10) < stamp;
}

function Page() {
  const navigate = useNavigate();
  const [funil, setFunil] = useState<Funil | null>(null);
  const [catalogos, setCatalogos] = useState<Catalogos | null>(null);
  const [responsaveis, setResponsaveis] = useState<Responsavel[]>([]);
  const [error, setError] = useState("");
  const [pending, setPending] = useState<{
    opportunityId: string;
    companyId: string;
    nome: string;
    stageId: string;
    kind: string;
  } | null>(null);
  const [passoAtividade, setPassoAtividade] = useState<"pergunta" | "cadastro">("pergunta");
  const [atividadeForm, setAtividadeForm] = useState<AtividadeFormState>(atividadeFormVazio);
  const [lossReasonId, setLossReasonId] = useState("");
  const [lossNote, setLossNote] = useState("");
  const [excluir, setExcluir] = useState<{ companyId: string; nome: string } | null>(null);

  async function load() {
    try {
      const [board, cats, people] = await Promise.all([fetchFunil(), fetchCatalogos(), fetchResponsaveis()]);
      setFunil(board);
      setCatalogos(cats);
      setResponsaveis(people);
      setError("");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Não foi possível carregar o funil.");
    }
  }

  function cardDaOportunidade(opportunityId: string) {
    return funil?.stages.flatMap((stage) => stage.cards).find((card) => card.id === opportunityId) ?? null;
  }

  function precisaPerguntarAtividade(stageId: string, opportunityId: string) {
    const stage = catalogos?.stages.find((item) => item.id === stageId) ?? funil?.stages.find((item) => item.id === stageId);
    const card = cardDaOportunidade(opportunityId);
    return Boolean(stage && stage.kind === "aberto" && stage.slug !== "nao-contatado" && card && !card.proximaAtividade);
  }

  function abrirPergunta(opportunityId: string, stageId: string, kind: string) {
    const card = cardDaOportunidade(opportunityId);
    if (!card) return;
    setPending({ opportunityId, companyId: card.companyId, nome: card.nome, stageId, kind });
    setPassoAtividade("pergunta");
    setAtividadeForm(atividadeFormVazio(card.companyId));
  }

  useEffect(() => {
    void load();
  }, []);

  async function drop(opportunityId: string, stageId: string, kind: string) {
    if (kind === "perdido") {
      const card = cardDaOportunidade(opportunityId);
      setPending({
        opportunityId,
        companyId: card?.companyId ?? "",
        nome: card?.nome ?? "",
        stageId,
        kind,
      });
      setLossReasonId("");
      setLossNote("");
      return;
    }
    if (precisaPerguntarAtividade(stageId, opportunityId)) {
      abrirPergunta(opportunityId, stageId, kind);
      return;
    }
    try {
      await moveOportunidade(opportunityId, { stageId });
      toast.success(kind === "convertido" ? "Oportunidade convertida." : "Etapa atualizada.");
      await load();
    } catch (err) {
      if (err instanceof ApiError && err.message.includes("próxima atividade")) {
        abrirPergunta(opportunityId, stageId, kind);
        return;
      }
      toast.error(err instanceof ApiError ? err.message : "Não foi possível mover.");
    }
  }

  async function avancarSemAtividade() {
    if (!pending) return;
    try {
      await moveOportunidade(pending.opportunityId, { stageId: pending.stageId });
      toast.success(pending.kind === "convertido" ? "Oportunidade convertida." : "Etapa atualizada.");
      setPending(null);
      await load();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Não foi possível mover.");
    }
  }

  async function salvarAtividadeEAvancar() {
    if (!pending) return;
    if (!atividadeForm.typeId || atividadeForm.titulo.trim().length < 2 || !atividadeForm.data) {
      toast.error("Preencha tipo, título e data.");
      return;
    }
    try {
      await createAtividade({
        companyId: pending.companyId,
        typeId: atividadeForm.typeId,
        titulo: atividadeForm.titulo.trim(),
        descricao: atividadeForm.descricao.trim(),
        data: atividadeForm.data,
        horario: atividadeForm.horario,
        responsavelId: atividadeForm.responsavelId || null,
      });
      await moveOportunidade(pending.opportunityId, { stageId: pending.stageId });
      toast.success("Atividade registrada e etapa atualizada.");
      setPending(null);
      await load();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Não foi possível salvar a atividade.");
    }
  }

  async function confirmMove() {
    if (!pending) return;
    if (pending.kind === "perdido" && !lossReasonId) {
      toast.error("Selecione o motivo da perda.");
      return;
    }
    const motivo = catalogos?.lossReasons.find((item) => item.id === lossReasonId);
    if (pending.kind === "perdido" && motivo?.nome === "Outro motivo" && !lossNote.trim()) {
      toast.error("Descreva o motivo da perda.");
      return;
    }
    try {
      await moveOportunidade(pending.opportunityId, {
        stageId: pending.stageId,
        lossReasonId: pending.kind === "perdido" ? lossReasonId || null : null,
        lossNote: pending.kind === "perdido" ? lossNote.trim() : "",
      });
      toast.success(pending.kind === "perdido" ? "Imobiliária saiu do funil." : "Etapa atualizada.");
      setPending(null);
      setLossNote("");
      await load();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Não foi possível mover.");
    }
  }

  return (
    <div className="space-y-4">
      <PageHeader title="Funil comercial" description="Arraste a imobiliária para mudar a etapa." />
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
      <div className="flex gap-3 overflow-x-auto pb-4">
        {funil?.stages.filter((stage) => stage.kind !== "perdido").map((stage) => (
          <div
            key={stage.id}
            onDragOver={(event) => event.preventDefault()}
            onDrop={(event) => {
              const id = event.dataTransfer.getData("text/plain");
              if (id) void drop(id, stage.id, stage.kind);
            }}
          >
            <FunilColumnShell title={stage.nome} count={stage.cards.length} color={stage.cor}>
              {stage.cards.map((card) => {
                const phone = card.whatsapp || card.telefone;
                const overdue = activityOverdue(card.proximaAtividade);
                const nextLabel = card.proximaAtividade?.titulo || card.semProximaAcao || "Sem próxima ação";
                return (
                  <Card
                    key={card.id}
                    draggable
                    onDragStart={(event) => event.dataTransfer.setData("text/plain", card.id)}
                    onClick={() =>
                      void navigate({
                        to: "/crm-comercial/imobiliarias/$id",
                        params: { id: card.companyId },
                      })
                    }
                    className="cursor-grab rounded-xl border-black/5 p-3 shadow-sm transition-[opacity,box-shadow,transform] duration-150 hover:-translate-y-0.5 hover:shadow-md"
                  >
                    <div className="mb-1.5 space-y-1.5">
                      <div className="table-person-name flex items-start gap-1.5 text-sm">
                        <CircleUser className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted-foreground" aria-hidden />
                        <span className="min-w-0 break-words leading-snug">{card.nome}</span>
                      </div>
                      <div className="flex flex-wrap items-center gap-1">
                        {card.origem ? (
                          <Badge
                            variant="outline"
                            className="h-5 px-1.5 py-0 text-[9px] border-[#079ED4]/40 bg-[#079ED4]/10 text-[#05749E]"
                          >
                            {card.origem}
                          </Badge>
                        ) : null}
                        <Badge
                          className={cn(
                            "h-5 w-auto shrink-0 rounded-full px-2 py-0 text-[10px] font-semibold",
                            card.potencial === "alto" && "border-transparent bg-rose-100 text-rose-700",
                            card.potencial === "medio" && "border-transparent bg-amber-100 text-amber-800",
                            card.potencial === "baixo" && "border-transparent bg-sky-100 text-sky-700",
                          )}
                        >
                          {POTENCIAL_LABEL[card.potencial]}
                        </Badge>
                        {card.sistemaAtual ? (
                          <span
                            title={card.sistemaAtual}
                            className={cn(
                              "inline-flex h-5 max-w-28 items-center rounded-full px-2 text-[10px] font-semibold",
                              sistemaChipClass(card.sistemaAtual),
                            )}
                          >
                            <span className="truncate">{card.sistemaAtual}</span>
                          </span>
                        ) : null}
                      </div>
                    </div>
                    <div className="grid grid-cols-[14px_minmax(0,1fr)_22px] items-center gap-1.5 text-xs text-muted-foreground">
                      <Phone className="h-3.5 w-3.5 shrink-0" aria-hidden />
                      <span className="truncate">{phone || card.contatoPrincipal || "—"}</span>
                      <button
                        type="button"
                        title="Abrir WhatsApp"
                        aria-label="Abrir WhatsApp"
                        disabled={phoneDigits(phone).length < 10}
                        className="inline-flex h-[22px] w-[22px] items-center justify-center rounded-full text-[#25D366] hover:bg-[#25D366]/15 disabled:pointer-events-none disabled:opacity-40"
                        onPointerDown={(event) => event.stopPropagation()}
                        onClick={(event) => {
                          event.stopPropagation();
                          const e164 = whatsAppDigits(phone);
                          if (!e164) {
                            toast.error("Este contato não tem WhatsApp.");
                            return;
                          }
                          window.open(getWhatsAppUrl(undefined, e164), "_blank", "noopener,noreferrer");
                        }}
                      >
                        <FaWhatsapp className="h-3.5 w-3.5" aria-hidden />
                      </button>
                    </div>
                    <div className="mt-1.5 grid grid-cols-[14px_minmax(0,1fr)] items-center gap-1.5">
                      <Building2 className="h-3.5 w-3.5 shrink-0 text-muted-foreground" aria-hidden />
                      <span className="truncate text-sm font-semibold leading-tight text-primary">
                        {[card.cidade, card.estado].filter(Boolean).join("/") || "Sem cidade"}
                      </span>
                    </div>
                    <div className="mt-1 grid grid-cols-[14px_minmax(0,1fr)] items-center gap-1.5 text-xs text-muted-foreground">
                      <CalendarClock className="h-3.5 w-3.5 shrink-0" aria-hidden />
                      <span className="truncate">{nextLabel}</span>
                    </div>
                    <div className="mt-2 flex items-center justify-between border-t pt-2 text-[11px] text-muted-foreground">
                      <div className="flex min-w-0 items-center gap-1">
                        <User className="h-3 w-3 shrink-0" />
                        <span className="truncate">{card.responsavel?.name.split(" ")[0] ?? "—"}</span>
                      </div>
                      <div className="flex shrink-0 items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {formatDate(card.ultimoContatoEm)}
                      </div>
                    </div>
                    <div className="mt-2 flex w-full gap-1.5">
                      <button
                        type="button"
                        className="flex h-7 min-w-0 flex-1 items-center justify-center gap-1 rounded-md border border-border/70 bg-muted/30 px-1.5 text-[11px] font-medium text-foreground hover:border-primary/30 hover:bg-muted/60"
                        onPointerDown={(event) => event.stopPropagation()}
                        onClick={(event) => {
                          event.stopPropagation();
                          void navigate({
                            to: "/crm-comercial/imobiliarias/$id",
                            params: { id: card.companyId },
                          });
                        }}
                      >
                        <ClipboardList className="h-3 w-3 text-primary" aria-hidden />
                        Ficha
                      </button>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <button
                            type="button"
                            title="Ações"
                            className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-border/70 bg-muted/30 hover:bg-muted/60"
                            onPointerDown={(event) => event.stopPropagation()}
                            onClick={(event) => event.stopPropagation()}
                          >
                            <MoreHorizontal className="h-3.5 w-3.5" />
                          </button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent
                          align="end"
                          className="w-44"
                          onPointerDown={(event) => event.stopPropagation()}
                          onClick={(event) => event.stopPropagation()}
                        >
                          <DropdownMenuItem
                            onClick={(event) => {
                              event.stopPropagation();
                              void navigate({
                                to: "/crm-comercial/imobiliarias/$id",
                                params: { id: card.companyId },
                              });
                            }}
                          >
                            <Pencil className="mr-2 h-4 w-4" />
                            Editar
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            className="text-destructive focus:text-destructive"
                            onClick={(event) => {
                              event.stopPropagation();
                              const lost = catalogos?.stages.find((item) => item.kind === "perdido");
                              if (!lost) {
                                toast.error("A etapa de perda não está cadastrada.");
                                return;
                              }
                              setPending({
                                opportunityId: card.id,
                                companyId: card.companyId,
                                nome: card.nome,
                                stageId: lost.id,
                                kind: "perdido",
                              });
                              setLossReasonId("");
                              setLossNote("");
                            }}
                          >
                            <Trash2 className="mr-2 h-4 w-4" />
                            Dar perda
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem
                            className="text-destructive focus:text-destructive"
                            onClick={(event) => {
                              event.stopPropagation();
                              setExcluir({ companyId: card.companyId, nome: card.nome });
                            }}
                          >
                            <Trash2 className="mr-2 h-4 w-4" />
                            Excluir
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                    {overdue ? (
                      <div className="mt-1.5 flex h-7 w-full items-center gap-1.5 rounded-md border border-red-500/25 bg-gradient-to-r from-red-500/15 via-rose-500/10 to-red-500/15 px-1.5 text-[10px] font-medium text-red-700">
                        <AlertTriangle className="h-3 w-3 shrink-0" aria-hidden />
                        <span className="truncate">Atividade atrasada</span>
                        <span className="ml-auto shrink-0 tabular-nums">
                          {formatDate(card.proximaAtividade?.data)}
                        </span>
                      </div>
                    ) : null}
                  </Card>
                );
              })}
            </FunilColumnShell>
          </div>
        ))}
      </div>

      <Dialog open={Boolean(pending) && pending?.kind === "perdido"} onOpenChange={(open) => !open && setPending(null)}>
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
          <Button type="button" onClick={() => void confirmMove()}>
            Confirmar
          </Button>
        </DialogContent>
      </Dialog>

      <Dialog
        open={Boolean(pending) && pending?.kind !== "perdido" && passoAtividade === "pergunta"}
        onOpenChange={(open) => !open && setPending(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Registrar atividade?</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            {pending ? `${pending.nome} vai avançar de etapa. Deseja registrar uma atividade agora?` : null}
          </p>
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button type="button" variant="outline" onClick={() => void avancarSemAtividade()}>
              Não, só avançar
            </Button>
            <Button type="button" onClick={() => setPassoAtividade("cadastro")}>
              Sim, registrar atividade
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog
        open={Boolean(pending) && pending?.kind !== "perdido" && passoAtividade === "cadastro"}
        onOpenChange={(open) => !open && setPending(null)}
      >
        <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-3xl">
          <DialogHeader className="sr-only">
            <DialogTitle>Criar atividade</DialogTitle>
          </DialogHeader>
          <AtividadeForm
            mode="nova"
            form={atividadeForm}
            empresas={pending ? [{ id: pending.companyId, nome: pending.nome }] : []}
            tipos={catalogos?.activityTypes.filter((item) => item.ativo) ?? []}
            responsaveis={responsaveis}
            empresaFixa
            onChange={setAtividadeForm}
            onBack={() => setPassoAtividade("pergunta")}
            onSave={() => void salvarAtividadeEAvancar()}
          />
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(excluir)} onOpenChange={(open) => !open && setExcluir(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Excluir imobiliária?</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            {excluir ? `${excluir.nome} será apagada do funil e do histórico comercial. Esta ação não pode ser desfeita.` : null}
          </p>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setExcluir(null)}>Cancelar</Button>
            <Button
              type="button"
              variant="destructive"
              onClick={() => {
                if (!excluir) return;
                void deleteEmpresa(excluir.companyId)
                  .then(async () => {
                    toast.success("Imobiliária excluída.");
                    setExcluir(null);
                    await load();
                  })
                  .catch((err: unknown) =>
                    toast.error(err instanceof ApiError ? err.message : "Não foi possível excluir."),
                  );
              }}
            >
              Excluir
            </Button>
          </div>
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
