import { useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export type {
  ParticipanteVendaForm,
  PessoaOpcao,
} from "@/lib/venda-participantes-vgv";
export {
  aplicarPercentuaisPadrao,
  participantesIniciais,
  participantesParaApi,
  percentuaisPadraoVgv,
  somaPercentuaisVgv,
  validarParticipantesForm,
  vendaComUmaEquipe,
} from "@/lib/venda-participantes-vgv";

import {
  aplicarPercentuaisPadrao,
  somaPercentuaisVgv,
  vendaComUmaEquipe,
  type ParticipanteVendaForm,
  type PessoaOpcao,
} from "@/lib/venda-participantes-vgv";

export function VendaParticipantesFields({
  participantes,
  onChange,
  corretores,
  gerentes,
  gerenteIdOfCorretor,
  disabled = false,
}: {
  participantes: ParticipanteVendaForm[];
  onChange: (next: ParticipanteVendaForm[]) => void;
  corretores: PessoaOpcao[];
  gerentes: PessoaOpcao[];
  gerenteIdOfCorretor: (corretorId: string) => string;
  disabled?: boolean;
}) {
  const soma = somaPercentuaisVgv(participantes);
  const umaEquipe = vendaComUmaEquipe(participantes);
  const gerentesJaPuxados = useRef(new Set<string>());
  const assinaturaParticipantes = useRef("");

  useEffect(() => {
    const next = [...participantes];
    let mudou = false;
    if (disabled) return;
    for (const item of participantes) {
      if (item.papel !== "corretor" || !item.userId) continue;
      const gerenteId = gerenteIdOfCorretor(item.userId);
      if (!gerenteId || gerenteId === item.userId) continue;
      const chave = `${item.userId}:${gerenteId}`;
      if (gerentesJaPuxados.current.has(chave)) continue;
      gerentesJaPuxados.current.add(chave);
      if (!next.some((atual) => atual.userId === gerenteId)) {
        next.push({
          userId: gerenteId,
          papel: "gerente",
          percentualVgv: "",
        });
        mudou = true;
      }
    }
    if (mudou) onChange(next);
  }, [disabled, gerenteIdOfCorretor, onChange, participantes]);

  useEffect(() => {
    if (disabled) return;
    if (participantes.some((item) => !item.userId)) return;
    const assinatura = participantes
      .map((item) => `${item.papel}:${item.userId}`)
      .join("|");
    if (!assinaturaParticipantes.current) {
      assinaturaParticipantes.current = assinatura;
      return;
    }
    if (assinaturaParticipantes.current === assinatura) return;
    assinaturaParticipantes.current = assinatura;
    onChange(aplicarPercentuaisPadrao(participantes));
  }, [disabled, onChange, participantes]);

  const atualizar = (index: number, patch: Partial<ParticipanteVendaForm>) => {
    onChange(
      participantes.map((item, itemIndex) =>
        itemIndex === index ? { ...item, ...patch } : item,
      ),
    );
  };

  const adicionar = (papel: "corretor" | "gerente") => {
    onChange([
      ...participantes,
      { userId: "", papel, percentualVgv: "" },
    ]);
  };

  return (
    <div className="space-y-3">
      {participantes.map((item, index) => {
        const opcoes = item.papel === "corretor" ? corretores : gerentes;
        return (
          <div key={`${item.papel}-${index}`} className="grid gap-2 sm:grid-cols-[1fr_7rem_auto]">
            <div className="space-y-1.5">
              <Label>{item.papel === "corretor" ? "Corretor" : "Gerente"}</Label>
              <Select
                disabled={disabled}
                value={item.userId || "__none__"}
                onValueChange={(value) => {
                  const userId = value === "__none__" ? "" : value;
                  const next = participantes.map((atual, itemIndex) =>
                    itemIndex === index ? { ...atual, userId } : atual,
                  );
                  if (item.papel === "corretor" && userId) {
                    const gerenteId = gerenteIdOfCorretor(userId);
                    if (
                      gerenteId &&
                      !next.some((atual) => atual.userId === gerenteId)
                    ) {
                      next.push({
                        userId: gerenteId,
                        papel: "gerente",
                        percentualVgv: "",
                      });
                    }
                  }
                  onChange(next);
                }}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Selecione" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none__">—</SelectItem>
                  {opcoes.map((pessoa) => (
                    <SelectItem key={pessoa.id} value={pessoa.id}>
                      {pessoa.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>% VGV</Label>
              <Input
                disabled={disabled}
                inputMode="decimal"
                value={item.percentualVgv}
                onChange={(event) =>
                  atualizar(index, { percentualVgv: event.target.value })
                }
              />
            </div>
            <div className="flex items-end">
              <Button
                type="button"
                variant="outline"
                disabled={disabled}
                onClick={() =>
                  onChange(participantes.filter((_, itemIndex) => itemIndex !== index))
                }
              >
                Remover
              </Button>
            </div>
          </div>
        );
      })}
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          variant="outline"
          disabled={disabled}
          onClick={() => adicionar("corretor")}
        >
          Adicionar corretor
        </Button>
        <Button
          type="button"
          variant="outline"
          disabled={disabled}
          onClick={() => adicionar("gerente")}
        >
          Adicionar gerente
        </Button>
      </div>
      <p
        className={
          (umaEquipe
            ? participantes.every((item) => {
                const percentual = Number(
                  String(item.percentualVgv).replace(",", "."),
                );
                return Math.abs(percentual - 100) < 0.001;
              })
            : Math.abs(soma - 100) < 0.001)
            ? "text-xs text-emerald-600"
            : "text-xs text-destructive"
        }
      >
        {umaEquipe
          ? "Mesma equipe: cada participante fica com 100% do VGV."
          : `Soma do VGV: ${soma.toLocaleString("pt-BR")}% (deve somar 100%)`}
      </p>
    </div>
  );
}
