import type { LucideIcon } from "lucide-react";
import { dashCardTone, type FinanceKpiTone } from "@/components/finance-kpi-card";
import { cn } from "@/lib/utils";

export function CrmKpi({
  label,
  value,
  icon: Icon,
  tone = "blue",
  active = false,
  onClick,
}: {
  label: string;
  value: number;
  icon: LucideIcon;
  tone?: FinanceKpiTone;
  active?: boolean;
  onClick?: () => void;
}) {
  const paint = dashCardTone(tone);
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "flex h-full min-w-0 cursor-pointer flex-col rounded-xl border px-3.5 py-3 text-left",
        paint.card,
        active && "ring-2 ring-[#079ED4]/45",
      )}
    >
      <span className="flex items-center gap-2">
        <span className={cn("grid size-9 shrink-0 place-items-center rounded-full", paint.disc)}>
          <Icon className="size-4" />
        </span>
        <span className={cn("min-w-0 text-[13px] leading-tight", paint.label)}>{label}</span>
      </span>
      <span className={cn("mt-2 text-[22px] font-semibold leading-none tracking-tight tabular-nums", paint.ink)}>
        {value.toLocaleString("pt-BR")}
      </span>
    </button>
  );
}
