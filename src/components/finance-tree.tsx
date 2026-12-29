import type { ReactNode } from "react";
import { ChevronDown, ChevronRight, FileText } from "lucide-react";
import { cn } from "@/lib/utils";

export function TreeParentLead({
  expanded,
  onToggle,
  children,
  className,
  clickToToggle = false,
}: {
  expanded: boolean;
  onToggle: () => void;
  children: ReactNode;
  className?: string;
  clickToToggle?: boolean;
}) {
  return (
    <div
      className={cn(
        "flex min-w-0 items-center gap-1.5",
        clickToToggle && "cursor-pointer",
        className,
      )}
      onClick={
        clickToToggle
          ? (event) => {
              event.stopPropagation();
              onToggle();
            }
          : undefined
      }
    >
      <span className="relative shrink-0">
        <button
          type="button"
          className="grid size-7 place-items-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
          title={expanded ? "Recolher parcelas" : "Expandir parcelas"}
          aria-expanded={expanded}
          onClick={(event) => {
            event.stopPropagation();
            onToggle();
          }}
        >
          {expanded ? (
            <ChevronDown className="size-4" />
          ) : (
            <ChevronRight className="size-4" />
          )}
        </button>
        {expanded ? (
          <span
            className="absolute left-1/2 top-full h-3 w-0.5 -translate-x-1/2 bg-slate-400 dark:bg-white/35"
            aria-hidden
          />
        ) : null}
      </span>
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}

export function TreeChildLead({
  last,
  children,
  className,
  align = "center",
}: {
  last: boolean;
  children: ReactNode;
  className?: string;
  align?: "center" | "start";
}) {
  return (
    <div className={cn("flex min-w-0 items-stretch gap-1.5", className)}>
      <span className="relative w-7 shrink-0 self-stretch" aria-hidden>
        <span
          className={cn(
            "absolute left-[13px] w-0.5 bg-slate-400 dark:bg-white/35",
            last ? "top-0 h-1/2" : "-top-2 bottom-0",
          )}
        />
        <span
          className={cn(
            "absolute left-[13px] h-0.5 w-3.5 bg-slate-400 dark:bg-white/35",
            align === "start" ? "top-3" : "top-1/2",
          )}
        />
      </span>
      <div
        className={cn(
          "flex min-w-0 flex-1 gap-2",
          align === "start" ? "items-start" : "items-center",
        )}
      >
        <FileText
          className={cn(
            "size-3.5 shrink-0 text-muted-foreground",
            align === "start" && "mt-0.5",
          )}
        />
        <div className="min-w-0 flex-1">{children}</div>
      </div>
    </div>
  );
}
