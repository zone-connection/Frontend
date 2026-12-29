import { useRef, useState, type ReactNode } from "react";
import { Paperclip, Upload, X } from "lucide-react";
import { cn } from "@/lib/utils";

export const UPLOAD_ACCEPT_DOCUMENTOS =
  "application/pdf,.pdf,image/jpeg,image/png,image/webp,image/gif,.jpg,.jpeg,.png,.webp,.gif";

function tamanhoArquivo(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

type UploadCardProps = {
  icon: ReactNode;
  title: string;
  description?: string;
  children: ReactNode;
  className?: string;
};

export function UploadCard({ icon, title, description, children, className }: UploadCardProps) {
  return (
    <div className={cn("rounded-2xl border border-[#E2E8EC] bg-white p-4 dark:border-white/10 dark:bg-[#161b22]", className)}>
      <div className="mb-3 flex items-start gap-3">
        <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-[#E7F6FC] text-[#079ED4] dark:bg-[#079ED4]/15">
          {icon}
        </span>
        <div className="min-w-0">
          <p className="text-sm font-semibold text-[#0B3148] dark:text-foreground">{title}</p>
          {description ? (
            <p className="mt-0.5 text-xs leading-snug text-[#8B98A3]">{description}</p>
          ) : null}
        </div>
      </div>
      {children}
    </div>
  );
}

type UploadDropzoneProps = {
  accept?: string;
  multiple?: boolean;
  disabled?: boolean;
  busy?: boolean;
  title: string;
  hint?: string;
  formats?: string;
  fileName?: string | null;
  fileSize?: number | null;
  onFiles: (files: File[]) => void;
  onClear?: () => void;
  className?: string;
};

export function UploadDropzone({
  accept,
  multiple = false,
  disabled = false,
  busy = false,
  title,
  hint,
  formats,
  fileName,
  fileSize,
  onFiles,
  onClear,
  className,
}: UploadDropzoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const blocked = disabled || busy;

  function escolher(list: FileList | null) {
    if (blocked || !list?.length) return;
    onFiles(multiple ? [...list] : [list[0]]);
    if (inputRef.current) inputRef.current.value = "";
  }

  return (
    <div className={cn("space-y-2", className)}>
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        multiple={multiple}
        className="hidden"
        disabled={blocked}
        onChange={(event) => escolher(event.target.files)}
      />
      <button
        type="button"
        disabled={blocked}
        onClick={() => inputRef.current?.click()}
        onDragOver={(event) => {
          event.preventDefault();
          if (!blocked) setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(event) => {
          event.preventDefault();
          setOver(false);
          escolher(event.dataTransfer.files);
        }}
        className={cn(
          "flex min-h-36 w-full flex-col items-center justify-center gap-1.5 rounded-2xl border border-dashed px-4 py-6 text-center transition",
          over
            ? "border-[#079ED4] bg-[#E7F6FC] dark:bg-[#079ED4]/15"
            : "border-[#C5D5E0] bg-[#F4F8FB] hover:border-[#079ED4] dark:border-white/15 dark:bg-white/[0.03]",
          blocked && "cursor-not-allowed opacity-60",
        )}
      >
        <Upload className="size-5 text-[#079ED4]" />
        <span className="text-sm font-medium text-[#0B3148] dark:text-foreground">
          {busy ? "Enviando…" : title}
        </span>
        {hint ? <span className="text-xs text-[#8B98A3]">{hint}</span> : null}
        {formats ? <span className="text-xs text-[#8B98A3]">{formats}</span> : null}
      </button>
      {fileName ? (
        <div className="flex items-center gap-2 rounded-xl border border-[#E2E8EC] bg-white px-3 py-2 dark:border-white/10 dark:bg-[#161b22]">
          <Paperclip className="size-4 shrink-0 text-[#079ED4]" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-[#0B3148] dark:text-foreground">{fileName}</p>
            {fileSize != null ? (
              <p className="text-xs text-[#8B98A3]">{tamanhoArquivo(fileSize)}</p>
            ) : null}
          </div>
          {onClear ? (
            <button
              type="button"
              className="grid size-7 place-items-center rounded-md text-[#8B98A3] hover:bg-[#F4F8FB] hover:text-[#0B3148]"
              title="Remover arquivo"
              onClick={onClear}
            >
              <X className="size-4" />
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
