import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Checkbox } from "@/components/ui/checkbox";
import { ApiError } from "@/lib/api";
import {
  fetchAtendimentoLead,
  marcarChecklist,
  type AtendimentoPainel,
} from "@/lib/atendimento-api";

export function LeadAtendimentoPanel({ leadId }: { leadId: string }) {
  const [painel, setPainel] = useState<AtendimentoPainel | null>(null);

  useEffect(() => {
    let ativo = true;
    void fetchAtendimentoLead(leadId)
      .then((dados) => {
        if (ativo) setPainel(dados);
      })
      .catch(() => {
        if (ativo) setPainel(null);
      });
    return () => {
      ativo = false;
    };
  }, [leadId]);

  async function atualizar(task: () => Promise<AtendimentoPainel>) {
    try {
      setPainel(await task());
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Não foi possível atualizar o atendimento.");
    }
  }

  if (!painel?.checklistAtivo || !painel.checklist) {
    return <p className="text-sm text-muted-foreground">O checklist está desativado nesta imobiliária.</p>;
  }

  return (
    <div className="space-y-5">
      {painel.checklistAtivo && painel.checklist ? (
        <section>
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-semibold">Checklist</h3>
            {painel.checklist.completo ? (
              <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-medium text-emerald-800">Atendimento completo</span>
            ) : null}
          </div>
          {painel.checklist.modelos.map((modelo) => (
            <div key={modelo.id} className="mt-2">
              <p className="text-xs font-medium text-muted-foreground">{modelo.nome}</p>
              <ul className="mt-1 space-y-1">
                {modelo.itens.map((item) => (
                  <li key={item.id} className="flex items-center gap-2 text-sm">
                    <Checkbox
                      checked={Boolean(item.feito)}
                      onCheckedChange={(valor) => void atualizar(() => marcarChecklist(leadId, item.id, valor === true))}
                    />
                    <span>{item.texto}{item.obrigatorio ? " *" : ""}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </section>
      ) : null}
    </div>
  );
}
