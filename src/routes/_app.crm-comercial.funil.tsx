import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { PageHeader } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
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
import { toast } from "sonner";

export const Route = createFileRoute("/_app/crm-comercial/funil")({
  component: Page,
});

function Page() {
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
              {stage.cards.map((card) => (
                <article
                  key={card.id}
                  draggable
                  onDragStart={(event) => event.dataTransfer.setData("text/plain", card.id)}
                  className="cursor-grab rounded-xl border bg-white p-3 text-sm shadow-sm dark:bg-[#141a22]"
                >
                  <Link
                    to="/crm-comercial/imobiliarias/$id"
                    params={{ id: card.companyId }}
                    className="font-semibold text-[#079ED4] hover:underline"
                  >
                    {card.nome}
                  </Link>
                  <p className="text-xs text-muted-foreground">
                    {[card.cidade, card.estado].filter(Boolean).join("/") || "Sem cidade"}
                  </p>
                  <p className="text-xs">Contato: {card.contatoPrincipal || "—"}</p>
                  <p className="text-xs">Potencial: {POTENCIAL_LABEL[card.potencial]}</p>
                  <p className="text-xs">Responsável: {card.responsavel?.name ?? "—"}</p>
                  <p className="text-xs">Último contato: {formatDate(card.ultimoContatoEm)}</p>
                  <p className="text-xs">
                    Próxima: {card.proximaAtividade?.titulo || card.semProximaAcao || "—"}
                  </p>
                </article>
              ))}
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
