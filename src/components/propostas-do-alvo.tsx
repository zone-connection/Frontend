import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { FileText, Loader2 } from "lucide-react";
import { getSession } from "@/lib/auth";
import { ApiError } from "@/lib/api";
import { brl } from "@/lib/crm-types";
import {
  fetchPropostasDoAlvo,
  PROPOSTA_STATUS_LABEL,
  propostaStatusClass,
  type Proposta,
} from "@/lib/propostas-api";
import { Badge } from "@/components/ui/badge";
import { DocumentosPanel } from "@/components/documentos-panel";

function gestor() {
  const role = getSession()?.role;
  return role === "admin" || role === "super_admin" || role === "gerente";
}

export function PropostasDoAlvo({
  empreendimentoId,
  imovelId,
  titulo = "Propostas",
}: {
  empreendimentoId?: string;
  imovelId?: string;
  titulo?: string;
}) {
  const [itens, setItens] = useState<Proposta[]>([]);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState("");
  const podeVerVinculos = gestor();
  const entityType = empreendimentoId ? "empreendimento" : imovelId ? "imovel" : null;
  const entityId = empreendimentoId ?? imovelId ?? "";

  useEffect(() => {
    if (!podeVerVinculos) {
      setLoading(false);
      return;
    }
    setLoading(true);
    void fetchPropostasDoAlvo({ empreendimentoId, imovelId })
      .then((rows) => {
        setItens(rows);
        setErro("");
      })
      .catch((err) => {
        setErro(err instanceof ApiError ? err.message : "Não foi possível carregar.");
      })
      .finally(() => setLoading(false));
  }, [empreendimentoId, imovelId, podeVerVinculos]);

  if (!podeVerVinculos && !entityType) return null;

  return (
    <section className="rounded-3xl border border-border/70 bg-card p-6 shadow-sm">
      <div className="mb-4 flex items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-lg font-semibold">
          <FileText className="h-4 w-4" />
          {titulo}
        </h2>
        {podeVerVinculos ? (
          <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
            Interno
          </span>
        ) : null}
      </div>
      {podeVerVinculos ? (
        loading ? (
          <p className="flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" />
            Carregando propostas…
          </p>
        ) : erro ? (
          <p className="text-sm text-destructive">{erro}</p>
        ) : itens.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Nenhuma proposta do sistema vinculada.
          </p>
        ) : (
          <ul className="divide-y">
            {itens.map((item) => (
              <li key={item.id}>
                <Link
                  to="/propostas"
                  search={{ id: item.id }}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl py-3 transition hover:bg-[#F3FAFD]"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium">{item.clienteNome}</p>
                    <p className="text-xs text-[#079ED4]">
                      {[item.empreendimento?.nome, item.construtora?.nome].filter(Boolean).join(" · ") || "Sem empreendimento"}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {item.corretor?.name ?? "Sem corretor"}
                      {item.autor?.name ? ` · Criada por ${item.autor.name}` : ""}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-sm font-semibold tabular-nums">{brl(item.valor)}</span>
                    <Badge variant="outline" className={propostaStatusClass(item.status)}>
                      {PROPOSTA_STATUS_LABEL[item.status]}
                    </Badge>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )
      ) : null}
      {entityType ? (
        <div className={podeVerVinculos ? "mt-5 border-t border-border/70 pt-5" : undefined}>
          <DocumentosPanel
            embedded
            entityType={entityType}
            entityId={entityId}
            title="Propostas"
          />
        </div>
      ) : null}
    </section>
  );
}
