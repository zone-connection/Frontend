import { useRef } from "react";
import { Loader2, Trash2, Upload } from "lucide-react";
import { UploadDropzone } from "@/components/upload-card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import {
  IMAGE_UPLOAD_ACCEPT,
  IMAGE_UPLOAD_MAX_BYTES,
} from "@/lib/empreendimentos-api";

type ImageUploadFieldProps = {
  images: string[];
  max: number;
  label: string;
  hint?: string;
  /** Ex.: "1920 × 1080" — aparece no slot vazio para o usuário enviar no tamanho certo. */
  recommendedSize?: string;
  disabled?: boolean;
  busy?: boolean;
  shape?: "cover" | "logo";
  slotLabels?: string[];
  onAdd: (files: File[]) => void;
  onRemove: (index: number) => void;
};

export function ImageUploadField({
  images,
  max,
  label,
  hint,
  recommendedSize,
  disabled,
  busy,
  shape = "cover",
  slotLabels,
  onAdd,
  onRemove,
}: ImageUploadFieldProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const remaining = Math.max(0, max - images.length);
  const canAdd = !disabled && !busy && remaining > 0;
  const slotCount =
    max <= 4 ? max : Math.min(max, images.length + (remaining > 0 ? 1 : 0));

  function handleFiles(list: FileList | null) {
    if (!list?.length || !canAdd) return;
    const picked = [...list].slice(0, remaining);
    onAdd(picked);
    if (inputRef.current) inputRef.current.value = "";
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <Label>{label}</Label>
        <span className="text-[11px] text-muted-foreground">
          {images.length}/{max}
        </span>
      </div>
      {hint ? (
        <p className="text-xs text-muted-foreground">{hint}</p>
      ) : null}
      {images.length === 0 ? (
        <UploadDropzone
          accept={IMAGE_UPLOAD_ACCEPT}
          multiple={remaining > 1}
          disabled={!canAdd}
          busy={busy}
          title="Arraste a foto ou clique para enviar"
          hint={recommendedSize ? `Tamanho ideal ${recommendedSize}` : hint}
          formats="JPG, PNG ou WEBP"
          onFiles={(files) => onAdd(files.slice(0, remaining))}
        />
      ) : (
      <div
        className={cn(
          "grid gap-2",
          shape === "logo"
            ? "grid-cols-1"
            : max > 4
              ? "grid-cols-2 sm:grid-cols-3"
              : max > 1
                ? "grid-cols-2"
                : "grid-cols-1",
        )}
      >
        {Array.from({ length: Math.max(slotCount, images.length) }, (_, index) => {
          const src = images[index];
          const slotLabel =
            slotLabels?.[index] ?? (max > 1 ? `Foto ${index + 1}` : "Adicionar");
          return (
            <div
              key={src ?? `slot-${index}`}
              className={cn(
                "relative overflow-hidden rounded-xl border bg-muted/40",
                shape === "logo"
                  ? "aspect-video max-w-72 bg-white"
                  : "aspect-video",
              )}
            >
              {src ? (
                <>
                  <img
                    src={src}
                    alt=""
                    className={cn(
                      "h-full w-full",
                      shape === "logo"
                        ? "object-contain p-2"
                        : "object-cover",
                    )}
                  />
                  {!disabled ? (
                    <Button
                      type="button"
                      variant="destructive"
                      size="icon"
                      className="absolute right-1.5 top-1.5 h-7 w-7"
                      disabled={busy}
                      title="Remover imagem"
                      onClick={() => onRemove(index)}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  ) : null}
                </>
              ) : (
                <button
                  type="button"
                  disabled={!canAdd}
                  onClick={() => inputRef.current?.click()}
                  onDragOver={(event) => event.preventDefault()}
                  onDrop={(event) => {
                    event.preventDefault();
                    handleFiles(event.dataTransfer.files);
                  }}
                  className={cn(
                    "flex h-full w-full flex-col items-center justify-center gap-1 border border-dashed border-[#C5D5E0] bg-[#F4F8FB] text-sm text-muted-foreground transition-colors dark:border-white/15 dark:bg-white/[0.03]",
                    canAdd
                      ? "hover:border-[#079ED4]"
                      : "cursor-not-allowed opacity-60",
                    busy && "pointer-events-none opacity-70",
                  )}
                >
                  {busy ? (
                    <Loader2 className="h-5 w-5 animate-spin" />
                  ) : (
                    <Upload className="h-5 w-5 text-[#079ED4]" />
                  )}
                  <span className="font-medium text-[#0B3148] dark:text-foreground">
                    {busy ? "Enviando…" : "Arraste a foto ou clique para enviar"}
                  </span>
                  <span className="text-[11px]">{slotLabel}</span>
                  {!busy && recommendedSize ? (
                    <span className="mt-0.5 flex flex-col items-center leading-tight">
                      <span className="rounded-md bg-background/90 px-1.5 py-0.5 text-[10px] font-bold tabular-nums tracking-wide text-foreground">
                        {recommendedSize}
                      </span>
                      <span className="mt-0.5 text-[10px] text-muted-foreground">
                        tamanho ideal
                      </span>
                    </span>
                  ) : null}
                </button>
              )}
            </div>
          );
        })}
      </div>
      )}
      <input
        ref={inputRef}
        type="file"
        accept={IMAGE_UPLOAD_ACCEPT}
        multiple={remaining > 1}
        className="hidden"
        disabled={!canAdd}
        onChange={(event) => handleFiles(event.target.files)}
      />
    </div>
  );
}

export function assertImageFile(file: File): string | null {
  if (!["image/jpeg", "image/png", "image/webp", "image/jpg"].includes(file.type) &&
      file.type !== "" &&
      file.type !== "application/octet-stream") {
    return "Envie uma imagem JPG, PNG ou WebP.";
  }
  if (file.size > IMAGE_UPLOAD_MAX_BYTES) {
    return "A imagem deve ter no máximo 5 MB.";
  }
  return null;
}
