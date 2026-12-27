import { useRef, useState } from "react";
import { FileText, Paperclip, Receipt, Upload, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

const DOCUMENTO_ACCEPT =
  "application/pdf,image/jpeg,image/png,image/webp,image/gif";

function tamanhoArquivo(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function DocumentoDropzone({
  id,
  file,
  onChange,
  title,
  hint,
  icon: Icon,
}: {
  id: string;
  file: File | null;
  onChange: (file: File | null) => void;
  title: string;
  hint: string;
  icon: typeof Upload;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);

  function escolher(proximo: File | null) {
    onChange(proximo);
    if (!proximo && inputRef.current) inputRef.current.value = "";
  }

  return (
    <div className="space-y-2">
      <input
        ref={inputRef}
        id={id}
        type="file"
        accept={DOCUMENTO_ACCEPT}
        className="hidden"
        onChange={(event) => escolher(event.target.files?.[0] ?? null)}
      />
      {file ? (
        <div className="flex items-center gap-3 rounded-2xl border border-[#B7D7E6] bg-[#F4FAFD] px-3 py-3 dark:border-white/10 dark:bg-[#1c2430]">
          <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-white text-[#079ED4] shadow-sm dark:bg-[#141a22]">
            <Paperclip className="size-5" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-[#0B3148] dark:text-[#f8fafc]">
              {file.name}
            </p>
            <p className="text-xs text-muted-foreground">
              {tamanhoArquivo(file.size)} · pronto para anexar
            </p>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="shrink-0"
            onClick={() => escolher(null)}
            aria-label={`Remover ${title.toLowerCase()}`}
          >
            <X className="size-4" />
          </Button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          onDragOver={(event) => {
            event.preventDefault();
            setOver(true);
          }}
          onDragLeave={() => setOver(false)}
          onDrop={(event) => {
            event.preventDefault();
            setOver(false);
            escolher(event.dataTransfer.files?.[0] ?? null);
          }}
          className={cn(
            "flex min-h-40 w-full flex-col items-center justify-center gap-2 rounded-2xl border border-dashed px-4 py-6 text-center transition",
            over
              ? "border-[#079ED4] bg-[#E7F6FC] dark:bg-[#079ED4]/15"
              : "border-[#9DCEF5] bg-[#F4FAFD] hover:border-[#079ED4] dark:border-white/15 dark:bg-[#1c2430] dark:hover:border-[#079ED4]/70",
          )}
        >
          <span className="grid size-11 place-items-center rounded-2xl bg-white text-[#079ED4] shadow-sm dark:bg-[#141a22]">
            <Icon className="size-5" />
          </span>
          <span className="text-sm font-medium text-[#0B3148] dark:text-[#f8fafc]">
            {title}
          </span>
          <span className="text-xs text-muted-foreground">{hint}</span>
          <span className="text-xs text-muted-foreground">
            PDF, JPG, PNG, WEBP ou GIF
          </span>
        </button>
      )}
    </div>
  );
}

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
      <section className="space-y-3 rounded-2xl border border-border/70 bg-card p-4">
        <div className="flex items-start gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-[#079ED4]/10 text-[#079ED4]">
            <FileText className="size-5" />
          </span>
          <div>
            <h3 className="text-sm font-semibold">Nota fiscal</h3>
            <p className="text-xs text-muted-foreground">
              Anexe a NF desta comissão. O número é obrigatório se enviar o
              arquivo.
            </p>
          </div>
        </div>
        {notaVinculada ? (
          <p className="rounded-xl bg-muted/50 px-3 py-2 text-xs text-muted-foreground">
            Já vinculada: NF {notaVinculada.numero}
            {notaVinculada.arquivoNome ? ` · ${notaVinculada.arquivoNome}` : ""}
          </p>
        ) : null}
        <div className="space-y-1.5">
          <Label htmlFor="comissao-recebimento-nf-numero">Número da NF</Label>
          <Input
            id="comissao-recebimento-nf-numero"
            value={notaNumero}
            onChange={(event) => onNotaNumeroChange(event.target.value)}
            placeholder="Ex.: 12345"
          />
        </div>
        <DocumentoDropzone
          id="comissao-recebimento-nf-arquivo"
          file={notaArquivo}
          onChange={onNotaArquivoChange}
          title="Arraste a nota fiscal ou clique para enviar"
          hint="O arquivo fica vinculado a esta comissão"
          icon={Upload}
        />
      </section>

      <section className="space-y-3 rounded-2xl border border-border/70 bg-card p-4">
        <div className="flex items-start gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-300">
            <Receipt className="size-5" />
          </span>
          <div>
            <h3 className="text-sm font-semibold">Comprovante</h3>
            <p className="text-xs text-muted-foreground">
              Anexe o comprovante do recebimento ou do pagamento.
            </p>
          </div>
        </div>
        <DocumentoDropzone
          id="comissao-recebimento-comprovante"
          file={comprovante}
          onChange={onComprovanteChange}
          title="Arraste o comprovante ou clique para enviar"
          hint="Pode ser o PIX, TED ou recibo"
          icon={Upload}
        />
      </section>
    </div>
  );
}
