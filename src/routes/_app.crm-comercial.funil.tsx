import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import {
  AlertTriangle,
  Building2,
  CalendarClock,
  CircleUser,
  ClipboardList,
  Clock,
  Phone,
  User,
} from "lucide-react";
import { FaWhatsapp } from "react-icons/fa";
import { PageHeader } from "@/components/app-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { FunilColumnShell } from "@/components/funil-column-shell";
import { FILTER_NATIVE } from "@/lib/filter-bar";
import { ApiError } from "@/lib/api";
import {
  fetchCatalogos,
  fetchFunil,
  formatDate,
  moveOportunidade,
  POTENCIAL_LABEL,
  type Catalogos,
  type Funil,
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
  const [error, setError] = useState("");
  const [pending, setPending] = useState<{
    opportunityId: string;
    stageId: string;
    kind: string;
  } | null>(null);
  const [lossReasonId, setLossReasonId] = useState("");
  const [justificativa, setJustificativa] = useState("");

  async function load() {
    try {
      const [board, cats] = await Promise.all([fetchFunil(), fetchCatalogos()]);
      setFunil(board);
      setCatalogos(cats);
      setError("");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Não foi possível carregar o funil.");
    }
  }

  useEffect(() => {
    void load();
  }, []);

  async function drop(opportunityId: string, stageId: string, kind: string) {
    if (kind === "perdido") {
      setPending({ opportunityId, stageId, kind });
      setLossReasonId("");
      setJustificativa("");
      return;
    }
    try {
      await moveOportunidade(opportunityId, { stageId });
      toast.success(kind === "convertido" ? "Oportunidade convertida." : "Etapa atualizada.");
      await load();
    } catch (err) {
      if (err instanceof ApiError && err.message.includes("próxima atividade")) {
        setPending({ opportunityId, stageId, kind });
        setJustificativa("");
        return;
      }
      toast.error(err instanceof ApiError ? err.message : "Não foi possível mover.");
    }
  }

  async function confirmMove() {
    if (!pending) return;
    try {
      await moveOportunidade(pending.opportunityId, {
        stageId: pending.stageId,
        lossReasonId: pending.kind === "perdido" ? lossReasonId || null : null,
        semProximaAcao: justificativa,
      });
      toast.success("Etapa atualizada.");
      setPending(null);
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
        {funil?.stages.map((stage) => (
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

      <Dialog open={Boolean(pending)} onOpenChange={(open) => !open && setPending(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{pending?.kind === "perdido" ? "Motivo da perda" : "Próxima ação"}</DialogTitle>
          </DialogHeader>
          {pending?.kind === "perdido" ? (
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
            </div>
          ) : (
            <div className="space-y-2">
              <Label>Justificativa para seguir sem próxima atividade</Label>
              <Input value={justificativa} onChange={(e) => setJustificativa(e.target.value)} />
            </div>
          )}
          <Button type="button" onClick={() => void confirmMove()}>
            Confirmar
          </Button>
        </DialogContent>
      </Dialog>
    </div>
  );
}
