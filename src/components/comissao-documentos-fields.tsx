import { FileText, Receipt } from "lucide-react";
import { UploadCard, UploadDropzone } from "@/components/upload-card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const DOCUMENTO_ACCEPT =
  "application/pdf,image/jpeg,image/png,image/webp,image/gif";

export function ComissaoDocumentosFields({
  notaNumero,
  onNotaNumeroChange,
  notaArquivo,
  onNotaArquivoChange,
  comprovante,
  onComprovanteChange,
  notaVinculada,
}: {
  notaNumero: string;
  onNotaNumeroChange: (value: string) => void;
  notaArquivo: File | null;
  onNotaArquivoChange: (file: File | null) => void;
  comprovante: File | null;
  onComprovanteChange: (file: File | null) => void;
  notaVinculada?: { numero: string; arquivoNome?: string } | null;
}) {
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <UploadCard
        icon={<FileText className="size-4" />}
        title="Nota fiscal"
        description="Anexe a NF desta comissão. O número é obrigatório se enviar o arquivo."
      >
        {notaVinculada ? (
          <p className="mb-3 rounded-xl bg-muted/50 px-3 py-2 text-xs text-muted-foreground">
            Já vinculada: NF {notaVinculada.numero}
            {notaVinculada.arquivoNome ? ` · ${notaVinculada.arquivoNome}` : ""}
          </p>
        ) : null}
        <div className="mb-3 space-y-1.5">
          <Label htmlFor="comissao-recebimento-nf-numero">Número da NF</Label>
          <Input
            id="comissao-recebimento-nf-numero"
            value={notaNumero}
            onChange={(event) => onNotaNumeroChange(event.target.value)}
            placeholder="Ex.: 12345"
          />
        </div>
        <UploadDropzone
          accept={DOCUMENTO_ACCEPT}
          title="Arraste a nota fiscal ou clique para enviar"
          hint="O arquivo fica vinculado a esta comissão"
          formats="PDF, JPG, PNG, WEBP ou GIF"
          fileName={notaArquivo?.name}
          fileSize={notaArquivo?.size}
          onFiles={(files) => onNotaArquivoChange(files[0] ?? null)}
          onClear={() => onNotaArquivoChange(null)}
        />
      </UploadCard>

      <UploadCard
        icon={<Receipt className="size-4" />}
        title="Comprovante"
        description="Anexe o comprovante do recebimento ou do pagamento."
      >
        <UploadDropzone
          accept={DOCUMENTO_ACCEPT}
          title="Arraste o comprovante ou clique para enviar"
          hint="Pode ser o PIX, TED ou recibo"
          formats="PDF, JPG, PNG, WEBP ou GIF"
          fileName={comprovante?.name}
          fileSize={comprovante?.size}
          onFiles={(files) => onComprovanteChange(files[0] ?? null)}
          onClear={() => onComprovanteChange(null)}
        />
      </UploadCard>
    </div>
  );
}
