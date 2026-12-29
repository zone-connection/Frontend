import { useEffect, useState } from "react";
import { Loader2, Paperclip, Receipt } from "lucide-react";
import { toast } from "sonner";
import {
  FormDialogActions,
  FormDialogBody,
  FormDialogShell,
} from "@/components/form-dialog";
import { UploadCard, UploadDropzone } from "@/components/upload-card";
import { Button } from "@/components/ui/button";
import { ApiError } from "@/lib/api";
import {
  downloadArquivoFile,
  fetchArquivos,
  uploadArquivo,
  type ArquivoDocumento,
} from "@/lib/arquivos-api";

type Alvo = {
  entityType: "financeiro_titulo" | "financeiro_comissao";
  entityId: string;
  descricao: string;
};

export function GuardarComprovanteDialog({
  alvo,
  onClose,
}: {
  alvo: Alvo | null;
  onClose: () => void;
}) {
  const [file, setFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setFile(null);
  }, [alvo?.entityId]);

  async function guardar() {
    if (!alvo || !file) return;
    setSaving(true);
    try {
      await uploadArquivo({
        file,
        entityType: alvo.entityType,
        entityId: alvo.entityId,
        nome: file.name.replace(/\.[^.]+$/, "") || "Comprovante",
        categoria: "outro",
        tagIds: [],
      });
      toast.success("Comprovante guardado.");
      onClose();
    } catch (err) {
      toast.error(
        err instanceof ApiError
          ? err.message
          : "Não foi possível guardar o comprovante.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <FormDialogShell
      open={!!alvo}
      onOpenChange={(open) => {
        if (!open && !saving) onClose();
      }}
      icon={<Paperclip className="size-5" />}
      title="Guardar comprovante?"
      description={
        alvo
          ? `O pagamento de “${alvo.descricao}” foi registrado. Você pode anexar o comprovante agora.`
          : undefined
      }
      footer={
        <FormDialogActions>
          <Button
            type="button"
            variant="outline"
            disabled={saving}
            onClick={onClose}
          >
            Agora não
          </Button>
          <Button type="button" disabled={saving || !file} onClick={() => void guardar()}>
            {saving && <Loader2 className="mr-1 size-4 animate-spin" />}
            Guardar comprovante
          </Button>
        </FormDialogActions>
      }
    >
      <FormDialogBody>
        <UploadCard
          icon={<Receipt className="size-4" />}
          title="Comprovante"
          description="Anexe o comprovante do recebimento ou do pagamento."
        >
          <UploadDropzone
            accept="application/pdf,image/jpeg,image/png,image/webp,image/gif"
            title="Arraste o comprovante ou clique para enviar"
            hint="Pode ser o PIX, TED ou recibo"
            formats="PDF, JPG, PNG, WEBP ou GIF"
            fileName={file?.name}
            fileSize={file?.size}
            onFiles={(files) => setFile(files[0] ?? null)}
            onClear={() => setFile(null)}
          />
        </UploadCard>
      </FormDialogBody>
    </FormDialogShell>
  );
}

export function ComprovantesLista({
  entityType,
  entityId,
}: {
  entityType: Alvo["entityType"];
  entityId: string;
}) {
  const [items, setItems] = useState<ArquivoDocumento[] | null>(null);

  useEffect(() => {
    let cancelled = false;
    setItems(null);
    void fetchArquivos({ entityType, entityId })
      .then((rows) => {
        if (!cancelled) setItems(rows);
      })
      .catch(() => {
        if (!cancelled) setItems([]);
      });
    return () => {
      cancelled = true;
    };
  }, [entityType, entityId]);

  if (!items || items.length === 0) return null;

  return (
    <div className="space-y-2">
      <p className="text-xs font-medium text-muted-foreground">Comprovantes</p>
      <ul className="space-y-1">
        {items.map((arquivo) => (
          <li key={arquivo.id}>
            <button
              type="button"
              className="text-sm text-primary underline-offset-2 hover:underline"
              onClick={() => {
                void downloadArquivoFile(arquivo.id)
                  .then(({ blob, filename }) => {
                    const url = URL.createObjectURL(blob);
                    const link = document.createElement("a");
                    link.href = url;
                    link.download = filename || arquivo.nome;
                    link.click();
                    URL.revokeObjectURL(url);
                  })
                  .catch(() =>
                    toast.error("Não foi possível baixar o comprovante."),
                  );
              }}
            >
              {arquivo.nome}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
