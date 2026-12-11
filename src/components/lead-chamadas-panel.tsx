import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";

type Chamada = {
  id: string;
  inicioEm: string | null;
  resumo: string;
  transcricao: string;
  resultado: string;
  temAudio: boolean;
  audioUrl: string;
};

export function LeadChamadasPanel({ leadId }: { leadId: string }) {
  const [chamadas, setChamadas] = useState<Chamada[] | null>(null);

  useEffect(() => {
    let ativo = true;
    void apiFetch<Chamada[]>(`/leads/${leadId}/chamadas`)
      .then((dados) => {
        if (ativo) setChamadas(dados);
      })
      .catch(() => {
        if (ativo) setChamadas([]);
      });
    return () => {
      ativo = false;
    };
  }, [leadId]);

  if (!chamadas) {
    return <p className="text-sm text-muted-foreground">Carregando ligações...</p>;
  }
  if (chamadas.length === 0) {
    return <p className="text-sm text-muted-foreground">Nenhuma ligação da 3C neste lead ainda.</p>;
  }

  return (
    <ul className="space-y-3">
      {chamadas.map((item) => (
        <li key={item.id} className="rounded-xl border px-3 py-3">
          <p className="text-sm font-medium">
            {item.inicioEm ? new Date(item.inicioEm).toLocaleString("pt-BR") : "Ligação"}
            {item.resultado ? ` · ${item.resultado}` : ""}
          </p>
          {item.resumo ? <p className="mt-1 text-sm text-muted-foreground">{item.resumo}</p> : null}
          {item.transcricao ? <p className="mt-2 whitespace-pre-wrap text-sm">{item.transcricao}</p> : null}
          {item.temAudio ? <audio className="mt-2 w-full" controls src={item.audioUrl} /> : null}
        </li>
      ))}
    </ul>
  );
}
