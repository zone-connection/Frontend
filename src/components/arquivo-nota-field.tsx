import { FileText } from "lucide-react";
import { UploadCard, UploadDropzone } from "@/components/upload-card";

export function ArquivoNotaField({
  file,
  onChange,
  atualUrl,
  atualNome,
  lendo = false,
}: {
  file: File | null;
  onChange: (file: File | null) => void;
  atualUrl?: string;
  atualNome?: string;
  lendo?: boolean;
}) {
  return (
    <UploadCard
      icon={<FileText className="size-4" />}
      title="Nota fiscal"
      description="PDF com texto selecionável preenche os campos. Word só anexa."
    >
      <UploadDropzone
        accept=".pdf,.doc,.docx,application/pdf"
        busy={lendo}
        title="Arraste a nota fiscal ou clique para enviar"
        hint="O arquivo fica vinculado a este lançamento"
        formats="PDF, DOC ou DOCX"
        fileName={file?.name}
        fileSize={file?.size}
        onFiles={(files) => onChange(files[0] ?? null)}
        onClear={() => onChange(null)}
      />
      {!file && atualUrl ? (
        <a className="mt-2 inline-block text-xs text-primary underline" href={atualUrl} target="_blank" rel="noreferrer">
          Arquivo atual: {atualNome || "abrir"}
        </a>
      ) : null}
    </UploadCard>
  );
}
