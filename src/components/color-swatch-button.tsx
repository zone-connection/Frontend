import type { CSSProperties } from "react";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

type ColorSwatchButtonProps = {
  name: string;
  selected?: boolean;
  disabled?: boolean;
  onClick: () => void;
  className?: string;
  style?: CSSProperties;
};

/** Círculo de cor com o nome visível ao passar o mouse. */
export function ColorSwatchButton({
  name,
  selected = false,
  disabled,
  onClick,
  className,
  style,
}: ColorSwatchButtonProps) {
  return (
    <TooltipProvider delayDuration={200}>
      <Tooltip>
        <TooltipTrigger asChild>
          <button
            type="button"
            aria-label={
              selected ? `Cor ${name}, selecionada` : `Selecionar cor ${name}`
            }
            aria-pressed={selected}
            disabled={disabled}
            onClick={onClick}
            className={cn(className)}
            style={style}
          />
        </TooltipTrigger>
        <TooltipContent side="top" className="z-[80]">
          {name}
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
