import { useEffect, useState, type FormEvent } from "react";
import { Loader2, Pencil } from "lucide-react";
import {
  FormDialogActions,
  FormDialogBody,
  FormDialogShell,
} from "@/components/form-dialog";
import { Button } from "@/components/ui/button";
import {
  participantesIniciais,
  participantesParaApi,
  validarParticipantesForm,
  VendaParticipantesFields,
  type ParticipanteVendaForm,
} from "@/components/venda-participantes-fields";
import { ApiError } from "@/lib/api";
import {
  fetchDocumentacaoCorretores,
  type DocumentacaoCorretor,
} from "@/lib/documentacao-api";
import { fetchEquipeGerentes } from "@/lib/equipes-api";
import {
  fetchUsadosResponsaveis,
  updateVendaUsado,
  type VendaUsado,
} from "@/lib/imoveis-usados-api";
import { toast } from "sonner";

export function VendaUsadoParticipantesDialog({
  venda,
  open,
  onOpenChange,
  onSaved,
}: {
  venda: VendaUsado | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved: (venda: VendaUsado) => void;
}) {
  const [participantes, setParticipantes] = useState<ParticipanteVendaForm[]>(
    [],
  );
  const [corretores, setCorretores] = useState<DocumentacaoCorretor[]>([]);
  const [gerentes, setGerentes] = useState<Array<{ id: string; name: string }>>(
    [],
  );
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open || !venda) return;
    setParticipantes(
      participantesIniciais({
        salvos: venda.participantes,
        corretorId: venda.responsavel?.id,
      }),
    );
    void Promise.all([
      fetchDocumentacaoCorretores().catch(() => [] as DocumentacaoCorretor[]),
      fetchEquipeGerentes().catch(() => [] as Array<{ id: string; name: string }>),
      fetchUsadosResponsaveis().catch(
        () => [] as Array<{ id: string; name: string }>,
      ),
    ]).then(([docs, gerentesData, responsaveis]) => {
      const mapa = new Map<string, DocumentacaoCorretor>();
      for (const item of docs) mapa.set(item.id, item);
      for (const item of responsaveis) {
        if (!mapa.has(item.id)) {
          mapa.set(item.id, {
            id: item.id,
            name: item.name,
            role: "corretor",
            cor: null,
            gerenteId: null,
            gerente: null,
          });
        }
      }
      if (venda.responsavel && !mapa.has(venda.responsavel.id)) {
        mapa.set(venda.responsavel.id, {
          id: venda.responsavel.id,
          name: venda.responsavel.name,
          role: "corretor",
          cor: null,
          gerenteId: null,
          gerente: null,
        });
      }
      setCorretores([...mapa.values()]);
      const gerentesMap = new Map<string, { id: string; name: string }>();
      for (const item of gerentesData) gerentesMap.set(item.id, item);
      for (const item of docs) {
        if (item.gerente) gerentesMap.set(item.gerente.id, item.gerente);
      }
      setGerentes([...gerentesMap.values()]);
    });
  }, [open, venda]);

  const gerenteIdOfCorretor = (corretorId: string) => {
    const corretor = corretores.find((item) => item.id === corretorId);
    return corretor?.gerenteId || corretor?.gerente?.id || "";
  };

  async function handleSave(event: FormEvent) {
    event.preventDefault();
    if (!venda) return;
    const erro = validarParticipantesForm(participantes);
    if (erro) {
      toast.error(erro);
      return;
    }
    setSaving(true);
    try {
      const saved = await updateVendaUsado(venda.id, {
        participantes: participantesParaApi(participantes),
      });
      onSaved(saved);
      onOpenChange(false);
      toast.success("Participantes da venda de usado atualizados.");
    } catch (error) {
      toast.error(
        error instanceof ApiError
          ? error.message
          : "Não foi possível salvar os participantes.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <FormDialogShell
      open={open}
      onOpenChange={(next) => {
        if (saving) return;
        onOpenChange(next);
      }}
      icon={<Pencil className="h-5 w-5" />}
      title="Editar venda de usado"
      description="Inclua a outra parte e divida o valor da venda. Os percentuais somam 100%."
      className="max-w-2xl"
      footer={
        <FormDialogActions hint="A imobiliária continua contando a venda uma vez, pelo valor cheio.">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={saving}
          >
            Cancelar
          </Button>
          <Button type="submit" form="venda-usado-participantes-form" disabled={saving}>
            {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Salvar
          </Button>
        </FormDialogActions>
      }
    >
      <form
        id="venda-usado-participantes-form"
        onSubmit={(event) => void handleSave(event)}
        className="flex min-h-0 flex-1 flex-col"
      >
        <FormDialogBody>
          <VendaParticipantesFields
            participantes={participantes}
            onChange={setParticipantes}
            corretores={corretores}
            gerentes={gerentes}
            gerenteIdOfCorretor={gerenteIdOfCorretor}
          />
        </FormDialogBody>
      </form>
    </FormDialogShell>
  );
}
