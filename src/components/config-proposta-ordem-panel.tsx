import { useEffect, useState } from "react";
import { ArrowDown, ArrowUp } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ApiError } from "@/lib/api";
import {
  carregarPropostaValoresOrdem,
  PROPOSTA_VALOR_LABEL,
  PROPOSTA_VALOR_ORDEM_PADRAO,
  salvarPropostaValoresOrdem,
  type PropostaValorChave,
} from "@/lib/proposta-valores-ordem";

export function ConfigPropostaOrdemPanel() {
  const [ordem, setOrdem] = useState<PropostaValorChave[]>([
    ...PROPOSTA_VALOR_ORDEM_PADRAO,
  ]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    void carregarPropostaValoresOrdem()
      .then(setOrdem)
      .finally(() => setLoading(false));
  }, []);

  function mover(index: number, delta: number) {
    const destino = index + delta;
    if (destino < 0 || destino >= ordem.length) return;
    setOrdem((atual) => {
      const proxima = [...atual];
      const [item] = proxima.splice(index, 1);
      if (!item) return atual;
      proxima.splice(destino, 0, item);
      return proxima;
    });
  }

  async function salvar(proxima: PropostaValorChave[]) {
    setSaving(true);
    try {
      const salva = await salvarPropostaValoresOrdem(proxima);
      setOrdem(salva);
      toast.success("Ordem dos valores da proposta salva.");
    } catch (err) {
      toast.error(
        err instanceof ApiError
          ? err.message
          : "Não foi possível salvar a ordem.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Ordem dos valores da proposta</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="text-sm text-muted-foreground">
          Esta ordem vale como padrão nas propostas da imobiliária. Você pode
          alterar depois.
        </p>
        {loading ? (
          <p className="text-sm text-muted-foreground">Carregando ordem...</p>
        ) : (
          <ol className="divide-y rounded-lg border">
            {ordem.map((chave, index) => (
              <li
                key={chave}
                className="flex items-center justify-between gap-3 px-3 py-2.5"
              >
                <div className="min-w-0">
                  <div className="text-xs text-muted-foreground">
                    {index + 1}
                  </div>
                  <div className="text-sm font-medium">
                    {PROPOSTA_VALOR_LABEL[chave]}
                  </div>
                </div>
                <div className="flex shrink-0 gap-1">
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    className="h-8 w-8"
                    disabled={index === 0 || saving}
                    onClick={() => mover(index, -1)}
                    aria-label={`Subir ${PROPOSTA_VALOR_LABEL[chave]}`}
                  >
                    <ArrowUp className="h-4 w-4" />
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    className="h-8 w-8"
                    disabled={index === ordem.length - 1 || saving}
                    onClick={() => mover(index, 1)}
                    aria-label={`Descer ${PROPOSTA_VALOR_LABEL[chave]}`}
                  >
                    <ArrowDown className="h-4 w-4" />
                  </Button>
                </div>
              </li>
            ))}
          </ol>
        )}
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            disabled={loading || saving}
            onClick={() => void salvar(ordem)}
          >
            Salvar ordem
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={loading || saving}
            onClick={() => {
              const padrao = [...PROPOSTA_VALOR_ORDEM_PADRAO];
              setOrdem(padrao);
              void salvar(padrao);
            }}
          >
            Restaurar padrão
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
